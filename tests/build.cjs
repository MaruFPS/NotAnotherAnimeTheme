// Reusable build, dependency and output-safety checks. Temporary copies never
// replace active themes; successful test outputs are removed.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { ROOT, PERSONAL_PATH, PRODUCTION_ENTRY, PRODUCTION_BACKEND, assertSafeOutput, build } = require('../scripts/build.cjs');
if (process.argv.length !== 2) throw new Error('This test accepts no arguments.');
const relative = '.local/test-output/build-' + crypto.randomBytes(8).toString('hex');
const sandbox = path.join(ROOT, relative);
assertSafeOutput(relative + '/sentinel');
fs.mkdirSync(sandbox, { recursive: true });
const results = [];
function test(name, action) { action(); results.push({ name, pass: true }); }

try {
test('outside repository path is rejected', () => {
  assert.throws(() => assertSafeOutput('../nagt-build-output.css'), /outside/);
});
test('hard-linked file is rejected without changing its sentinel', () => {
  const sentinel = path.join(sandbox, 'hardlink-source.css');
  const alias = path.join(sandbox, 'hardlink-output.css');
  fs.writeFileSync(sentinel, '/* original sentinel */\n', { flag: 'wx' });
  fs.linkSync(sentinel, alias);
  assert.throws(() => assertSafeOutput(relative + '/hardlink-output.css'), /hard-linked/);
  assert.equal(fs.readFileSync(sentinel, 'utf8'), '/* original sentinel */\n');
});
test('junction parent is rejected without touching its target', () => {
  const target = path.join(sandbox, 'junction-target');
  fs.mkdirSync(target);
  fs.writeFileSync(path.join(target, 'sentinel'), 'original\n', { flag: 'wx' });
  fs.symlinkSync(target, path.join(sandbox, 'junction-output'), 'junction');
  assert.throws(() => assertSafeOutput(relative + '/junction-output/result.css'), /symlink\/junction/);
  assert.equal(fs.readFileSync(path.join(target, 'sentinel'), 'utf8'), 'original\n');
  assert.equal(fs.existsSync(path.join(target, 'result.css')), false);
});
test('dangling junction is rejected by lstat', () => {
  fs.symlinkSync(path.join(sandbox, 'missing-target'), path.join(sandbox, 'dangling-output'), 'junction');
  assert.throws(() => assertSafeOutput(relative + '/dangling-output/result.css'), /symlink\/junction/);
});
test('existing directory cannot be overwritten as an output file', () => {
  assert.throws(() => assertSafeOutput(relative + '/junction-target'), /regular file/);
});
test('arbitrary output argument is rejected before building', () => {
  const child = spawnSync(process.execPath, [path.join(ROOT, 'scripts/build.cjs'), '--output', 'anything.css'], {
    encoding: 'utf8', windowsHide: true
  });
  assert.equal(child.status, 1);
  assert.match(child.stderr, /No output or path arguments/);
});
test('wrong minifier bytes are rejected in an isolated copy', () => {
  const clone = path.join(sandbox, 'wrong-tool');
  fs.mkdirSync(path.join(clone, 'scripts'), { recursive: true });
  for (const name of ['build.cjs', 'build-tools.json']) {
    fs.copyFileSync(path.join(ROOT, 'scripts', name), path.join(clone, 'scripts', name));
  }
  fs.writeFileSync(path.join(clone, 'minify.exe'), 'not an executable\n', { flag: 'wx' });
  const child = spawnSync(process.execPath, [path.join(clone, 'scripts/build.cjs')], {
    encoding: 'utf8', windowsHide: true
  });
  assert.equal(child.status, 1);
  assert.match(child.stderr, /checksum mismatch/);
  assert.equal(fs.existsSync(path.join(clone, 'build')), false);
});
test('LF and CRLF checkout copies generate identical public artifacts', () => {
  const clone = path.join(sandbox, 'newline-reproduction');
  const sources = ['scripts/build.cjs', 'scripts/build-tools.json', 'build.ps1',
    'css/v3/naat.v3.css', 'css/v3/naat-min.v3.css', 'css/v3/hybrid.css', 'NotAnotherGlassTheme.theme.css', 'NotAnotherAnimeTheme.theme.css'];
  for (const name of [...sources, 'minify.exe']) {
    const target = path.join(clone, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(ROOT, name), target);
  }
  function run() {
    const child = spawnSync(process.execPath, [path.join(clone, 'scripts/build.cjs')], {
      encoding: 'utf8', windowsHide: true
    });
    assert.equal(child.status, 0, child.stderr);
  }
  for (const name of sources) {
    const target = path.join(clone, name);
    fs.writeFileSync(target, fs.readFileSync(target, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
  }
  run();
  const artifactNames = ['build/v3/naat.v3.css', 'build/v3/naat-min.v3.css', 'NAGT-Compact.css', 'NotAnotherGlassTheme.theme.css', 'NotAnotherAnimeTheme.theme.css'];
  const original = artifactNames.map(name => fs.readFileSync(path.join(clone, name)));
  for (const name of sources) {
    const target = path.join(clone, name);
    fs.writeFileSync(target, fs.readFileSync(target, 'utf8').replace(/\n/g, '\r\n'));
  }
  run();
  artifactNames.forEach((name, index) => {
    assert.ok(original[index].equals(fs.readFileSync(path.join(clone, name))), 'Newline-dependent output: ' + name);
  });
});

test('Five public outputs reproduce from authoritative CSS', () => {
  assert.equal(build({check:true}).outputs.length, 5);
});
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const imports = css => [...css.matchAll(/@import\s+url\(["']?([^"')]+)["']?\)\s*;/g)].map(m => m[1]);
function controls(css) {
  const panel = css.match(/:root\s*\{([\s\S]*?)\n\}/)[1];
  const pairs = [...panel.matchAll(/^[ \t]*(--[\w-]+)[ \t]*:[ \t]*([^\r\n]*?);[ \t]*(?:\/\*[^\r\n]*\*\/[ \t]*)?$/gm)].map(m => [m[1],m[2].trim()]);
  assert.equal(new Set(pairs.map(([name]) => name)).size,pairs.length);
  return Object.fromEntries(pairs);
}
test('Production dependency chain and SHA-derived cache key remain correct', () => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,'build/v3/naat.v3.css'))).digest('hex').slice(0,12);
  assert.deepEqual(imports(read('NAGT-Compact.css')),[PRODUCTION_ENTRY]);
  for(const file of ['NotAnotherGlassTheme.theme.css','NotAnotherAnimeTheme.theme.css']) assert.deepEqual(imports(read(file)),[PRODUCTION_BACKEND+'?v='+hash]);
  for(const file of ['css/v3/naat.v3.css','css/v3/naat-min.v3.css']) assert.deepEqual(imports(read(file)),[]);
});
test('All122 controls remain organized and shared defaults are mirrored', () => {
  const hybrid = controls(read('NAGT-Compact.css')), shared = controls(read('NotAnotherGlassTheme.theme.css'));
  assert.equal(Object.keys(hybrid).length,122);
  assert.ok(Object.keys(shared).every(name => Object.hasOwn(hybrid,name)));
});
if(fs.existsSync(path.join(ROOT,PERSONAL_PATH))) test('Private exports preserve all122 personal values without a separate implementation', () => {
  assert.equal(build({personal:true,check:true}).outputs.length,7);
  const saved = JSON.parse(read(PERSONAL_PATH)).controls;
  const quick = read('.local/nagt-release/Hybrid.quickcss.css');
  assert.deepEqual(controls(quick),saved);
  assert.equal(quick,read('.local/nagt-release/NAGT-Hybrid.Personal.theme.css'));
  assert.deepEqual(imports(quick),[PRODUCTION_ENTRY]);
});
console.log(JSON.stringify({pass:true,checks:results.length,results},null,2));
} finally {
  // The exact randomly-created sandbox was checked before creation. Node removes
  // junction entries themselves, not their targets; no user path is traversed.
  if (!sandbox.startsWith(path.join(ROOT,'.local/test-output')+path.sep)) throw Error('Invalid test cleanup path');
  fs.rmSync(sandbox,{recursive:true,force:true});
  const parent = path.dirname(sandbox);
  if(fs.existsSync(parent) && fs.readdirSync(parent).length===0) fs.rmdirSync(parent);
}
