// Assemble the public functionality inventory from source evidence and the
// isolated differential results. No settings, private values or screenshots read.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
if (process.argv.length !== 2) throw Error('This report accepts no arguments.');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const hybrid = read('source/hybrid.css');
const names = [...hybrid.match(/:root\s*\{([\s\S]*?)\n\}/)[1].matchAll(/^\s*(--[\w-]+)\s*:/gm)].map(match => match[1]);
const differential = JSON.parse(read('.local/control-audit/results.json'));
const hover = JSON.parse(read('.local/control-audit/hover.results.json'));
if (!differential.pass || !hover.pass || names.length !== 122) throw Error('Complete passing differential results required.');
const currentFiles = ['css/v3/naat.v3.css','source/hybrid.css'];
const alternateFiles = ['css/v3/naat-min.v3.css','css/scsl.css','css/dcsl.css','css/tcsl.css','css/qcsl.css'];
function references(text, source, name) {
  // Retain source line numbers while ignoring CSS comments.
  const cleaned = text.replace(/\/\*[\s\S]*?\*\//g, match => match.replace(/[^\n]/g,' '));
  return cleaned.split(/\r?\n/).flatMap((line,index) => {
    if (!new RegExp('var\\(\\s*'+name+'\\s*[,)]').test(line)) return [];
    return [{source,line:index+1,kind:/^\s*--[\w-]+\s*:/.test(line)?'derived-custom-property':'declaration-reference'}];
  });
}
const gitRead = (ref,file) => cp.execFileSync('git',['show',ref+':'+file],{cwd:root,encoding:'utf8'});
const historical = [
  {commit:'3e6c589700d9933169e955331147a009a7244d4f',file:'css/v3/naat.v3.css',context:'Pre-March-2025 Discord UI implementation'},
  {commit:'6ced82238be183bb9747a49a9944785498f83753',file:'css/v3/naat.v3.css',context:'Before the October 22 guild-alignment correction'},
  {commit:'fc108d5cec59aa3891628bc7cc427bb0d5ce6120',file:'css/v3/naat.v3.css',context:'Preserved original master foundation'}
].map(entry => ({...entry,text:gitRead(entry.commit,entry.file)}));
const vcRoot = process.env.NAGT_VENCORD_SRC || path.join(process.env.USERPROFILE || '', 'Documents','Vencord','src');
const externalFiles = [];
function walk(directory) {
  for (const entry of fs.readdirSync(directory,{withFileTypes:true})) {
    const file = path.join(directory,entry.name);
    if (entry.isDirectory()) walk(file);
    else if (/\.(?:css|scss|ts|tsx|js|jsx)$/.test(entry.name) && !/(?:\.before-|\.capture-|\.test\.|\.backup-)/.test(entry.name)) externalFiles.push(file);
  }
}
if (!fs.existsSync(vcRoot)) throw Error('Set NAGT_VENCORD_SRC to the inspected local Vencord src directory.');
walk(vcRoot);
const external = new Map(names.map(name => [name,[]]));
for (const file of externalFiles) {
  const text = fs.readFileSync(file,'utf8');
  for (const name of names) {
    if (!text.includes(name)) continue;
    text.split(/\r?\n/).forEach((line,index) => {
      if (!line.includes(name)) return;
      // A literal definition alone is not an external consumer.
      const consumed = new RegExp('var\\(\\s*'+name+'\\s*[,)]').test(line) ||
        /getPropertyValue|computedStyle|getComputedStyle/.test(line);
      external.get(name).push({source:'Vencord/src/'+path.relative(vcRoot,file).replace(/\\/g,'/'),line:index+1,kind:consumed?'consumer':'name-or-definition-only'});
    });
  }
}
const hybridOnly = ['--maru-app-margin','--maru-app-radius','--maru-titlebar-height','--maru-shell-tint','--maru-shell-sidebar-tint','--maru-shell-edge','--maru-shell-edge-dark'];
const controls = names.map(name => {
  const computed = differential.controls.find(control => control.name === name);
  const hoverCase = hover.controls.find(control => control.name === name);
  const current = currentFiles.flatMap(file => references(read(file),file,name));
  const alternate = alternateFiles.flatMap(file => references(read(file),file,name));
  const legacy = historical.flatMap(entry => references(entry.text,'git:'+entry.commit+':'+entry.file,name).map(ref => ({...ref,context:entry.context})));
  const outside = external.get(name);
  let classification, reason;
  if (computed.confirmedDifferential || hoverCase?.pass) {
    classification = 'Confirmed functional';
    reason = hoverCase?.pass ? 'Forced Chromium hover state changes real computed paint when this control changes.' : 'Changing this control changes a rendered CSS property on representative nodes using unchanged current stylesheets.';
  } else if (name === '--maru-select-background') {
    classification = 'Inactive';
    reason = 'The intended dropdown color is shadowed by a later same-specificity important fixed background-color on both supported popout classes.';
  } else if (outside.some(ref => ref.kind === 'consumer')) {
    classification = 'Externally consumed'; reason = 'Actual external source consumption found; runtime activation is not inferred.';
  } else if (legacy.length || alternate.length) {
    classification = 'Legacy compatibility';
    reason = 'An actual older/alternate implementation consumes this definition; no rendered effect was observed in the modeled full NAGT/Hybrid surfaces.';
  } else {
    classification = 'Unverified'; reason = 'No sufficient effect or historical/external consumer proof in the inspected scope.';
  }
  const notes = [];
  if (name === '--main-theme-color') notes.push('Current references only feed retained member-role/unread-bubble aliases with no terminal consumer in full NAGT. Modern controls use --maru-accent directly.');
  if (name === '--maru-home-favorites-offset') notes.push('Historical left-offset consumer at 6ced822:1511 was removed by e3fac05 guild-navigation alignment. The definition was retained; no reconnection is applied.');
  if (name === '--message-box-transparency') notes.push('Still consumed by the independent minimal theme panels/composer; full NAGT uses dedicated glass controls.');
  if (name === '--font-size') notes.push('Consumed by the old column-theme html rule; full NAGT/Hybrid does not use it.');
  if (name === '--maru-select-background') notes.push('Control reference: css/v3/naat.v3.css:788. Later fixed important background-color: css/v3/naat.v3.css:1594-1597. Two-mode color differentials stay unchanged. No correction was made.');
  const observations = computed.observations.filter(observation => observation.expected !== 'state-not-covered');
  if (hoverCase) observations.push({...hoverCase,scope:'Isolated Chromium CSS.forcePseudoState hover emulation; unchanged theme selectors; no real Discord interaction.'});
  return {name,owner:hybridOnly.includes(name)?'Hybrid':'NAGT',classification,classificationScope:'Current full NAGT + Hybrid synthetic functionality; alternate/historical/external evidence labeled separately.',reason,
    currentConsumers:current,alternateThemeConsumers:alternate,historicalConsumers:legacy,externalReferences:outside,
    computedEvidence:observations,actualDiscordPerControlRuntime:'Not individually varied in the active client; general integration passes do not prove every control.',
    notes,recommendation:classification==='Confirmed functional'?'Retain existing implementation; complete any desired actual-client per-control interaction checks.':classification==='Inactive'?'User review only: decide separately whether to remove the later fixed-color override or document this control as ineffective; preserve current appearance and regression-test any future fix.':'Retain the definition and value. Any future restoration, deprecation or repurposing requires separate review; no automatic rewiring.'};
});
const count = label => controls.filter(control => control.classification === label).length;
const counts = Object.fromEntries(['Confirmed functional','Externally consumed','Legacy compatibility','Inactive','Unverified'].map(label => [label,count(label)]));
const report = {format:1,controlsReviewed:controls.length,counts,
  scope:'Public control definitions audited against current full shared/Hybrid styles, independent minimal and old column themes, three historical Git sources, and local Vencord source. No private values or active CSS/settings were changed.',
  criteria:{
    'Confirmed functional':'A/B changes affect an actual rendered computed property using unchanged current CSS, including forced Chromium hover state where needed. Scope is synthetic; not an individual active-Discord pass.',
    'Externally consumed':'Actual external source var/getPropertyValue consumption, not a definition or matching variable name. Runtime enabling is separate.',
    'Legacy compatibility':'A real historical or alternate-theme consumer exists, but the modeled current full implementation has no rendered effect for the control.',
    'Inactive':'Current intended consumer is demonstrably shadowed/ineffective in the observed cascade.',
    'Unverified':'Evidence is insufficient for the other categories; do not infer operation or deletion.'},
  inputs:[...currentFiles,...alternateFiles].map(source => ({source,sha256:sha(read(source))})),
  historicalSources:historical.map(({text,...entry}) => ({...entry,sha256:sha(text)})),
  externalSearch:{logicalRoot:'Vencord/src',filesScanned:externalFiles.length,fileTypes:['css','scss','ts','tsx','js','jsx'],excluded:'Backup, before/capture snapshots and test files',literalPublicControlReferences:[...external.values()].reduce((n,refs)=>n+refs.length,0),actualConsumerCount:[...external.values()].reduce((n,refs)=>n+refs.filter(ref=>ref.kind==='consumer').length,0),limits:'Other installed plugins/builds and computed/dynamically constructed variable names outside these sources are not proven absent.'},
  deprecatedBackgrounds:{policy:'No deprecated video background code was restored or enabled. Deprecated background plugin sources are not evidence that any control is active.',publicControlConsumersFoundInInspectedDeprecatedPlugin:0,wallpaperEngine:'CSS image/paint controls are scoped to the theme; this audit does not activate or prove Wallpaper Engine capture/runtime operation.'},
  differential:{controlsProbed:122,motionAndReducedMotion:true,renderedEffectControls:counts['Confirmed functional'],hoverStateControls:2,shadowedControls:1,negativeCurrentSurfaceControls:51,scripts:['tests/controls/audit.cjs','tests/controls/hover.cjs']},
  limitations:['Synthetic representative DOM does not establish every current lazy-route React selector mount.','Classifications concern actual CSS effect in the documented fixture; live Discord per-control interaction is not inferred.','Remote artwork fetching, perceived glow direction, Wallpaper Engine operation and complete plugin behavior are not proven by computed-style changes.','Legacy compatibility means definitions remain for evidenced older/alternate consumers, not that those controls work in full current NAGT.','No variables were removed, repurposed, reconnected or given new values.'],
  controls};
if (report.controlsReviewed !== 122 || Object.values(counts).reduce((a,b)=>a+b,0)!==122) throw Error('Control coverage mismatch.');
const json = JSON.stringify(report,null,2)+'\n';
if (/C:\\\\Users|AppData|quickCssSha256|themeSha256|settingsFileSha256/.test(json)) throw Error('Private machine/configuration data in public report.');
fs.writeFileSync(path.join(root,'migration/final-control-audit.json'),json);
const links = refs => refs.slice(0,2).map(ref => ref.source.startsWith('git:') ? '`'+ref.source+':'+ref.line+'`' : '['+ref.source+':'+ref.line+'](../'+ref.source+')').join('; ');
const rows = controls.map(control => '| `'+control.name+'` | '+control.classification+' | '+(control.classification==='Confirmed functional'?'Computed CSS differential; representative fixture':control.name==='--maru-select-background'?'Later fixed color overrides control':control.name==='--maru-home-favorites-offset'?'Old rail offset intentionally removed':control.name==='--main-theme-color'?'Current alias chain has no terminal consumer':'Older/alternate consumer; inactive in modeled full theme')+' | '+links(control.currentConsumers.length?control.currentConsumers:control.alternateThemeConsumers.length?control.alternateThemeConsumers:control.historicalConsumers)+' |').join('\n');
const md = `# Final customization control functionality audit

All **122 controls** were reviewed. No definition, value, source consumer, plugin or active configuration was changed. The machine-readable record is [final-control-audit.json](final-control-audit.json).

| Primary classification | Controls | Meaning |
| --- | ---: | --- |
| Confirmed functional | ${counts['Confirmed functional']} | Actual computed CSS changes in the synthetic representative DOM using unchanged current stylesheets |
| Externally consumed | ${counts['Externally consumed']} | Actual external source consumer found; not inferred from a definition |
| Legacy compatibility | ${counts['Legacy compatibility']} | Historical/alternate consumer proven; no modeled current full-theme rendered effect |
| Inactive | ${counts.Inactive} | Intended current property is shadowed by a later fixed color |
| Unverified | ${counts.Unverified} | Insufficient evidence for a primary classification |

**Confirmed functional is fixture-scoped.** It does not mean that each variable was individually varied in actual Discord. All controls retain a separate unverified per-control active-client status. General visual/dependency passes do not substitute for individual interaction tests.

## Findings requiring review

- The original 50 controls without internal references all have real older consumers. Forty-nine are present in the pre-March-2025 UI implementation. The remaining \`--maru-home-favorites-offset\` had a rail-offset consumer removed by the October 22 alignment correction. Preserve these legacy definitions; do not silently reconnect them.
- \`--main-theme-color\` is a further legacy case: current references only feed member-role and unread-bubble aliases that have no terminal consumer in full NAGT. Current accent behavior uses \`--maru-accent\`.
- \`--maru-select-background\` is consumed earlier, but the later important fixed color at \`css/v3/naat.v3.css:1594-1597\` overrides its dropdown background color. Both motion modes reproduce the unchanged computed paint when this control is varied. A future correction or explicit inactive documentation is a user-review decision; no fix was made here.
- \`--message-box-transparency\` still has actual consumers in the independent minimal theme. \`--font-size\` has actual consumers in the old column themes. Neither establishes support in the full NAGT/Hybrid backend.
- No literal public-control consumer was found in **${externalFiles.length}** inspected current Vencord core/plugin source files. A definition/name alone would not count. Other builds or dynamically constructed names remain outside that conclusion.
- Deprecated video-background plugin code was not restored, enabled or counted as evidence of active functionality. Wallpaper Engine runtime/capture behavior remains separately scoped.

## Verification method and limits

\`node tests/controls/audit.cjs\` probes all 122 definitions against representative wallpaper, structural glass, overlay, icon/rail, message/reply, media and floating-shell elements using the current shared and Hybrid sources. It checks motion and reduced-motion computed paint/geometry/filter/animation properties. It also checks 51 negative controls against a vector of the modeled rendered properties. It does not duplicate implementation rules as expected CSS.

\`node tests/controls/hover.cjs\` then forces the real Chromium \`:hover\` state on two representative controls in a separate headless browser, covering the accent-hover and message-hover variables. This changes neither the theme stylesheet nor any user's app/browser. These are synthetic state-emulation results, not actual Discord mouse interaction.

An installed Chromium is required (\`NAGT_CHROME\` can select it). Diagnostics/profiles remain ignored. No public report contains personal control values, absolute machine paths, screenshots, settings projections or raw runtime logs. External source reproduction uses \`NAGT_VENCORD_SRC\` when the local source directory differs from the conventional location. After the two fixtures, \`node tests/controls/report.cjs\` regenerates this inventory from source evidence.

Historical consumers are identified by exact Git commit/file/line, including \`3e6c589700d9933169e955331147a009a7244d4f\` (before the March 2025 UI change) and \`6ced82238be183bb9747a49a9944785498f83753\` (before the October 22 rail correction). Legacy existence is evidence of compatibility intent, not a current-selector/runtime pass.

Remote artwork loading, actual lazy-route mounting, visual motion direction, Wallpaper Engine operation and individual active-client interactions remain outside these computed-style results. Any restoration, deprecation or reconnection recommendation requires review and separate regression testing.

## Per-control inventory

| Control | Primary classification | Scope / limitation | Source evidence |
| --- | --- | --- | --- |
${rows}
`;
fs.writeFileSync(path.join(root,'migration/final-control-audit.md'),md);
console.log(JSON.stringify({pass:true,controls:controls.length,counts,externalFilesScanned:externalFiles.length,reports:['migration/final-control-audit.json','migration/final-control-audit.md']},null,2));
