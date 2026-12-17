// Fixed-output public build, with optional private loopback development graph.
// Never reads active Vencord files, downloads tools, or publishes anything.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const ROOT = fs.realpathSync(path.join(__dirname, '..'));
const TOOLS_PATH = 'scripts/build-tools.json';
const PERSONAL_PATH = '.local/nagt-inputs/personal-controls.json';
const DEV_ROOT = '.local/nagt-dev';
const RELEASE_ROOT = '.local/nagt-release';
const PRODUCTION_ENTRY = 'https://raw.githubusercontent.com/MaruFPS/NotAnotherAnimeTheme/maru-glass/NotAnotherGlassTheme.theme.css';
const PRODUCTION_BACKEND = 'https://raw.githubusercontent.com/MaruFPS/NotAnotherAnimeTheme/maru-glass/build/v3/naat.v3.css';
const BACKEND_PATTERN = /@import\s+url\(\s*["']?https:\/\/raw\.githubusercontent\.com\/MaruFPS\/NotAnotherAnimeTheme\/maru-glass\/build\/v3\/naat\.v3\.css(?:\?[^\s)'";]*)?["']?\s*\)\s*;/g;
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const read = relative => fs.readFileSync(path.join(ROOT, relative));
const normalized = value => value.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const readCanonical = relative => Buffer.from(normalized(read(relative).toString('utf8')));

function assertSafeOutput(relative) {
  const full = path.resolve(ROOT, relative);
  if (!full.startsWith(ROOT + path.sep)) throw new Error('Output is outside the repository: ' + relative);
  let current = ROOT;
  for (const part of path.relative(ROOT, full).split(path.sep)) {
    current = path.join(current, part);
    // lstat sees dangling links too; existsSync would silently miss them.
    try {
      if (fs.lstatSync(current).isSymbolicLink()) throw new Error('Refusing symlink/junction output: ' + relative);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  if (fs.existsSync(full)) {
    const stat = fs.statSync(full);
    if (!stat.isFile()) throw new Error('Output path is not a regular file: ' + relative);
    if (stat.nlink !== 1) throw new Error('Refusing hard-linked output: ' + relative);
  }
  return full;
}

function getMinifier(tools) {
  const tool = tools.minifier;
  const full = path.join(ROOT, tool.file);
  const missing = `The pinned ${tool.version} (${tool.platform}) executable must be at ${tool.file}.\n` +
    `Required SHA-256: ${tool.sha256}\nRelease reference: ${tool.release}\nNo tool was downloaded or installed.`;
  if (!fs.existsSync(full)) throw new Error(missing);
  if (sha(fs.readFileSync(full)) !== tool.sha256) throw new Error('Minifier checksum mismatch.\n' + missing);
  const result = spawnSync(full, ['--version'], { encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0 || result.stdout.trim() !== tool.version) {
    throw new Error('Minifier version verification failed.\n' + missing);
  }
  return full;
}

function minify(binary, relative) {
  // Feed canonical UTF-8/LF bytes through stdin. Even retained CSS comments
  // must not make artifacts depend on Git's autocrlf checkout configuration.
  const result = spawnSync(binary, ['--type', 'css'], {
    input: readCanonical(relative), encoding: null, windowsHide: true, maxBuffer: 16 * 1024 * 1024
  });
  if (result.error || result.status !== 0) {
    throw new Error(`Minification failed for ${relative}: ${result.error?.message || result.stderr.toString('utf8')}`);
  }
  if (!result.stdout.length) throw new Error('Minifier returned empty CSS: ' + relative);
  return result.stdout;
}

function replaceImport(source, url) {
  const matches = source.match(BACKEND_PATTERN) || [];
  if (matches.length !== 1) throw new Error('Expected exactly one established NAGT backend import.');
  return source.replace(BACKEND_PATTERN, `@import url("${url}");`);
}

function developmentMetadata(css, name) {
  return css
    .replace(/(^[ \t]*\*[ \t]*@name[ \t]+)[^\n]*/m, (_, prefix) => prefix + name)
    .replace(/^[ \t]*\*[ \t]*@updateUrl[^\n]*\n/gmi, '')
    .replace(/(^[ \t]*\*[ \t]*@description[ \t]+)[^\n]*/m,
      (_, prefix) => prefix + 'Unpublished local development build. Load only this variant; see READMEINFO.md.');
}

function applyPersonalControls(source, snapshot) {
  if (snapshot.format !== 1 || !snapshot.controls || typeof snapshot.controls !== 'object') {
    throw new Error('Invalid private control snapshot schema.');
  }
  const seen = new Set();
  // Change complete control declarations only, never selectors or shared CSS.
  const css = source.replace(/(^[ \t]*)(--[\w-]+)([ \t]*:[ \t]*)([^\n]*?);([ \t]*(?:\/\*[^\n]*\*\/[ \t]*)?$)/gm,
    (whole, indent, name, separator, value, tail) => {
      if (!Object.hasOwn(snapshot.controls, name)) return whole;
      if (seen.has(name)) throw new Error('Repeated Hybrid control: ' + name);
      const replacement = snapshot.controls[name];
      if (typeof replacement !== 'string' || /[\r\n{}]|;\s*(?:--|[a-z-]+\s*:)/i.test(replacement)) {
        throw new Error('Invalid private control value: ' + name);
      }
      seen.add(name);
      return indent + name + separator + replacement + ';' + tail;
    });
  const missing = Object.keys(snapshot.controls).filter(name => !seen.has(name));
  if (missing.length) throw new Error('Private controls missing from authoritative panel: ' + missing.join(', '));
  return css;
}

function outputManifest(inputs, outputs, extra) {
  return Buffer.from(JSON.stringify({
    format: 1,
    ...extra,
    sources: Object.fromEntries(Object.entries(inputs).map(([name, value]) => [name, sha(value)])),
    outputs: Object.fromEntries(Object.entries(outputs).map(([name, value]) =>
      [name, { bytes: Buffer.byteLength(value), sha256: sha(value) }]))
  }, null, 2) + '\n');
}

function planBuild({ dev = false, release = false } = {}) {
  const toolsBytes = readCanonical(TOOLS_PATH);
  const tools = JSON.parse(toolsBytes);
  const binary = getMinifier(tools);
  const inputs = {
    [TOOLS_PATH]: toolsBytes,
    'scripts/build.cjs': readCanonical('scripts/build.cjs'),
    'build.ps1': readCanonical('build.ps1'),
    'css/v3/naat.v3.css': readCanonical('css/v3/naat.v3.css'),
    'css/v3/naat-min.v3.css': readCanonical('css/v3/naat-min.v3.css'),
    'source/hybrid.css': readCanonical('source/hybrid.css'),
    'NotAnotherGlassTheme.theme.css': readCanonical('NotAnotherGlassTheme.theme.css'),
    'NotAnotherAnimeTheme.theme.css': readCanonical('NotAnotherAnimeTheme.theme.css')
  };
  const hybrid = normalized(inputs['source/hybrid.css'].toString('utf8'));
  if ((hybrid.match(/__NAGT_ENTRY_URL__/g) || []).length !== 1) {
    throw new Error('Authoritative Hybrid source must contain exactly one NAGT entry placeholder.');
  }
  for (const source of ['css/v3/naat.v3.css', 'css/v3/naat-min.v3.css']) {
    if (/@import\b/i.test(inputs[source].toString('utf8'))) throw new Error('Shared backend must not import other stylesheets: ' + source);
  }
  const full = minify(binary, 'css/v3/naat.v3.css');
  const minimal = minify(binary, 'css/v3/naat-min.v3.css');
  const backendCacheKey = sha(full).slice(0, 12);
  const productionBackendUrl = PRODUCTION_BACKEND + '?v=' + backendCacheKey;
  // These entries remain editable. Only their established backend import is
  // build-managed. Canonicalize it before hashing to avoid first-build churn.
  for (const entry of ['NotAnotherGlassTheme.theme.css', 'NotAnotherAnimeTheme.theme.css']) {
    inputs[entry] = Buffer.from(replaceImport(inputs[entry].toString('utf8'), productionBackendUrl));
  }
  const metadataVersion = css => css.match(/^[ \t]*\*[ \t]*@version[ \t]+([^\s]+)/m)?.[1];
  const versions = {
    NAGT: metadataVersion(inputs['NotAnotherGlassTheme.theme.css'].toString('utf8')),
    legacy: metadataVersion(inputs['NotAnotherAnimeTheme.theme.css'].toString('utf8')),
    Hybrid: metadataVersion(hybrid)
  };
  if (versions.NAGT !== '3.3.0' || versions.legacy !== versions.NAGT || versions.Hybrid !== '9.1.0') {
    throw new Error('Expected reviewed release metadata: NAGT/legacy 3.3.0, Hybrid 9.1.0.');
  }
  const outputs = {
    'build/v3/naat.v3.css': full,
    'build/v3/naat-min.v3.css': minimal,
    'NotAnotherGlassTheme.theme.css': inputs['NotAnotherGlassTheme.theme.css'],
    'NotAnotherAnimeTheme.theme.css': inputs['NotAnotherAnimeTheme.theme.css'],
    'NAGT-Compact.css': Buffer.from(hybrid.replace('__NAGT_ENTRY_URL__', PRODUCTION_ENTRY))
  };
  const revision = sha(Buffer.concat(Object.values(inputs))).slice(0, 16);
  outputs['build/v3/manifest.json'] = outputManifest(inputs, outputs, {
    channel: 'production-candidate', revision, versions, backendCacheKey,
    minifier: { version: tools.minifier.version, sha256: tools.minifier.sha256 },
    dependency: 'Hybrid -> official NAGT entry -> shared backend; established production paths unchanged',
    productionUrls: { hybridImport: PRODUCTION_ENTRY, backendImport: productionBackendUrl }
  });
  let privateBytes, privateControls;
  if (dev || release) {
    privateBytes = readCanonical(PERSONAL_PATH);
    privateControls = JSON.parse(privateBytes);
  }
  if (dev) {
    const origin = `http://${tools.development.host}:${tools.development.port}`;
    let entry = normalized(inputs['NotAnotherGlassTheme.theme.css'].toString('utf8'));
    entry = developmentMetadata(replaceImport(entry, origin + '/backend/naat.v3.css'), 'NAGT Development (local)');
    let personalHybrid = applyPersonalControls(hybrid, privateControls).replace('__NAGT_ENTRY_URL__', origin + '/NAGT.Dev.theme.css');
    personalHybrid = developmentMetadata(personalHybrid, 'NAGT Hybrid Development (local)');
    const devOutputs = {
      [`${DEV_ROOT}/backend/naat.v3.css`]: Buffer.concat([
        Buffer.from(`/* Unpublished NAGT development backend ${revision}. */\n`), full,
        Buffer.from(`\n:root{--nagt-internal-build-channel:development;--nagt-internal-build-revision:"${revision}"}\n`)
      ]),
      [`${DEV_ROOT}/NAGT.Dev.theme.css`]: Buffer.from(entry),
      [`${DEV_ROOT}/NAGT-Hybrid.Dev.theme.css`]: Buffer.from(personalHybrid),
      [`${DEV_ROOT}/Hybrid.quickcss.css`]: Buffer.from(personalHybrid)
    };
    for (const [name, content] of Object.entries(devOutputs)) {
      if (/@import[^;]*(?:raw\.githubusercontent\.com|cdn\.discordthemes\.net)/i.test(content.toString('utf8'))) {
        throw new Error('Production stylesheet dependency leaked into development: ' + name);
      }
    }
    devOutputs[`${DEV_ROOT}/manifest.json`] = outputManifest({ ...inputs, 'scripts/dev-server.cjs': readCanonical('scripts/dev-server.cjs'), [PERSONAL_PATH]: privateBytes }, devOutputs, {
      channel: 'local-development', revision, versions, origin,
      dependency: `Local Hybrid/QuickCSS -> ${origin}/NAGT.Dev.theme.css -> ${origin}/backend/naat.v3.css`,
      serving: 'Only the public NAGT entry and backend are served. Personal Hybrid/QuickCSS artifacts remain local files.',
      quickCss: 'Hybrid.quickcss.css is byte-identical to NAGT-Hybrid.Dev.theme.css',
      runtimeVerification: 'Actual Vencord QuickCSS loading and precedence remain unverified until approved activation.'
    });
    Object.assign(outputs, devOutputs);
  }
  if (release) {
    const personalProduction = Buffer.from(applyPersonalControls(hybrid, privateControls).replace('__NAGT_ENTRY_URL__', PRODUCTION_ENTRY));
    const releaseOutputs = {
      [`${RELEASE_ROOT}/NAGT-Hybrid.Personal.theme.css`]: personalProduction,
      [`${RELEASE_ROOT}/Hybrid.quickcss.css`]: personalProduction
    };
    releaseOutputs[`${RELEASE_ROOT}/manifest.json`] = outputManifest({ ...inputs, [PERSONAL_PATH]: privateBytes }, releaseOutputs, {
      channel: 'private-production-candidate', revision, versions, backendCacheKey,
      dependency: `Personal Hybrid/QuickCSS -> ${PRODUCTION_ENTRY} -> ${productionBackendUrl}`,
      quickCss: 'Hybrid.quickcss.css is byte-identical to NAGT-Hybrid.Personal.theme.css',
      status: 'Prepared only. Do not activate until the matching public NAGT/backend is deployed after explicit final approval.',
      runtimeVerification: 'No production activation or runtime validation is performed by this build.'
    });
    Object.assign(outputs, releaseOutputs);
  }
  return { outputs, revision, dev, release, versions, backendCacheKey };
}

function build({ dev = false, release = false, check = false } = {}) {
  const plan = planBuild({ dev, release });
  for (const name of Object.keys(plan.outputs)) assertSafeOutput(name);
  const differences = [];
  for (const [name, bytes] of Object.entries(plan.outputs)) {
    const destination = assertSafeOutput(name);
    if (check) {
      if (!fs.existsSync(destination) || !fs.readFileSync(destination).equals(bytes)) differences.push(name);
    } else {
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(assertSafeOutput(name), bytes);
    }
  }
  if (differences.length) throw new Error('Generated output mismatch: ' + differences.join(', '));
  return { pass: true, mode: check ? 'check' : 'build', revision: plan.revision, versions: plan.versions, backendCacheKey: plan.backendCacheKey, outputs: Object.keys(plan.outputs) };
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.some(arg => !['--dev', '--release', '--check'].includes(arg)) || new Set(args).size !== args.length) {
      throw new Error('Usage: node scripts/build.cjs [--dev] [--release] [--check]. No output or path arguments are accepted.');
    }
    console.log(JSON.stringify(build({ dev: args.includes('--dev'), release: args.includes('--release'), check: args.includes('--check') }), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { ROOT, DEV_ROOT, RELEASE_ROOT, PERSONAL_PATH, PRODUCTION_ENTRY, PRODUCTION_BACKEND, assertSafeOutput, applyPersonalControls, planBuild, build };
