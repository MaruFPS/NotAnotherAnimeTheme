// Read the user's current Hybrid configuration; write private snapshots only.
// Never installs a theme, edits Vencord settings, or changes QuickCSS.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
if (args.some(arg => !['--check', '--quickcss'].includes(arg)) || new Set(args).size !== args.length) {
  throw new Error('Usage: node scripts/capture-personal-controls.cjs [--quickcss] [--check].');
}
const checkOnly = args.includes('--check');
const quickCssAuthoritative = args.includes('--quickcss');
if (!process.env.APPDATA) throw new Error('APPDATA is required to locate Vencord.');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const normalized = value => value.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const themePath = path.join(process.env.APPDATA, 'Vencord', 'themes', 'NAGT-Hybrid.theme.css');
const quickCssPath = path.join(process.env.APPDATA, 'Vencord', 'settings', 'quickCss.css');
const themeBytes = fs.existsSync(themePath) ? fs.readFileSync(themePath) : null;
if (!themeBytes && !quickCssAuthoritative) throw new Error('The legacy matching-file capture requires its installed Hybrid reference; use --quickcss when QuickCSS is authoritative.');
const quickBytes = fs.readFileSync(quickCssPath);
const theme = themeBytes ? normalized(themeBytes.toString('utf8')) : null;
const quickCss = normalized(quickBytes.toString('utf8'));
const quickCssMatchesTheme = theme === quickCss;
if (!quickCssAuthoritative && !quickCssMatchesTheme) {
  throw new Error('Hybrid file and QuickCSS differ beyond newline/BOM normalization. Preserve both and reconcile before capturing; neither was changed.');
}
const authoritative = quickCssAuthoritative ? quickCss : theme;
const panel = authoritative.match(/:root\s*\{([\s\S]*?)\n\}/);
if (!panel) throw new Error('The current Hybrid customization panel was not found.');
const controls = {};
// The reviewed panel uses one complete declaration per line. Anchor its final
// semicolon so quoted data-URI semicolons remain part of the value. Unsupported
// multiline declarations fail the 122-control check before any snapshot writes.
for (const match of panel[1].matchAll(/^[ \t]*(--[\w-]+)[ \t]*:[ \t]*([^\r\n]*?);[ \t]*(?:\/\*[^\r\n]*\*\/[ \t]*)?$/gm)) {
  if (Object.hasOwn(controls, match[1])) throw new Error('Duplicate control: ' + match[1]);
  controls[match[1]] = match[2].trim();
}
if (Object.keys(controls).length !== 122) throw new Error('Expected the reviewed 122-control configuration; investigate changed controls before capture.');
const destination = path.join(root, '.local', 'nagt-inputs');
function safe(file) {
  const absolute = path.resolve(file);
  if (!absolute.startsWith(destination + path.sep)) throw new Error('Capture destination escaped private inputs.');
  let cursor = root;
  for (const part of path.relative(root, absolute).split(path.sep)) {
    cursor = path.join(cursor, part);
    try {
      if (fs.lstatSync(cursor).isSymbolicLink()) throw new Error('Junction/symlink private destination rejected.');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  if (fs.existsSync(absolute)) {
    const stat = fs.statSync(absolute);
    if (!stat.isFile()) throw new Error('Private destination must be a regular file.');
    if (stat.nlink > 1) throw new Error('Hard-linked private destination rejected.');
  }
  return absolute;
}
const output = safe(path.join(destination, 'personal-controls.json'));
const themeSnapshot = themeBytes ? 'source-snapshots/theme-' + sha(themeBytes) + '.css' : null;
const quickCssSnapshot = 'source-snapshots/quickcss-' + sha(quickBytes) + '.css';
const snapshot = {
  format: 1,
  controls,
  provenance: {
    themePath, quickCssPath,
    themeSha256: themeBytes ? sha(themeBytes) : null, quickCssSha256: sha(quickBytes),
    normalizedSha256: sha(authoritative), quickCssMatchesTheme,
    sourceKind: quickCssAuthoritative ? 'quickcss' : 'matching-standalone-and-quickcss',
    themeSnapshot, quickCssSnapshot
  }
};
const text = JSON.stringify(snapshot, null, 2) + '\n';
if (checkOnly) {
  if (!fs.existsSync(output)) throw new Error('No preserved personal controls exist; capture and review before building.');
  const previous = JSON.parse(fs.readFileSync(output, 'utf8'));
  if ((!quickCssAuthoritative && previous.provenance?.themeSha256 !== snapshot.provenance.themeSha256) ||
      previous.provenance?.quickCssSha256 !== snapshot.provenance.quickCssSha256 ||
      (quickCssAuthoritative && previous.provenance?.sourceKind !== 'quickcss')) {
    throw new Error('Active Hybrid or QuickCSS changed since the preserved development input. Preserve and review newer edits before rebuilding or proposing activation.');
  }
  console.log(JSON.stringify({pass: true, controls: 122, activeInputsUnchanged: true, source: quickCssAuthoritative ? 'quickcss' : 'matching-standalone-and-quickcss', mode: 'read-only freshness check'}));
  process.exit(0);
}
fs.mkdirSync(destination, {recursive: true});
for (const [relative, bytes] of [[themeSnapshot, themeBytes], [quickCssSnapshot, quickBytes]]) {
  if (!bytes) continue;
  const target = safe(path.join(destination, relative));
  fs.mkdirSync(path.dirname(target), {recursive: true});
  if (!fs.existsSync(target)) fs.writeFileSync(target, bytes, {flag: 'wx'});
  else if (!fs.readFileSync(target).equals(bytes)) throw new Error('Private immutable source snapshot hash conflict.');
}
let sourceChangedSincePreviousCapture = false;
if (fs.existsSync(output)) {
  const previous = fs.readFileSync(output);
  const previousObject = JSON.parse(previous.toString('utf8'));
  sourceChangedSincePreviousCapture = previousObject.provenance?.themeSha256 !== snapshot.provenance.themeSha256 ||
    previousObject.provenance?.quickCssSha256 !== snapshot.provenance.quickCssSha256;
  if (previous.toString('utf8') === text) {
    console.log(JSON.stringify({pass: true, controls: 122, unchanged: true, snapshot: '.local/nagt-inputs/personal-controls.json'}));
    process.exit(0);
  }
  const previousPath = safe(path.join(destination, 'personal-controls.previous-' + sha(previous) + '.json'));
  if (!fs.existsSync(previousPath)) fs.writeFileSync(previousPath, previous, {flag: 'wx'});
  else if (!fs.readFileSync(previousPath).equals(previous)) throw new Error('Previous snapshot hash conflict.');
}
fs.writeFileSync(output, text);
console.log(JSON.stringify({pass: true, controls: 122, snapshot: '.local/nagt-inputs/personal-controls.json', source: snapshot.provenance.sourceKind, quickCssMatchesTheme,
  sourceChangedSincePreviousCapture, implementationReviewRequired: sourceChangedSincePreviousCapture}));
