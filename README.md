# NotAnotherGlassTheme and NAGT Hybrid

NAGT provides shared glass styling. Hybrid imports NAGT and adds the compact floating shell. Both use one maintained backend; Hybrid contains no duplicate implementation.

## Install and customize

- NAGT: download [NotAnotherGlassTheme.theme.css](https://raw.githubusercontent.com/MaruFPS/NotAnotherAnimeTheme/maru-glass/NotAnotherGlassTheme.theme.css) into your theme loader and enable it.
- Hybrid: use [NAGT-Compact.css](https://raw.githubusercontent.com/MaruFPS/NotAnotherAnimeTheme/maru-glass/NAGT-Compact.css) as a theme file or paste its complete contents into Vencord QuickCSS. Rename the downloaded file with a .theme.css suffix if your loader requires it.
- The legacy [NotAnotherAnimeTheme.theme.css](https://raw.githubusercontent.com/MaruFPS/NotAnotherAnimeTheme/maru-glass/NotAnotherAnimeTheme.theme.css) entry remains supported.

Use one injector. Hybrid loads NAGT itself, so no separately enabled NAGT theme is needed. Replace an older complete QuickCSS implementation instead of appending another theme. Hybrid's organized panel keeps all 122 controls editable directly in QuickCSS. Shared updates are inherited on stylesheet/client reload, subject to HTTP caching; changes to the pasted shell itself require a deliberate update preserving personal values.

The production dependency is **Hybrid ? official NAGT entry ? build/v3/naat.v3.css**. Established URLs stay unchanged. NAGT owns backgrounds, surfaces, media glow, Shop, calls, voice and internal DevTools styling; Hybrid owns floating geometry and docked-panel border accommodation. Expose existing glass without adding independent component blur. Artwork, video and native controls retain their own styling.

## Source and build

| File | Purpose |
| --- | --- |
| css/v3/naat.v3.css | Authoritative shared NAGT source |
| css/v3/hybrid.css | Authoritative Hybrid panel and shell; import placeholder is resolved by the builder |
| css/v3/naat-min.v3.css | Independent minimal theme, not a compressed full theme |
| Root NAGT entry files | Editable shared defaults; backend cache query is build-managed |
| NAGT-Compact.css and build/v3/*.css | Generated public distributions |
| scripts/build-tools.json | Pinned minifier identity and fixed loopback address |

Use installed Node.js (24 was validated) and the Windows AMD64 minify executable at the repository root. The [upstream minifier release](https://github.com/tdewolff/minify/releases/tag/v2.24.17) is pinned to v2.24.17; its exact SHA-256 is recorded in scripts/build-tools.json and checked before execution. The builder never downloads tools. Text inputs use canonical UTF-8/LF; output guards reject links, junctions, hardlinks and paths outside the repository.

Routine workflow:

1. Edit the authoritative CSS or entry defaults.
2. Run: node scripts/build.cjs
3. Validate: node tests/build.cjs
4. For affected surfaces, run: node tests/coverage.cjs
5. Review the specific source/distribution diff, then publish the reviewed changes to maru-glass through normal Git. Preserve master, archive branches and public URLs.

The public build writes only five files: the two backends, two NAGT entry wrappers and NAGT-Compact.css. Backend cache queries use the first 12 hexadecimal characters of its generated SHA-256. Run node scripts/build.cjs --check to detect stale outputs without writing. PowerShell equivalents are ./build.ps1 and ./build.ps1 -Check. There is no separate release framework or generated manifest to maintain.

## Personal configuration and development

Private values live in ignored .local/nagt-inputs/personal-controls.json. They never replace public defaults. These commands read current QuickCSS and write private snapshots/outputs; none installs or activates a theme:

- Capture intentional personal changes: node scripts/capture-personal-controls.cjs --quickcss
- Check that the captured QuickCSS is still current: node scripts/capture-personal-controls.cjs --quickcss --check
- Generate personal production files: node scripts/build.cjs --personal (or ./build.ps1 -Personal)

Copy the complete .local/nagt-release/Hybrid.quickcss.css into QuickCSS manually when ready. Its matching NAGT-Hybrid.Personal.theme.css has identical bytes. Both are generated from css/v3/hybrid.css with all 122 saved values and import production NAGT. Preserve newer personal edits before replacing content. Capture accepts one complete declaration per line, including quoted data URIs and optional trailing comments. Prior private snapshots remain available for rollback; older copies can be archived externally.

For unpublished changes, node scripts/build.cjs --dev creates four CSS files under .local/nagt-dev. Hybrid imports local NAGT, then http://127.0.0.1:8765/backend/naat.v3.css. Run node scripts/dev-server.cjs only if that loopback server is not already running. It serves only public-default entry/backend CSS, never personal files. Do not stop the server or remove its files/logs while active QuickCSS imports it. Rebuilding with --dev deliberately changes what an active development theme loads on its next reload; ordinary public/personal builds leave those files alone.

The development snapshots and open server logs retained during repository cleanup remain necessary until the user confirms switching to production. They are private and are not publication inputs. Roll back personal activation by restoring a saved complete QuickCSS file with one injector; do not overwrite the whole Vencord settings JSON. Historical rollback copies are stored outside the repository, and the pre-migration Git archive remains intact.

## Validation and known limits

- node tests/build.cjs: deterministic outputs, LF/CRLF reproducibility, tool/output guards, dependency URLs, controls and optional saved personal exports. Generate personal outputs first if a private snapshot is present.
- node tests/coverage.cjs: reusable synthetic Shop/call/voice/DevTools paint and native-flex fixtures, using private values when available and public defaults otherwise. Requires Chrome, or NAGT_CHROME pointing to an installed Chromium executable.
- node tests/personal-source.cjs: optional isolated capture/backup/path guards using fake APPDATA. Reads current QuickCSS as fixture input without changing it.

Tests remove successful temporary outputs. A failed browser/capture test retains its diagnostic directory under ignored .local/test-output. Synthetic tests do not establish actual Vencord loading, every interaction, artwork/video content or runtime performance. Use relevant manual checks when changing those behaviors.

The completed migration retained 46 unresolved full-backend and two minimal identifiers. The customization audit found 70 fixture-functional controls, 51 with legacy/alternate consumers and one masked dropdown-color control (--maru-select-background). Keep these definitions unchanged unless a separate reviewed correction is intended. Deprecated video backgrounds remain excluded. Detailed historical [selector/control evidence](https://github.com/MaruFPS/NotAnotherAnimeTheme/tree/da2c44d4caaa529bf1898b847a923b125cf1b8f2/migration) remains in Git history and the external archive, rather than routine build dependencies. Release history is in [CHANGELOG.md](CHANGELOG.md).

## Foundation and credits

Thanks to puckzxz for [NotAnotherAnimeTheme](https://github.com/puckzxz/NotAnotherAnimeTheme), capnkitten for the Hybrid foundation, and maru for the glass implementation and controls. The original foundation remains on master; unrelated community themes and assets are preserved. See [LICENSE](LICENSE).
