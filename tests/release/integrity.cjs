// Release-candidate integrity; never activates a theme or mutates Git/app state.
// Optional personal checks read ignored snapshots and report no private values.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { ROOT, PRODUCTION_ENTRY, PRODUCTION_BACKEND, build, applyPersonalControls, assertSafeOutput } = require('../../scripts/build.cjs');
const { prepare } = require('../../scripts/prepare-release.cjs');
const args = process.argv.slice(2);
if (args.length > 1 || args.some(arg => arg !== '--personal')) throw new Error('Usage: node tests/release/integrity.cjs [--personal].');
const personalChecks = args.includes('--personal');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const bytes = file => fs.readFileSync(path.join(ROOT, file));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const canonical = value => value.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const imports = css => [...css.matchAll(/@import\s+url\(["']?([^"')]+)["']?\)\s*;/g)].map(match => match[1]);
const version = css => css.match(/^[ \t]*\*[ \t]*@version[ \t]+([^\s]+)/m)?.[1];
const checks = [];
function check(name, pass) { checks.push({ name, pass: !!pass }); }
function controls(css) {
  const panel = css.match(/:root\s*\{([\s\S]*?)\n\}/);
  if (!panel) throw new Error('Missing customization panel.');
  const entries = [...panel[1].matchAll(/^\s*(--[\w-]+)\s*:\s*([^;]+);/gm)].map(match => [match[1], match[2].trim()]);
  if (entries.length !== new Set(entries.map(([name]) => name)).size) throw new Error('Duplicate customization definition.');
  return Object.fromEntries(entries);
}
try {
  const built = build({ check: true });
  check('All six public artifacts reproduce from canonical source', built.outputs.length === 6);
  const cache = sha(bytes('build/v3/naat.v3.css')).slice(0, 12);
  const expectedBackend = PRODUCTION_BACKEND + '?v=' + cache;
  const official = read('NotAnotherGlassTheme.theme.css');
  const legacy = read('NotAnotherAnimeTheme.theme.css');
  const hybrid = read('NAGT-Compact.css');
  const template = canonical(read('source/hybrid.css'));
  check('NAGT and legacy metadata are 3.3.0', version(official) === '3.3.0' && version(legacy) === '3.3.0');
  check('Hybrid metadata is 9.1.0', version(hybrid) === '9.1.0' && version(template) === '9.1.0');
  check('Official and legacy names/authors are preserved',
    /@name NotAnotherGlassTheme\s/.test(official) && /@name NotAnotherGlassTheme \(Legacy Filename\)/.test(legacy) &&
    [official, legacy].every(css => /@author puckzxz x maru\s/.test(css)));
  check('Both entry cache keys match the exact generated full backend', [official, legacy].every(css => JSON.stringify(imports(css)) === JSON.stringify([expectedBackend])));
  check('Hybrid retains the exact established official entry URL', JSON.stringify(imports(hybrid)) === JSON.stringify([PRODUCTION_ENTRY]));
  check('No public entry imports a development backend or placeholder', [official, legacy, hybrid].every(css => !/@import[^;]*(?:127\.0\.0\.1|localhost|__NAGT_ENTRY_URL__)/.test(css)));
  check('Full/minimal backends do not add dependency imports', ['build/v3/naat.v3.css', 'build/v3/naat-min.v3.css'].every(file => imports(read(file)).length === 0));
  check('Minimal remains an independent smaller source', read('css/v3/naat-min.v3.css') !== read('css/v3/naat.v3.css') && bytes('build/v3/naat-min.v3.css').length < bytes('build/v3/naat.v3.css').length);
  check('Public Hybrid is generated from the single authoritative source', bytes('NAGT-Compact.css').equals(Buffer.from(template.replace('__NAGT_ENTRY_URL__', PRODUCTION_ENTRY))));
  const officialPanel = controls(official), legacyPanel = controls(legacy), hybridPanel = controls(hybrid);
  const published = JSON.parse(read('tests/release/public-defaults.json')).defaults;
  check('Original105 published NAGT defaults remain unchanged', Object.keys(published['NotAnotherGlassTheme.theme.css']).length === 105 && Object.entries(published['NotAnotherGlassTheme.theme.css']).every(([name, value]) => officialPanel[name] === value));
  check('Original112 published Hybrid defaults remain unchanged', Object.keys(published['NAGT-Compact.css']).length === 112 && Object.entries(published['NAGT-Compact.css']).every(([name, value]) => hybridPanel[name] === value));
  check('115 shared controls remain accessible in both entries', Object.keys(officialPanel).length === 115 && Object.keys(legacyPanel).length === 115 && Object.keys(officialPanel).every(name => Object.hasOwn(legacyPanel, name)));
  check('Hybrid mirrors all shared controls plus seven exclusive controls', Object.keys(hybridPanel).length === 122 && Object.keys(officialPanel).every(name => Object.hasOwn(hybridPanel, name)));
  const publicManifest = JSON.parse(read('build/v3/manifest.json'));
  check('Public build manifest records reviewed versions and cache key', publicManifest.versions.NAGT === '3.3.0' && publicManifest.versions.Hybrid === '9.1.0' && publicManifest.backendCacheKey === cache);
  check('Public build manifest records both entry wrappers', ['NotAnotherGlassTheme.theme.css', 'NotAnotherAnimeTheme.theme.css'].every(file => publicManifest.outputs[file]?.sha256 === sha(bytes(file))));
  const functionality = JSON.parse(read('migration/final-control-audit.json'));
  check('All122 controls have the reviewed functionality classification', functionality.controlsReviewed === 122 && functionality.controls.length === 122 && functionality.counts['Confirmed functional'] === 70 && functionality.counts['Legacy compatibility'] === 51 && functionality.counts.Inactive === 1 && functionality.counts['Externally consumed'] === 0 && functionality.counts.Unverified === 0);
  check('Inactive select control remains documented rather than silently rewired', functionality.controls.some(control => control.name === '--maru-select-background' && control.classification === 'Inactive'));
  const plan = JSON.parse(read('release/plan.json'));
  check('Release allowlist is exact, unique and excludes private/historical inputs', plan.allowlist.length === new Set(plan.allowlist).size && plan.allowlist.every(file =>
    !file.includes('*') && !file.includes('\\') && !file.startsWith('/') && !file.split('/').includes('..') &&
    !/^(?:\.local|compat-nov2026|tests\/phase1)\//.test(file) && file !== 'READMEINFO.md' && file !== 'minify.exe'));
  const inventory = prepare({ check: true });
  check('Public candidate inventory matches its exact reviewed allowlist', inventory.pass && inventory.deploymentPerformed === false);
  check('No absolute per-user machine path appears in public candidate files', plan.allowlist.filter(file => file !== 'release/manifest.json').every(file => !/C:[\\/]+Users[\\/]/i.test(read(file))));
  if (personalChecks) {
    const all = build({ dev: true, release: true, check: true });
    check('All14 public/development/personal outputs reproduce', all.outputs.length === 14);
    const snapshot = JSON.parse(read('.local/nagt-inputs/personal-controls.json'));
    const production = bytes('.local/nagt-release/NAGT-Hybrid.Personal.theme.css');
    const productionQuick = bytes('.local/nagt-release/Hybrid.quickcss.css');
    check('Private final theme and QuickCSS are byte-identical', production.equals(productionQuick));
    const expected = Buffer.from(applyPersonalControls(template, snapshot).replace('__NAGT_ENTRY_URL__', PRODUCTION_ENTRY));
    check('Private final files use the same Hybrid implementation', production.equals(expected));
    const personalPanel = controls(production.toString('utf8'));
    check('All122 final personal control values are preserved exactly', Object.keys(personalPanel).length === 122 && Object.entries(snapshot.controls).every(([name, value]) => personalPanel[name] === value));
    check('Private production QuickCSS imports only authoritative production NAGT', JSON.stringify(imports(production.toString('utf8'))) === JSON.stringify([PRODUCTION_ENTRY]) && !production.includes(Buffer.from('127.0.0.1:8765')));
    check('Private current values are not substituted into public defaults', Object.entries(snapshot.controls).some(([name, value]) => hybridPanel[name] !== value) && bytes('NAGT-Compact.css').equals(Buffer.from(template.replace('__NAGT_ENTRY_URL__', PRODUCTION_ENTRY))));
    const dev = read('.local/nagt-dev/NAGT-Hybrid.Dev.theme.css'), devEntry = read('.local/nagt-dev/NAGT.Dev.theme.css');
    check('Development graph remains isolated from production', JSON.stringify(imports(dev)) === JSON.stringify(['http://127.0.0.1:8765/NAGT.Dev.theme.css']) && JSON.stringify(imports(devEntry)) === JSON.stringify(['http://127.0.0.1:8765/backend/naat.v3.css']));
    check('Development theme and QuickCSS remain byte-identical', bytes('.local/nagt-dev/NAGT-Hybrid.Dev.theme.css').equals(bytes('.local/nagt-dev/Hybrid.quickcss.css')));
    const releaseManifest = JSON.parse(read('.local/nagt-release/manifest.json'));
    check('Private release manifest marks preparation without activation', releaseManifest.channel === 'private-production-candidate' && releaseManifest.revision === built.revision && releaseManifest.backendCacheKey === cache && /Do not activate/.test(releaseManifest.status));
  }
} catch (error) { check('Integrity verification completed without exception: ' + error.message, false); }
const result = {
  scope: 'Fresh static/build release integrity only; no deployment, activation or new runtime/performance pass.',
  personalChecks, pass: checks.length > 0 && checks.every(item => item.pass), checks
};
const destination = assertSafeOutput('.local/release-tests/results.json');
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.writeFileSync(destination, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ pass: result.pass, checks: checks.length, failed: checks.filter(item => !item.pass), results: '.local/release-tests/results.json' }, null, 2));
if (!result.pass) process.exitCode = 1;
