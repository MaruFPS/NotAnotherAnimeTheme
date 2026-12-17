// Force CSS :hover only inside a new isolated headless test browser.
// This reads the fixture from audit.cjs; no user's browser/app is connected.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '../..');
const runtime = path.join(root, '.local/control-audit');
if (process.argv.length !== 2) throw Error('This test accepts no arguments.');
const file = path.join(runtime, 'motion.html');
if (!fs.existsSync(file)) throw Error('Run node tests/controls/audit.cjs first.');
const chrome = process.env.NAGT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!fs.existsSync(chrome)) throw Error('Installed Chromium required; set NAGT_CHROME.');
const profile = path.join(runtime, 'hover-profile-' + Date.now());
fs.mkdirSync(profile, {recursive:true});
const child = cp.spawn(chrome, ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'], {windowsHide:true,stdio:['ignore','ignore','pipe']});
let errors = ''; child.stderr.on('data', data => errors += data);
let socket, serial = 0;
const pending = new Map();
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++serial;
    const timeout = setTimeout(() => {pending.delete(id);reject(Error('CDP timeout: '+method));}, 10000);
    pending.set(id, {resolve: value => {clearTimeout(timeout);resolve(value);}, reject: error => {clearTimeout(timeout);reject(error);}});
    socket.send(JSON.stringify({id,method,params}));
  });
}
async function main() {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i=0; i<80 && !fs.existsSync(portFile); i++) await pause(100);
  if (!fs.existsSync(portFile)) throw Error('Isolated Chromium debugging port unavailable.');
  const port = Number(fs.readFileSync(portFile,'utf8').split(/\r?\n/)[0]);
  const tabs = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  const page = tabs.find(tab => tab.type === 'page');
  if (!page?.webSocketDebuggerUrl) throw Error('Isolated test page missing.');
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject) => {socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  socket.addEventListener('message', event => {
    const response = JSON.parse(event.data);
    if (!response.id || !pending.has(response.id)) return;
    const handler = pending.get(response.id); pending.delete(response.id);
    if (response.error) handler.reject(Error(JSON.stringify(response.error))); else handler.resolve(response.result);
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable');
  await send('Page.navigate', {url:pathToFileURL(file).href});
  await pause(700);
  const document = await send('DOM.getDocument');
  const controls = [];
  for (const [name,selector] of [['--maru-accent-hover','#brand'],['--maru-message-background-hover','#message']]) {
    const {nodeId} = await send('DOM.querySelector',{nodeId:document.root.nodeId,selector});
    if (!nodeId) throw Error('Missing hover fixture node '+selector);
    await send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']});
    const expression = `(()=>{const root=document.documentElement,node=document.querySelector(${JSON.stringify(selector)});root.style.setProperty(${JSON.stringify(name)},'rgb(17,71,129)');const a=getComputedStyle(node).backgroundColor;root.style.setProperty(${JSON.stringify(name)},'rgb(171,43,91)');const b=getComputedStyle(node).backgroundColor;root.style.removeProperty(${JSON.stringify(name)});return {name:${JSON.stringify(name)},target:${JSON.stringify(selector)},property:'backgroundColor',changed:a!==b,pass:a!==b};})()`;
    const evaluation = await send('Runtime.evaluate',{expression,returnByValue:true});
    if (evaluation.exceptionDetails) throw Error('Hover evaluation exception.');
    controls.push(evaluation.result.value);
    await send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]});
  }
  const result = {format:1,scope:'Synthetic actual Chromium :hover state emulation on representative nodes with unchanged current CSS; not a live Discord interaction pass.',pass:controls.every(control=>control.pass),controls};
  fs.writeFileSync(path.join(runtime,'hover.results.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({pass:result.pass,controls:controls.length,results:'.local/control-audit/hover.results.json'},null,2));
  if (!result.pass) process.exitCode = 1;
}
main().catch(error => {console.error(error.message);process.exitCode=1;}).finally(async () => {
  if (socket?.readyState === WebSocket.OPEN) {try {await send('Browser.close');} catch {} socket.close();}
  if (child.exitCode === null) child.kill();
  fs.writeFileSync(path.join(runtime,'hover.stderr.log'),errors);
});
