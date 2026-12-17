// Focused integration fixtures for the consolidated, user-tested glass tail.
// Uses current editable CSS and isolated file:// documents; never changes
// Vencord files or starts/stops the user's running development server.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { applyPersonalControls, assertSafeOutput } = require('../scripts/build.cjs');
const root = path.resolve(__dirname, '..');
const outputRoot = path.join(root,'.local/test-output');
assertSafeOutput('.local/test-output/sentinel');
fs.mkdirSync(outputRoot,{recursive:true});
const runtime = fs.mkdtempSync(path.join(outputRoot,'coverage-'));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const checks = [];
function check(name, pass, detail) { checks.push({ name, pass: !!pass, ...(detail === undefined ? {} : { detail }) }); }
if (process.argv.length !== 2) throw new Error('Usage: node tests/coverage.cjs (no arguments).');

function panel(css) {
  const match = css.match(/:root\s*\{([\s\S]*?)\n\}/);
  if (!match) throw new Error('Missing public customization panel.');
  const values = [...match[1].matchAll(/^[ \t]*(--[\w-]+)[ \t]*:[ \t]*([^\r\n]*?);[ \t]*(?:\/\*[^\r\n]*\*\/[ \t]*)?$/gm)].map(item => [item[1], item[2].trim()]);
  if (new Set(values.map(([name]) => name)).size !== values.length) throw new Error('Repeated customization definition.');
  return Object.fromEntries(values);
}
const withoutImport = css => css.replace(/@import\s+url\([^)]*\)\s*;/g, '');
async function chrome(name, html) {
  fs.writeFileSync(path.join(runtime, name + '.html'), html);
  const executable = process.env.NAGT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  if (!fs.existsSync(executable)) throw new Error('Chrome unavailable; set NAGT_CHROME to an installed Chromium executable.');
  const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost',
    '--window-size=1440,1100', '--force-device-scale-factor=1', '--virtual-time-budget=12000',
    '--run-all-compositor-stages-before-draw', '--dump-dom',
    '--user-data-dir=' + path.join(runtime, name + '-profile'), pathToFileURL(path.join(runtime, name + '.html')).href];
  const result = cp.spawnSync(executable, args, { encoding: 'utf8', windowsHide: true, timeout: 45000, maxBuffer: 25 * 1024 * 1024 });
  fs.writeFileSync(path.join(runtime, name + '.dom.html'), result.stdout || '');
  fs.writeFileSync(path.join(runtime, name + '.stderr.log'), result.stderr || '');
  if (result.error || result.status !== 0) throw new Error(name + ': ' + String(result.error || result.stderr));
  const match = result.stdout.match(/<pre id="results">([\s\S]*?)<\/pre>/);
  if (!match) throw new Error(name + ': fixture results missing.');
  const parsed = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  fs.writeFileSync(path.join(runtime, name + '.results.json'), JSON.stringify(parsed, null, 2) + '\n');
  for (const item of parsed.checks || []) check(name + ': ' + item.name, item.pass, item.detail);
  check(name + ': browser completed', parsed.pass);
}

function fixture(mode, shared, customization, expected) {
  const native = `
  :root {--border-subtle:rgba(90,110,130,.4)}
  html,body{margin:0}body{font-family:Arial}#app-mount{position:relative}
  .nativeSurface{background-color:rgb(17,24,32);background-image:linear-gradient(20deg,rgb(51,62,73),rgb(74,85,96));border:2px solid rgb(31,41,51);box-shadow:0 0 3px rgb(90,30,20);padding:3px}
  .art{background-color:rgb(48,58,68);background-image:linear-gradient(50deg,rgb(70,10,90),rgb(10,20,160));width:40px;height:30px}
  .testAction{background:rgb(34,54,74);color:rgb(221,231,241);border:1px solid rgb(91,101,111);cursor:pointer}
  .testAction[aria-selected=true],.testAction.state-hover{background:rgb(4,108,88)}
  [data-native-call]{background-color:rgb(23,29,37)!important}
  .pulseGradient_BUFBam{display:block;width:300px;height:80px;background:linear-gradient(25deg,blue,purple)}
  .resizeHandle_6EXS-A{width:4px;height:90px;cursor:col-resize;pointer-events:auto}
  .children_ybUK7Z::after{content:"";display:block;width:70px;height:10px;background:linear-gradient(90deg,red,blue)}
  .cardAnimation{animation:test-art-motion 2s linear infinite}@keyframes test-art-motion{from{opacity:.8}to{opacity:1}}
  `;
  const structure = `<div id="app-mount">
    <section id="shop-root" class="shopViewWrapper_Mqg79R nativeSurface"><div id="shop-container" class="shopContainer_XBXDcd nativeSurface"><div id="shop-inner" class="shop_XBXDcd nativeSurface">
      <div id="promo" class="art"></div><div id="product" class="art cardAnimation"><button id="product-button" class="testAction">Preview</button></div></div></div></section>
    <section id="browse" class="shopScroll_4Qm5zV nativeSurface"><div id="filter-overlay" class="filterOverlay_4Qm5zV nativeSurface"><div id="filter-content" class="filterOverlayContent_4Qm5zV nativeSurface"><div id="filter-bar" class="filterBar_sO1rm5 nativeSurface"><div id="filter-section" class="filterSection_sO1rm5 nativeSurface"><button id="filter-selected" class="testAction" aria-selected="true">Filter</button><input id="filter-checkbox" type="checkbox"></div></div></div></div></section>
    <section id="game" class="container_Og3lGk standalone_Og3lGk nativeSurface"><header id="game-header" class="headerContainer_future nativeSurface"></header><div id="hero-leading" class="heroContainer_future nativeSurface art"></div><div id="hero-mixed" class="nativeSurface heroContainer_other art"></div><div id="game-background" class="backgroundContainer_future nativeSurface art"></div><div id="background-mixed" class="nativeSurface backgroundContainer_other art"></div></section>
    <section id="wrong-game" class="container_Og3IGk standalone_Og3IGk nativeSurface"><div id="wrong-hero" class="heroContainer_future nativeSurface"></div></section>
    <div id="unrelated-hero" class="heroContainer_future nativeSurface"></div><div id="unrelated-header" class="headerContainer_future nativeSurface"></div>
    <section id="call-wrapper" class="wrapper_hbKzX7 nativeSurface" data-native-call><div id="call-container" class="callContainer_hbKzX7 nativeSurface" data-native-call><div id="call-root" class="root_rTsZa_ nativeSurface" data-native-call><video id="camera" class="art"></video><div id="screen-share" class="art"></div><div id="avatar" class="art"></div><button id="call-control" class="testAction">Mute</button><div id="empty-voice" class="container_mBjXoo nativeSurface" data-native-call><div id="empty-gradient" class="pulseGradient_BUFBam"></div><span id="empty-label">No one is currently in voice</span><button id="join-voice" class="testAction">Join Voice</button></div></div></div></section>
    <aside id="devtools" class="container_6EXS-A nativeSurface" data-app-right-panel="true"><div id="dev-sidebar" class="sidebarContent_6EXS-A nativeSurface"><header id="dev-header" class="headerBar_Jtnpgj nativeSurface"><div id="dev-header-gradient" class="children_ybUK7Z"></div><button id="dev-action" class="testAction state-hover">Search</button><input id="dev-search" value="event"></header><div id="dev-tab-container" class="tabBarContainer_Jtnpgj nativeSurface"><div id="dev-tab" class="tabBar_Jtnpgj nativeSurface"><button id="dev-selected" class="testAction" aria-selected="true">Analytics</button></div></div><div id="dev-menu" class="menu_Jtnpgj nativeSurface"></div><div id="dev-panel" class="panel_Jtnpgj nativeSurface"><div id="dev-toolbar" class="toolbar_6ew4r1 nativeSurface"></div><div id="dev-table-container" class="tableContainer_Jtnpgj nativeSurface"><table><thead id="dev-thead" class="nativeSurface"><tr><th id="dev-th" class="nativeSurface">Event</th></tr></thead><tbody><tr id="dev-row"><td id="dev-cell">Store event detail</td></tr></tbody></table><div id="dev-column" role="columnheader" class="nativeSurface"></div><div id="dev-table-leading" class="tableHeader_fixture nativeSurface"></div><div id="dev-table-mixed" class="nativeSurface tableHeader_other"></div></div></div><div id="dev-resize" class="resizeHandle_6EXS-A nativeSurface"></div></div></aside>
    <div id="unrelated-panel" class="panel_Jtnpgj nativeSurface"></div><div id="unrelated-table" class="tableHeader_fixture nativeSurface"></div><div id="unrelated-gradient" class="children_ybUK7Z"></div>
  </div>
  <div id="outside-filter" class="filterBar_sO1rm5 nativeSurface"></div><div id="outside-dev" class="container_6EXS-A nativeSurface" data-app-right-panel="true"><div id="outside-dev-header" class="headerBar_Jtnpgj nativeSurface"></div></div><div id="outside-empty" class="container_mBjXoo"><div id="outside-gradient" class="pulseGradient_BUFBam"></div></div><div id="outside-call" class="wrapper_hbKzX7 nativeSurface" data-native-call></div>`;
  const layoutCss = `html,body{margin:0;width:100%;height:100%}#app-mount{display:flex;width:100%;height:600px}.layers_QbT-Jy{flex:1 1 auto;min-width:0}.content_pog62O{width:100%;height:100%}.nativeRightPanel{flex:0 0 auto;height:600px}`;
  const layoutHtml = `<!doctype html><html><head><style>${layoutCss}</style><style>${shared}</style><style>${customization}</style></head><body><div id="app-mount"><main id="native-shell" class="layers_QbT-Jy"><div id="native-content" class="content_pog62O"></div></main></div></body></html>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${native}</style><style>${shared}</style><style>${customization}</style></head><body>${structure}<pre id="results"></pre><script>
  window.addEventListener('load',()=>setTimeout(()=>{
    const checks=[];const check=(name,pass,detail)=>checks.push({name,pass:!!pass,...(detail===undefined?{}:{detail})});
    const node=id=>document.getElementById(id),cs=(id,pseudo)=>getComputedStyle(node(id),pseudo),clear=id=>cs(id).backgroundColor==='rgba(0, 0, 0, 0)',art=id=>cs(id).backgroundImage.includes('linear-gradient');
    try{
      check('Featured/Orbs structural backgrounds are glass',['shop-root','shop-container','shop-inner'].every(clear));
      check('Promotional and product artwork preserved',['promo','product'].every(art));
      check('Product animation preserved',cs('product').animationName==='test-art-motion');
      check('Product preview control remains usable',!node('product-button').disabled&&cs('product-button').pointerEvents==='auto');
      check('Browse existing structural glass retained',clear('browse'));
      for(const id of ['filter-overlay','filter-content','filter-bar','filter-section'])check(id+' is boxless',clear(id)&&cs(id).backgroundImage==='none'&&cs(id).boxShadow==='none'&&cs(id).borderTopColor==='rgba(0, 0, 0, 0)');
      node('filter-checkbox').click();check('Filter control behavior and selected state retained',node('filter-checkbox').checked&&cs('filter-selected').backgroundColor==='rgb(4, 108, 88)');
      check('Game root uses exact lower-case-l Og3lGk selector',clear('game')&&clear('game-header'));
      check('Wrong upper-case-I game identifier is untouched',cs('wrong-game').backgroundColor==='rgb(17, 24, 32)'&&cs('wrong-hero').backgroundColor==='rgb(17, 24, 32)');
      for(const id of ['hero-leading','hero-mixed','game-background','background-mixed'])check(id+' removes only structural color',clear(id)&&art(id));
      check('Unrelated hero/header prefixes remain native',['unrelated-hero','unrelated-header'].every(id=>cs(id).backgroundColor==='rgb(17, 24, 32)'));
      check('Private/group/server call wrappers defeat opaque native paint',['call-wrapper','call-container','call-root','empty-voice'].every(clear));
      check('Camera/screen-share/avatar content is preserved',['camera','screen-share','avatar'].every(id=>art(id)&&cs(id).visibility==='visible'&&cs(id).opacity==='1'));
      check('Call controls are present and usable',cs('call-control').pointerEvents==='auto'&&!node('call-control').disabled);
      check('Empty-voice structural gradient hidden without removing its layout',cs('empty-gradient').visibility==='hidden'&&cs('empty-gradient').display==='block'&&node('empty-gradient').getBoundingClientRect().height===80);
      check('Empty-voice label and Join Voice stay visible',cs('empty-label').visibility==='visible'&&cs('join-voice').visibility==='visible'&&cs('join-voice').pointerEvents==='auto');
      const reference=document.createElement('div');reference.style.backgroundColor='var(--theme-transparency)';document.body.append(reference);
      check('DevTools reuses current theme transparency',cs('devtools').backgroundColor===getComputedStyle(reference).backgroundColor&&cs('devtools').backgroundImage==='none');
      for(const id of ['dev-sidebar','dev-header','dev-tab-container','dev-tab','dev-menu','dev-panel','dev-toolbar','dev-table-container','dev-thead','dev-th','dev-column','dev-table-leading','dev-table-mixed'])check(id+' structural paint is clear',clear(id)&&cs(id).backgroundImage==='none');
      check('DevTools and sidebar have no opaque outer border/shadow',['devtools','dev-sidebar'].every(id=>cs(id).borderTopColor==='rgba(0, 0, 0, 0)'&&cs(id).boxShadow==='none'));
      check('DevTools resize handle keeps native hit area and resize cursor',clear('dev-resize')&&cs('dev-resize').boxShadow==='none'&&node('dev-resize').getBoundingClientRect().width===14&&cs('dev-resize').cursor==='col-resize'&&cs('dev-resize').pointerEvents==='auto');
      check('Native header pseudo gradient removed only in DevTools',cs('dev-header-gradient','::after').display==='none'&&cs('unrelated-gradient','::after').display==='block');
      check('DevTools header dividers use native shared token',['dev-header','dev-tab-container','dev-tab'].every(id=>cs(id).borderTopColor==='rgba(90, 110, 130, 0.4)'&&cs(id).boxShadow==='none'));
      check('DevTools controls, selected/hover paint and search are preserved',cs('dev-selected').backgroundColor==='rgb(4, 108, 88)'&&cs('dev-action').backgroundColor==='rgb(4, 108, 88)'&&node('dev-search').value==='event'&&cs('dev-action').pointerEvents==='auto');
      check('DevTools event/detail text remains present',node('dev-cell').textContent==='Store event detail');
      check('No independent DevTools/filter/card backdrop blur added',['devtools','dev-panel','filter-bar','product'].every(id=>cs(id).backdropFilter==='none'));
      check('Unrelated structural classes remain native',['unrelated-panel','unrelated-table','outside-filter','outside-dev','outside-dev-header'].every(id=>cs(id).backgroundColor==='rgb(17, 24, 32)'));
      check('Unrelated empty-state and call scopes are preserved',cs('outside-gradient').visibility==='visible'&&cs('outside-call').backgroundColor==='rgb(23, 29, 37)');
      const expectedFrame=document.createElement('iframe');document.body.append(expectedFrame);const expectedDoc=expectedFrame.contentDocument;
      const panel=expectedDoc.createElement('style');panel.textContent=${JSON.stringify(':root{' + Object.entries(expected).map(([key, value]) => key + ':' + value + ';').join('') + '}')};expectedDoc.head.append(panel);
      const actual=getComputedStyle(document.documentElement),referenceControls=expectedFrame.contentWindow.getComputedStyle(expectedDoc.documentElement),names=${JSON.stringify(Object.keys(expected))};
      check('${mode==='hybrid'?'All122 personal':'All115 public NAGT'} controls preserve intended values',names.length===${mode==='hybrid'?122:115}&&names.every(name=>actual.getPropertyValue(name).trim()===referenceControls.getPropertyValue(name).trim()));
      const frame=document.createElement('iframe');frame.style.cssText='width:1100px;height:700px;border:0';document.body.append(frame);const doc=frame.contentDocument;doc.open();doc.write(${JSON.stringify(layoutHtml)});doc.close();
      const win=frame.contentWindow,app=doc.getElementById('app-mount'),shell=doc.getElementById('native-shell'),content=doc.getElementById('native-content');
      const rect=element=>element.getBoundingClientRect(),near=(a,b)=>Math.abs(a-b)<.5;
      const initialWidth=rect(shell).width,initialBorder=win.getComputedStyle(app,'::after').boxShadow;
      check('Closed layout has expected shell margins and radius',near(rect(shell).left,${mode==='hybrid'?24:0})&&win.getComputedStyle(content).borderRadius===${JSON.stringify(mode==='hybrid'?'10px':'0px')});
      const dock=doc.createElement('aside');dock.className='container_6EXS-A nativeRightPanel';dock.dataset.appRightPanel='true';dock.style.width='240px';app.append(dock);
      const openWidth=rect(shell).width;
      check('Native flex contracts shell for the actual opened panel',near(initialWidth-openWidth,240)&&near(rect(dock).width,240)&&near(rect(dock).left-rect(shell).right,${mode==='hybrid'?24:0}));
      check('Only Hybrid viewport border paint is suppressed while docked',win.getComputedStyle(app,'::after').boxShadow==='none'&&${mode==='hybrid'?'initialBorder!=="none"':'initialBorder==="none"'});
      dock.style.width='360px';
      check('Native layout follows panel resize without a fixed theme width',near(openWidth-rect(shell).width,120)&&near(rect(dock).width,360)&&near(rect(dock).left-rect(shell).right,${mode==='hybrid'?24:0}));
      check('Docked layout has no overlap or horizontal overflow',rect(shell).right<=rect(dock).left&&doc.documentElement.scrollWidth<=doc.documentElement.clientWidth);
      dock.remove();
      check('Closing panel restores shell width and original border',near(rect(shell).width,initialWidth)&&win.getComputedStyle(app,'::after').boxShadow===initialBorder);
    }catch(error){check('No integration fixture exception',false,String(error.stack||error));}
    document.getElementById('results').textContent=JSON.stringify({pass:checks.every(item=>item.pass),checks});
  },300));</script></body></html>`;
}

async function main() {
  fs.mkdirSync(runtime, { recursive: true });
  const shared = read('css/v3/naat.v3.css');
  const official = read('NotAnotherGlassTheme.theme.css');
  const sourceHybrid = read('css/v3/hybrid.css');
  const input = '.local/nagt-inputs/personal-controls.json';
  const personal = fs.existsSync(path.join(root,input)) ? JSON.parse(read(input)) : {controls:panel(sourceHybrid)};
  const hybrid = applyPersonalControls(sourceHybrid, personal);
  const stripComments = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
  const cleanShared = stripComments(shared);
  check('Shared backend retains exactly15 backdrop-filter declarations', (cleanShared.match(/(?:-webkit-)?backdrop-filter\s*:/g) || []).length === 15);
  const exclusive = Object.keys(panel(sourceHybrid)).filter(name => !Object.hasOwn(panel(official),name));
  check('Shared coverage consumes no Hybrid-exclusive variables', exclusive.length === 7 && exclusive.every(name => !cleanShared.includes(name)));
  check('Game identifier retains the verified lower-case l', cleanShared.includes('.container_Og3lGk.standalone_Og3lGk') && !cleanShared.includes('Og3IGk'));
  check('Hybrid still has all122 customization definitions', Object.keys(panel(hybrid)).length === 122);
  check('All122 private values retained exactly', Object.entries(personal.controls).length === 122 && Object.entries(personal.controls).every(([name, value]) => panel(hybrid)[name] === value));
  check('No hardcoded docked-panel width added to Hybrid', !/(?:devtools|right.panel|docked)[^{}]*\{[^}]*\b(?:width|min-width|max-width|inset|right)\s*:/i.test(stripComments(sourceHybrid)));
  await chrome('shared-nagt-coverage', fixture('base', shared, withoutImport(official), panel(official)));
  await chrome('personal-hybrid-coverage', fixture('hybrid', shared, withoutImport(official) + '\n' + withoutImport(hybrid), personal.controls));
}
main().catch(error => check('Integration validation completed without exception', false, String(error.stack || error))).finally(() => {
  fs.mkdirSync(runtime, { recursive: true });
  const result = { scope: 'Fresh synthetic computed-style and native-flex model tests only; not actual Discord/Vencord runtime verification.', pass: checks.length > 0 && checks.every(item => item.pass), checks };
  fs.writeFileSync(path.join(runtime, 'results.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ pass: result.pass, checks: checks.length, failed: checks.filter(item => !item.pass), ...(!result.pass?{results:runtime}:{}) }, null, 2));
  if(result.pass) {
    if(!runtime.startsWith(outputRoot+path.sep)) throw Error('Invalid test cleanup path');
    fs.rmSync(runtime,{recursive:true,force:true});
    if(fs.readdirSync(outputRoot).length===0) fs.rmdirSync(outputRoot);
  }
  if (!result.pass) process.exitCode = 1;
});
