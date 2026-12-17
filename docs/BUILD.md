# Building and checking NAGT

Editable shared CSS is in `css/v3/`. The full and minimal stylesheets are independent sources. `source/hybrid.css` is the single Hybrid implementation: an import placeholder, the readable customization panel and exclusive shell rules. Do not edit generated `NAGT-Compact.css` directly.

## Toolchain and public build

Use an installed Node.js supporting the `node:` built-ins and `Object.hasOwn` (Node 24 was used for validation). On Windows AMD64, place the pinned `minify.exe` at the repository root. `scripts/build-tools.json` records version **v2.24.17**, SHA-256 and the upstream release reference. The builder verifies the bytes and version before execution; it never downloads or installs a tool.

```powershell
node scripts/build.cjs
node scripts/build.cjs --check
```

`./build.ps1` and `./build.ps1 -Check` call the same builder. The public build generates six fixed files: both `build/v3/` backends, both official/legacy entry wrappers, `NAGT-Compact.css` and `build/v3/manifest.json`. The wrapper panels remain editable; only their backend import query is build-managed. Both imports retain the established backend URL and use `?v=` plus the first 12 hexadecimal characters of the minified full backend's SHA-256. Hybrid retains the exact established official NAGT entry import.

Text inputs are canonicalized to UTF-8/LF before hashing and minification. Minifier binary hashes and output hashes use exact bytes. Output guards reject links, junction ancestors, directories, hardlinks and paths outside the repository. No temporary directory is recursively deleted.

## Private development and personal production candidates

Personal configuration and diagnostics belong under ignored `.local/`, never in published defaults. A private snapshot is required for these optional builds. `scripts/capture-personal-controls.cjs --quickcss` captures the current 122-control QuickCSS panel and preserves prior/full input snapshots without changing Vencord. Review any reported implementation change before using new inputs. `--quickcss --check` checks freshness without writing. The older matching-file capture mode is available for an intentionally matching standalone file/QuickCSS pair.

Capture supports reviewed single-line control declarations, including quoted data-URI values and trailing single-line CSS comments; unsupported multiline values are rejected before snapshot writes.

```powershell
node scripts/capture-personal-controls.cjs --quickcss --check
node scripts/build.cjs --dev --release
node scripts/build.cjs --dev --release --check
```

`-Dev -Release` and `-Dev -Release -Check` are equivalent PowerShell switches. This produces 14 outputs: six public files, five ignored development files, and three ignored personal production-candidate files.

Development files are `.local/nagt-dev/NAGT.Dev.theme.css`, `NAGT-Hybrid.Dev.theme.css`, `Hybrid.quickcss.css`, a backend and a manifest. The Hybrid theme and QuickCSS file are byte-identical. They import local NAGT, which imports the unpublished backend at `http://127.0.0.1:8765/`. `node scripts/dev-server.cjs` serves only the public NAGT entry and backend; personal CSS is never served. Do not start a second server on an occupied port. Development builds have no production CSS imports or update URLs.

Personal production candidates are `.local/nagt-release/NAGT-Hybrid.Personal.theme.css`, `Hybrid.quickcss.css` and `manifest.json`. The two CSS files are byte-identical and import official production NAGT; they have no loopback dependency. **Do not activate them until the matching shared release is approved and deployed.** Building never installs, activates or replaces active QuickCSS. The final production dependency needs no local server or separately enabled NAGT file alongside Hybrid.

## Verification and release boundary

```powershell
node scripts/test-build-guards.cjs
node scripts/prepare-release.cjs
node tests/release/integrity.cjs
node scripts/prepare-release.cjs --check
```

Run the public build first. Release preparation hashes only the exact paths in `release/plan.json`; it does not stage, commit, push or publish. Its proposed commit groups are review guidance. `release/manifest.json` uses canonical UTF-8/LF hashes and deliberately omits a self-hash. Review the complete candidate diff and the public/private boundary before approval. `READMEINFO.md` is a local checkpoint record and is excluded from the public candidate.

The public-defaults test fixture is an immutable baseline of the original 105 NAGT and 112 Hybrid defaults already published at commit `2907065`. It verifies that private substitutions did not replace those defaults; it is not a second runtime configuration source.

For the optional personal artifact checks, use `node tests/release/integrity.cjs --personal` after the combined private build. Personal values are checked locally and are not printed in results. Optional synthetic integration checks require Chrome (or `NAGT_CHROME`) and the private snapshot: `node tests/integration/coverage.cjs` and `node tests/integration/personal-source.cjs`. They write ignored fixtures/results and do not activate themes. Paint proxies and modeled native flex layout do not establish actual calls/video, popped-out DevTools or every hover/interaction. The older Phase 1 fixtures depend on the retained local compatibility workspace and are not part of the first public release allowlist.

The public-source customization fixtures are `node tests/controls/audit.cjs` and `node tests/controls/hover.cjs`. They need installed Chrome and Node with built-in `WebSocket` support (Node 24 was validated), but do not need personal configuration. The hover fixture uses its own isolated headless-browser debugging connection. Results stay under ignored `.local/`; neither test attaches to active Discord. Read `migration/final-control-audit.md` for the distinction between confirmed effects, retained legacy definitions and inactive controls.

After those fixtures, `node tests/controls/report.cjs` can regenerate the source-consumption inventory. It additionally requires the historical Git objects cited in that report and a local Vencord source checkout (`NAGT_VENCORD_SRC` overrides its conventional source location). It reads source code, not account settings. An external-source scan applies only to the inspected build; literal consumers in another plugin/build or dynamically constructed names may differ.

Actual Vencord loading, duplicate-injection checks, visual regressions and performance observations must be reported separately from automated tests. A successful synthetic import fixture alone does not establish actual QuickCSS runtime compatibility. Use one theme injector at a time, preserve current QuickCSS/settings before user-approved activation, and retain a reversible rollback copy. No build/test command grants production deployment approval.
