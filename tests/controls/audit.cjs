// Differential control audit against the real shared/Hybrid stylesheets.
// All generated HTML/profiles/results stay private; no active app is inspected.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '../..');
const runtime = path.join(root, '.local/control-audit');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
if (process.argv.length !== 2) throw Error('This audit accepts no arguments.');
const hybrid = read('source/hybrid.css').replace(/@import\s+[^;]+;/g, '');
const shared = read('css/v3/naat.v3.css');
const names = [...hybrid.match(/:root\s*\{([\s\S]*?)\n\}/)[1].matchAll(/^\s*(--[\w-]+)\s*:/gm)].map(m => m[1]);
if (names.length !== 122 || new Set(names).size !== 122) throw Error('Reviewed 122-control panel required.');
const specs = [];
function probe(name, target, properties, a, b, pseudo = null, mode = 'both') {
  specs.push({name, target, properties: properties.split(','), a, b, pseudo, mode, expected: 'change'});
}
const color = ['rgb(17, 71, 129)', 'rgb(171, 43, 91)'];
const tint = ['rgba(17, 71, 129, .23)', 'rgba(171, 43, 91, .67)'];
const image = ['linear-gradient(rgb(17,71,129),rgb(21,73,131))', 'linear-gradient(rgb(171,43,91),rgb(173,47,97))'];
const length = ['3px', '11px'];
probe('--maru-accent', '#brand', 'backgroundColor', ...color);
probe('--maru-accent-soft', '#selected', 'backgroundColor', ...tint);
probe('--maru-ui-text-color', '#dmname', 'color', ...color);
probe('--maru-ui-muted-text-color', '#dmsub', 'color', ...color);
probe('--theme-background-image', '#wallpaper', 'backgroundImage', ...image);
probe('--theme-background-position', '#wallpaper', 'backgroundPosition', '13% 29%', '71% 83%');
probe('--theme-background-size', '#wallpaper', 'backgroundSize', '45%', '77%');
probe('--theme-background-repeat', '#wallpaper', 'backgroundRepeat', 'repeat', 'no-repeat');
probe('--theme-transparency', '#background', 'backgroundColor', ...tint);
for (const [name, target] of Object.entries({settings:'settings', page:'page', modal:'modal', card:'card', activity:'activity', quest:'quest', shop:'product', composer:'composer', account:'account'})) {
  probe('--naat-glass-' + name, '#' + target, 'backgroundColor', ...tint);
}
probe('--naat-glass-player', '#panels', 'backgroundColor', ...tint, '::before');
probe('--naat-glass-blur', '#background', 'backdropFilter', ...length);
probe('--naat-glass-popout-blur', '#modal', 'backdropFilter', ...length);
probe('--naat-glass-activity-blur', '#panels', 'backdropFilter', ...length, '::before');
probe('--home-icon-image', '#homeicon', 'backgroundImage', ...image);
probe('--home-icon-image-position', '#homeicon', 'backgroundPosition', '13% 29%', '71% 83%');
probe('--home-icon-image-zoom', '#homeicon', 'backgroundSize', '45%', '77%');
probe('--home-icon-image-repeat', '#homeicon', 'backgroundRepeat', 'repeat', 'no-repeat');
probe('--maru-favorites-icon-image', '#favoriteicon', 'backgroundImage', ...image, '::before');
probe('--maru-favorites-icon-position', '#favoriteicon', 'backgroundPosition', '13% 29%', '71% 83%', '::before');
probe('--maru-favorites-icon-size', '#favoriteicon', 'backgroundSize', '45%', '77%', '::before');
probe('--maru-favorites-icon-repeat', '#favoriteicon', 'backgroundRepeat', 'repeat', 'no-repeat', '::before');
probe('--maru-app-margin', '#layers', 'marginLeft,marginBottom', '17px', '29px');
probe('--maru-app-radius', '#shell', 'borderTopLeftRadius', '7px', '19px');
probe('--maru-titlebar-height', '#app-mount', 'top', '27px', '43px', '::after');
probe('--maru-shell-tint', '#shell', 'backgroundColor', ...tint);
probe('--maru-shell-sidebar-tint', '#sidebar', 'backgroundColor', ...tint);
probe('--maru-shell-edge', '#app-mount', 'boxShadow', ...color, '::after');
probe('--maru-shell-edge-dark', '#shell', 'boxShadow', ...color);
probe('--server-listing-width', '#rail', 'width', '126px', '184px');
probe('--maru-guild-list-offset', '#guildnav', 'transform', ...length);
probe('--maru-home-favorites-width', '#slot', 'width,flexBasis', '49px', '61px');
probe('--maru-home-favorites-bottom-margin', '#tutorial', 'marginBottom', '-3px', '9px');
probe('--maru-message-background', '#message', 'backgroundColor', ...tint);
probe('--maru-message-radius', '#message', 'borderTopLeftRadius', ...length);
probe('--maru-message-padding-block', '#message', 'paddingTop,paddingBottom', ...length);
probe('--maru-message-padding-inline', '#message', 'paddingLeft,paddingRight', ...length);
probe('--maru-message-margin-left', '#message', 'marginLeft', '43px', '79px');
probe('--maru-message-margin-right', '#message', 'marginRight', '9px', '23px');
probe('--maru-message-row-gap', '#continuation', 'marginTop', ...length);
probe('--maru-reply-glow-opacity', '#reply', 'boxShadow', '21%', '79%');
probe('--maru-reply-glow-border-opacity', '#reply', 'borderTopColor', '21%', '79%');
probe('--maru-reply-glow-blur', '#reply', 'boxShadow', ...length);
probe('--maru-reply-glow-spread', '#reply', 'boxShadow', ...length);
probe('--code-markup-background-color', '#code', 'backgroundColor', ...tint);
probe('--embed-background-transparency', '#embed', 'backgroundColor', ...tint);
probe('--maru-select-background', '#select', 'backgroundColor', ...tint);
// The later fixed dropdown background-color wins over this earlier control.
specs.at(-1).expected = 'cascade-shadowed';
probe('--maru-media-knob-color', '#knob', 'backgroundColor,borderTopColor', ...color);
probe('--maru-media-progress-color', '#fill', 'backgroundColor', ...color);
probe('--maru-media-knob-glow', '#knob', 'boxShadow', '0 0 3px rgb(17,71,129)', '0 0 11px rgb(171,43,91)', null, 'reduced');
probe('--maru-media-progress-glow', '#fill', 'boxShadow', '0 0 3px rgb(17,71,129)', '0 0 11px rgb(171,43,91)', null, 'reduced');
probe('--maru-media-bar-glow-duration', '#fill', 'animationDuration', '3s', '11s', '::after', 'motion');
probe('--maru-media-bar-glow-spread', '#fill', 'paddingTop,filter', ...length, '::after', 'motion');
probe('--maru-media-knob-glow-duration', '#knob', 'animationDuration', '3s', '11s', '::after', 'motion');
probe('--maru-media-knob-glow-spread', '#knob', 'paddingTop,filter', ...length, '::after', 'motion');
probe('--maru-media-glow-opacity', '#fill', 'opacity', '21%', '79%', '::after', 'motion');
for (let n=1; n<=5; n++) probe('--maru-media-glow-color-' + n, '#fill', 'backgroundImage', ...color, '::after', 'motion');
// These two need a genuine hover state. They are inspected, not declared dead.
for (const [name, target] of [['--maru-accent-hover', '#brand'], ['--maru-message-background-hover', '#message']]) {
  specs.push({name,target,properties:['backgroundColor'],a:tint[0],b:tint[1],pseudo:null,mode:'both',expected:'state-not-covered'});
}
// The remaining controls are negative probes on representative current surfaces.
for (const name of names) if (!specs.some(p => p.name === name)) {
  specs.push({name,target:null,properties:[],a:tint[0],b:tint[1],pseudo:null,mode:'both',expected:'no-effect'});
}
const markup = `
<div id="app-mount" class="theme-dark">
 <div id="wallpaper" class="appMount_gEkNtR"></div><div id="background" class="bg_Fd0FEH"></div>
 <div id="layers" class="layers_QbT-Jy"><div id="shell" class="content_pog62O"><div id="sidebar" class="sidebar_pog62O"></div></div></div>
 <div id="settings" class="standardSidebarView_jnk11m"></div><div id="page" class="aside_HbUF2J"><div id="activity" class="activity__5be3e"></div></div>
 <div id="modal" class="root__KoJTP"></div><div id="card" class="mainTableContainer_-blG2T"></div>
 <div id="quest" class="questTile_e8rJ7m"></div><div id="product" class="productCardContainer_UGbKo5"></div>
 <div id="composer" class="channelTextArea_z_gUBg"></div>
 <div id="panels" class="panels_pog62O"><div id="account" class="container_g6VwXp"></div>
  <div id="vc-spotify-player"><div id="vc-spotify-progress-bar"><div class="slider_fixture"><div id="fill" class="barFill_fixture"></div></div></div><div role="slider"><div id="knob" class="grabber_fixture"></div></div></div>
 </div>
 <div class="listItemWrapper_tQErD4"><div class="wrapper_hqZPsU"><div class="wrapper_JJ-hgR"><div id="homeicon" class="childWrapper_JJ-hgR childWrapperNoHoverBg_JJ-hgR"></div></div></div></div>
 <nav id="rail" class="wrapper_5dqHTG"><div id="guildnav" data-list-id="guildsnav"><div class="scroller_fixture"><div id="tutorial" class="tutorialContainer_1IyMuq"></div><div id="slot" class="listItem_rwEpIL"><div data-list-item-id="favorites-fixture"><div id="favoriteicon" class="childWrapper_JJ-hgR"></div></div></div></div></div></nav>
 <div id="message" class="wrapper_2i8Bfm groupStart_SY_P2T"></div><div id="continuation" class="wrapper_2i8Bfm"></div><div id="reply" class="wrapper_2i8Bfm mentioned_SY_P2T"></div>
 <div id="selected" class="optionButtonWrapper_87WSWY selected_87WSWY"></div><button id="brand" class="button_F7qvhY primary_F7qvhY">Control</button>
 <div class="privateChannels_fixture"><a data-list-item-id="private-channels-uid_fixture"><span class="nameAndDecorators_fixture"><span id="dmname" class="name_fixture">Name</span></span><span id="dmsub" class="subText_fixture">Status</span></a></div>
 <div id="code" class="textContainer_BOOBu-"></div><div id="embed" class="embedFull_XyW1ZT"></div><div id="select" class="popout_uFkqU2"></div>
</div><pre id="results"></pre>`;
function runFixture(specs) {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const controls = [];
  const read = spec => {
    const node = document.querySelector(spec.target);
    if (!node) throw Error('Missing representative target ' + spec.target);
    const css = getComputedStyle(node, spec.pseudo);
    return spec.properties.map(property => css[property]);
  };
  const negativeVector = () => specs.filter(s => s.expected === 'change').map(s => read(s)).flat();
  for (const spec of specs) {
    if (spec.mode !== 'both' && spec.mode !== (reduced ? 'reduced' : 'motion')) continue;
    root.style.setProperty(spec.name, spec.a);
    const a = spec.expected === 'no-effect' ? negativeVector() : read(spec);
    root.style.setProperty(spec.name, spec.b);
    const b = spec.expected === 'no-effect' ? negativeVector() : read(spec);
    root.style.removeProperty(spec.name);
    const changed = JSON.stringify(a) !== JSON.stringify(b);
    controls.push({name:spec.name,expected:spec.expected,changed,
      pass:spec.expected === 'change' ? changed : ['no-effect','cascade-shadowed'].includes(spec.expected) ? !changed : null,
      target:spec.target,properties:spec.properties,pseudo:spec.pseudo,
      a,b,scope:spec.expected === 'state-not-covered' ? 'Hover state not exercised; no functionality verdict.' : 'Representative current stylesheet/selector differential; not live Discord mounting.'});
  }
  document.getElementById('results').textContent = JSON.stringify({
    reduced,pass:controls.every(c => c.pass !== false),controls,
    scope:'Synthetic computed-style differential using unmodified current source, no network or active Vencord access.'
  });
}
fs.mkdirSync(runtime, {recursive:true});
const css = 'html,body{margin:0}#app-mount{width:1100px;min-height:900px}#app-mount>div{min-height:16px}.slider_fixture{width:200px;height:8px;position:relative}.barFill_fixture{width:70px;height:4px}.grabber_fixture{width:8px;height:8px;position:relative}' + shared + '\n' + hybrid + '\n*::before,*::after{animation-play-state:paused!important;animation-delay:0s!important}';
const html = '<!doctype html><html><head><meta charset="utf-8"><style>' + css + '</style></head><body>' + markup + '<script>(' + runFixture.toString() + ')(' + JSON.stringify(specs) + ')</script></body></html>';
const chrome = process.env.NAGT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!fs.existsSync(chrome)) throw Error('Installed Chromium required; set NAGT_CHROME.');
const all = [];
for (const reduced of [false,true]) {
  const name = reduced ? 'reduced' : 'motion';
  const file = path.join(runtime, name + '.html');
  fs.writeFileSync(file, html);
  const args = ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND','--window-size=1280,1000','--virtual-time-budget=12000','--dump-dom','--user-data-dir='+path.join(runtime,name+'-profile'),...(reduced?['--force-prefers-reduced-motion=reduce']:[]),pathToFileURL(file).href];
  const result = cp.spawnSync(chrome,args,{encoding:'utf8',windowsHide:true,maxBuffer:20*1024*1024,timeout:45000});
  fs.writeFileSync(path.join(runtime,name+'.stderr.log'),result.stderr||'');
  fs.writeFileSync(path.join(runtime,name+'.dom.html'),result.stdout||'');
  if (result.error || result.status !== 0) throw Error(String(result.error||result.stderr));
  const match = result.stdout.match(/<pre id="results">([\s\S]*?)<\/pre>/);
  if (!match) throw Error('Missing differential fixture result: ' + name);
  const parsed = JSON.parse(match[1].replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'));
  fs.writeFileSync(path.join(runtime,name+'.results.json'),JSON.stringify(parsed,null,2)+'\n');
  all.push(parsed);
}
const summary = names.map(name => {
  const observations = all.flatMap(r => r.controls.filter(c => c.name === name).map(c => ({...c,reduced:r.reduced})));
  return {name,confirmedDifferential:observations.some(c => c.expected === 'change' && c.pass),
    stateNotCovered:observations.some(c => c.expected === 'state-not-covered'),
    cascadeShadowed:observations.some(c => c.expected === 'cascade-shadowed' && c.pass),
    noEffectInModeledSurfaces:observations.every(c => c.expected === 'no-effect' && c.pass),
    failed:observations.some(c => c.pass === false),
    observations:observations.map(({a,b,...safe}) => safe)};
});
const result = {format:1,sourceFiles:['css/v3/naat.v3.css','source/hybrid.css'],
  scope:'122-control synthetic differential; hover-only controls remain unverified; no active application/values changed.',
  pass:all.every(r => r.pass),controlCount:names.length,
  confirmed:summary.filter(c => c.confirmedDifferential).length,
  stateNotCovered:summary.filter(c => c.stateNotCovered).length,
  cascadeShadowed:summary.filter(c => c.cascadeShadowed).length,
  noEffect:summary.filter(c => c.noEffectInModeledSurfaces).length,
  controls:summary};
fs.writeFileSync(path.join(runtime,'results.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({pass:result.pass,controls:result.controlCount,confirmed:result.confirmed,stateNotCovered:result.stateNotCovered,cascadeShadowed:result.cascadeShadowed,noEffect:result.noEffect,failed:summary.filter(c=>c.failed).map(c=>c.name),results:'.local/control-audit/results.json'},null,2));
if (!result.pass) process.exitCode = 1;
