// Focused CLI regression checks in private, isolated fake APPDATA/project trees.
// The real QuickCSS is read once as input; no active files are changed or deleted.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const vm = require('node:vm');
const root = fs.realpathSync(path.resolve(__dirname, '..'));
const base = path.join(root, '.local/test-output');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const sourceScript = fs.readFileSync(path.join(root, 'scripts/capture-personal-controls.cjs'));
const actualQuickCss = path.join(process.env.APPDATA || '', 'Vencord/settings/quickCss.css');
if (!process.env.APPDATA) throw Error('APPDATA is needed to read the current QuickCSS preservation input.');
const activeBytes = fs.readFileSync(actualQuickCss);

// Reject pre-existing links in test output ancestors before creating private data.
let cursor = root;
for (const part of path.relative(root, base).split(path.sep)) {
  cursor = path.join(cursor, part);
  try { if (fs.lstatSync(cursor).isSymbolicLink()) throw Error('Linked test output ancestor rejected.'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
fs.mkdirSync(base, { recursive: true });
const runtime = fs.mkdtempSync(path.join(base, 'run-'));
const appData = path.join(runtime, 'appdata');
const fakeQuickCss = path.join(appData, 'Vencord/settings/quickCss.css');
fs.mkdirSync(path.dirname(fakeQuickCss), { recursive: true });
fs.writeFileSync(fakeQuickCss, activeBytes);
const checks = [], limitations = [];
let fakeSourcesReadOnly = true;
function check(name, pass) { checks.push({ name, pass: !!pass }); }
function requirePass(condition, message) { if (!condition) throw Error(message); }
function project(name) {
  const directory = path.join(runtime, name);
  fs.mkdirSync(path.join(directory, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(directory, 'scripts/capture-personal-controls.cjs'), sourceScript);
  return directory;
}
function state(directory) {
  const items = [];
  function visit(current) {
    if (!fs.existsSync(current)) return;
    for (const item of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, item.name), relative = path.relative(directory, full);
      if (item.isSymbolicLink()) items.push([relative, 'link', fs.readlinkSync(full)]);
      else if (item.isDirectory()) { items.push([relative, 'directory']); visit(full); }
      else items.push([relative, sha(fs.readFileSync(full))]);
    }
  }
  visit(directory);
  return JSON.stringify(items.sort((a, b) => a[0].localeCompare(b[0])));
}
function invoke(directory, args) {
  const before = state(appData);
  const result = cp.spawnSync(process.execPath, [path.join(directory, 'scripts/capture-personal-controls.cjs'), ...args], {
    cwd: directory, env: { ...process.env, APPDATA: appData }, encoding: 'utf8', windowsHide: true, timeout: 15000
  });
  if (result.error) throw Error('Capture subprocess could not complete.');
  fakeSourcesReadOnly &&= state(appData) === before;
  return result;
}

try {
  const fixture = project('capture');
  const inputs = path.join(fixture, '.local/nagt-inputs');
  const controlsFile = path.join(inputs, 'personal-controls.json');
  let result = invoke(fixture, ['--quickcss']);
  requirePass(result.status === 0, 'Initial authoritative QuickCSS capture failed.');
  const initialBytes = fs.readFileSync(controlsFile), initial = JSON.parse(initialBytes);
  check('QuickCSS capture succeeds without an installed theme', initial.provenance.sourceKind === 'quickcss'
    && initial.provenance.themeSha256 === null && initial.provenance.themeSnapshot === null
    && Object.keys(initial.controls).length === 122 && initial.provenance.quickCssSha256 === sha(activeBytes)
    && fs.readFileSync(path.join(inputs, initial.provenance.quickCssSnapshot)).equals(activeBytes));

  let previousState = state(inputs);
  result = invoke(fixture, ['--quickcss', '--check']);
  check('Authoritative QuickCSS freshness check is read-only', result.status === 0 && state(inputs) === previousState);

  const imageDeclaration = /(^[ \t]*--theme-background-image[ \t]*:[ \t]*)([^\r\n]*?);([ \t]*(?:\/\*[^\r\n]*\*\/[ \t]*)?$)/gm;
  const imageMatches = [...activeBytes.toString('utf8').matchAll(imageDeclaration)];
  requirePass(imageMatches.length === 1, 'Expected one reviewed single-line wallpaper control.');
  const dataUri = 'url("data:image/png;base64,iVBORw0KGgo=")';
  const uriText = activeBytes.toString('utf8').replace(imageDeclaration,
    (_, start) => start + dataUri + '; /* isolated data-URI capture fixture */');
  fs.writeFileSync(fakeQuickCss, uriText);
  result = invoke(fixture, ['--quickcss']);
  requirePass(result.status === 0, 'Single-line data-URI capture failed.');
  const uriSnapshot = JSON.parse(fs.readFileSync(controlsFile));
  check('Single-line quoted data URI and trailing comment preserve the complete value',
    uriSnapshot.controls['--theme-background-image'] === dataUri);
  const otherControls = Object.keys(initial.controls).filter(name => name !== '--theme-background-image');
  check('Data-URI capture preserves all121 other values exactly', otherControls.length === 121
    && otherControls.every(name => uriSnapshot.controls[name] === initial.controls[name]));

  const multilineText = activeBytes.toString('utf8').replace(imageDeclaration,
    (_, start) => start + 'url(\n  "data:image/png;base64,iVBORw0KGgo="\n);');
  fs.writeFileSync(fakeQuickCss, multilineText);
  previousState = state(inputs);
  result = invoke(fixture, ['--quickcss']);
  check('Unsupported multiline control is rejected before snapshot writes', result.status !== 0
    && /Expected the reviewed 122-control configuration/.test(result.stderr) && state(inputs) === previousState);
  fs.writeFileSync(fakeQuickCss, activeBytes);
  result = invoke(fixture, ['--quickcss']);
  requirePass(result.status === 0, 'Restoring the isolated original capture input failed.');
  previousState = state(inputs);

  const activeText = activeBytes.toString('utf8');
  const declaration = /(^[ \t]*--maru-media-bar-glow-duration[ \t]*:[ \t]*)([^;\r\n]+)(;)/gm;
  const matches = [...activeText.matchAll(declaration)];
  requirePass(matches.length === 1, 'Expected one reviewed duration control in the source panel.');
  const changedDuration = matches[0][2].trim() === '17s' ? '19s' : '17s';
  const changedBytes = Buffer.from(activeText.replace(declaration, (_, start, value, end) => start + changedDuration + end));
  fs.writeFileSync(fakeQuickCss, changedBytes);
  result = invoke(fixture, ['--quickcss', '--check']);
  check('Changed QuickCSS rejects freshness check without rewriting preserved inputs', result.status !== 0
    && /changed since the preserved development input/.test(result.stderr) && state(inputs) === previousState);

  result = invoke(fixture, ['--quickcss']);
  requirePass(result.status === 0, 'Changed authoritative QuickCSS capture failed.');
  const changed = JSON.parse(fs.readFileSync(controlsFile));
  const prior = path.join(inputs, 'personal-controls.previous-' + sha(initialBytes) + '.json');
  check('Recapture preserves previous JSON and both immutable full-source snapshots', changed.controls['--maru-media-bar-glow-duration'] === changedDuration
    && changed.provenance.quickCssSha256 === sha(changedBytes)
    && fs.readFileSync(prior).equals(initialBytes)
    && fs.readFileSync(path.join(inputs, initial.provenance.quickCssSnapshot)).equals(activeBytes)
    && fs.readFileSync(path.join(inputs, changed.provenance.quickCssSnapshot)).equals(changedBytes));
  result = invoke(fixture, ['--quickcss', '--check']);
  check('Recaptured QuickCSS passes subsequent read-only freshness check', result.status === 0);

  const fakeTheme = path.join(appData, 'Vencord/themes/NAGT-Hybrid.theme.css');
  fs.mkdirSync(path.dirname(fakeTheme), { recursive: true });
  fs.writeFileSync(fakeTheme, activeBytes);
  previousState = state(inputs);
  result = invoke(fixture, []);
  check('Legacy matching-file mode refuses intentional standalone/QuickCSS drift', result.status !== 0
    && /differ beyond newline\/BOM normalization/.test(result.stderr) && state(inputs) === previousState);

  result = invoke(fixture, ['--quickcss', '../outside.json']);
  check('CLI refuses output/path override arguments', result.status !== 0
    && /Usage:/.test(result.stderr) && !fs.existsSync(path.join(runtime, 'outside.json')) && state(inputs) === previousState);

  const linked = project('dangling-link');
  const linkedOutput = path.join(linked, '.local/nagt-inputs/personal-controls.json');
  const escapeTarget = path.join(runtime, 'escaped-controls.json');
  fs.mkdirSync(path.dirname(linkedOutput), { recursive: true });
  let nativeFileLink = false;
  try { fs.symlinkSync(escapeTarget, linkedOutput, 'file'); nativeFileLink = true; }
  catch (error) {
    if (!['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) throw error;
    limitations.push('Native file-symlink creation is unavailable for this Windows token; dangling-file metadata is simulated, with a real junction CLI check below.');
  }
  if (nativeFileLink) {
    result = invoke(linked, ['--quickcss']);
    check('Dangling output symlink is rejected before any escaped write', result.status !== 0
      && /Junction\/symlink private destination rejected/.test(result.stderr)
      && !fs.existsSync(escapeTarget) && fs.lstatSync(linkedOutput).isSymbolicLink());
  } else {
    // Exercise the actual complete capture script with only dangling-link
    // metadata substituted: existsSync=false but lstatSync sees a symlink.
    let writeAttempts = 0, guardError = '';
    const same = value => path.resolve(value) === path.resolve(linkedOutput);
    const simulatedFs = new Proxy(fs, { get(target, key) {
      if (key === 'existsSync') return value => same(value) ? false : fs.existsSync(value);
      if (key === 'lstatSync') return value => same(value) ? { isSymbolicLink: () => true } : fs.lstatSync(value);
      if (key === 'writeFileSync') return (...args) => { writeAttempts++; return fs.writeFileSync(...args); };
      return Reflect.get(target, key);
    } });
    try {
      vm.runInNewContext(sourceScript.toString('utf8'), {
        require: name => name === 'node:fs' ? simulatedFs : require(name),
        __dirname: path.join(linked, 'scripts'), Buffer,
        process: { argv: [process.execPath, 'capture-personal-controls.cjs', '--quickcss'], env: { ...process.env, APPDATA: appData }, exit: () => { throw Error('Unexpected capture exit.'); } },
        console: { log() {} }
      }, { timeout: 15000 });
    } catch (error) { guardError = error.message; }
    check('Simulated dangling-file metadata is rejected before writes', /Junction\/symlink private destination rejected/.test(guardError)
      && writeAttempts === 0 && !fs.existsSync(escapeTarget) && !fs.existsSync(linkedOutput));
  }

  const junction = project('junction-ancestor');
  const junctionInputs = path.join(junction, '.local/nagt-inputs');
  const junctionTarget = path.join(runtime, 'junction-target');
  fs.mkdirSync(path.dirname(junctionInputs), { recursive: true });
  fs.mkdirSync(junctionTarget);
  fs.symlinkSync(junctionTarget, junctionInputs, 'junction');
  result = invoke(junction, ['--quickcss']);
  check('Real junction output ancestor is rejected without writing its target', result.status !== 0
    && /Junction\/symlink private destination rejected/.test(result.stderr) && fs.readdirSync(junctionTarget).length === 0);

  const directory = project('directory-output');
  const directoryOutput = path.join(directory, '.local/nagt-inputs/personal-controls.json');
  fs.mkdirSync(directoryOutput, { recursive: true });
  result = invoke(directory, ['--quickcss']);
  check('Non-file snapshot destination is rejected', result.status !== 0
    && /must be a regular file/.test(result.stderr) && fs.statSync(directoryOutput).isDirectory());

  const hardlinked = project('hardlink-output');
  const hardlinkOutput = path.join(hardlinked, '.local/nagt-inputs/personal-controls.json');
  const hardlinkTarget = path.join(runtime, 'hardlink-sentinel.txt');
  const sentinel = Buffer.from('private isolated capture guard sentinel\n');
  fs.mkdirSync(path.dirname(hardlinkOutput), { recursive: true });
  fs.writeFileSync(hardlinkTarget, sentinel);
  fs.linkSync(hardlinkTarget, hardlinkOutput);
  result = invoke(hardlinked, ['--quickcss']);
  check('Hard-linked snapshot destination is rejected without modifying its target', result.status !== 0
    && /Hard-linked private destination rejected/.test(result.stderr) && fs.readFileSync(hardlinkTarget).equals(sentinel));
  check('Every capture subprocess leaves fake APPDATA sources unchanged', fakeSourcesReadOnly);
} catch (error) {
  checks.push({ name: 'Focused CLI test completed without an unexpected exception', pass: false, error: error.message });
} finally {
  check('Actual active QuickCSS content remains unchanged', fs.readFileSync(actualQuickCss).equals(activeBytes));
  const receipt = { scope: 'Focused isolated capture CLI checks; no Vencord activation/runtime or broader suite run.',
    pass: checks.every(item => item.pass), captureScriptSha256: sha(sourceScript), activeInputSha256: sha(activeBytes), limitations, checks };
  const receiptFile = path.join(runtime, 'results.json');
  fs.writeFileSync(receiptFile, JSON.stringify(receipt, null, 2) + '\n');
  console.log(JSON.stringify({ pass: receipt.pass, checks: checks.length,
    failed: checks.filter(item => !item.pass).map(item => item.name), limitations, ...(!receipt.pass?{results:receiptFile}:{}) }, null, 2));
  if(receipt.pass) {
    if(!runtime.startsWith(base+path.sep)) throw Error('Invalid test cleanup path');
    fs.rmSync(runtime,{recursive:true,force:true});
    if(fs.readdirSync(base).length===0) fs.rmdirSync(base);
  }
  if (!receipt.pass) process.exitCode = 1;
}
