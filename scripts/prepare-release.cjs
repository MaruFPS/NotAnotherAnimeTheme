// Produce/check the reviewed public candidate inventory. No Git mutation,
// publication, active-app access, network requests or private-value ingestion.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { ROOT, build, assertSafeOutput } = require('./build.cjs');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const canonical = bytes => Buffer.from(bytes.toString('utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'));
const manifestPath = 'release/manifest.json';

function prepare({ check = false } = {}) {
  const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'release/plan.json'), 'utf8'));
  if (plan.format !== 1 || !Array.isArray(plan.allowlist) || new Set(plan.allowlist).size !== plan.allowlist.length) throw new Error('Invalid release allowlist.');
  const built = build({ check: true });
  const files = {};
  for (const relative of plan.allowlist) {
    if (relative.includes('\\') || relative.startsWith('/') || relative.split('/').some(part => part === '..') || /^(?:\.local|compat-nov2026)\//.test(relative) || relative === 'READMEINFO.md' || relative.includes('*')) {
      throw new Error('Private/ambiguous path in public allowlist: ' + relative);
    }
    if (relative === manifestPath) continue;
    const full = assertSafeOutput(relative);
    const bytes = canonical(fs.readFileSync(full));
    if (/C:[\\/]+Users[\\/]/i.test(bytes.toString('utf8'))) throw new Error('Machine-specific user path in candidate: ' + relative);
    files[relative] = { canonicalBytes: bytes.length, sha256: sha(bytes) };
  }
  const manifest = {
    format: 1, status: 'prepared-only-awaiting-explicit-final-approval',
    revision: built.revision, versions: built.versions, backendCacheKey: built.backendCacheKey,
    hashMode: 'UTF-8 text with BOM removed and CRLF/CR normalized to LF',
    allowlist: plan.allowlist, files,
    selfHash: 'Intentionally omitted; the manifest is listed but cannot hash itself.',
    privateConfiguration: 'No private artifacts are included. Personal production candidates stay under ignored .local/nagt-release/.',
    deployment: 'No staging, commit, branch movement, push, merge, publication or activation is performed.'
  };
  const expected = Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
  const destination = assertSafeOutput(manifestPath);
  if (check) {
    if (!fs.existsSync(destination) || !canonical(fs.readFileSync(destination)).equals(expected)) throw new Error('Public release manifest differs from reviewed files. Run preparation again after reviewing the changes.');
  } else {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(assertSafeOutput(manifestPath), expected);
  }
  return { pass: true, mode: check ? 'check' : 'prepare', revision: built.revision, files: Object.keys(files).length, manifest: manifestPath, deploymentPerformed: false };
}
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.length > 1 || args.some(arg => arg !== '--check')) throw new Error('Usage: node scripts/prepare-release.cjs [--check].');
    console.log(JSON.stringify(prepare({ check: args.includes('--check') }), null, 2));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { prepare };
