# NotAnotherGlassTheme and NAGT Hybrid

NAGT is the shared glass theme built on NotAnotherAnimeTheme. NAGT Hybrid imports NAGT and adds a compact floating shell. Both use the same maintained backend; Hybrid does not contain a second copy of it.

This branch contains the permanent November frontend migration, shared Shop/call/voice/DevTools coverage, and the preserved media glow controls. Release versions and changes are recorded in [CHANGELOG.md](CHANGELOG.md).

## Install or use QuickCSS

- **NAGT:** download [NotAnotherGlassTheme.theme.css](https://raw.githubusercontent.com/MaruFPS/NotAnotherAnimeTheme/maru-glass/NotAnotherGlassTheme.theme.css) into your theme loader's theme folder and enable it.
- **Hybrid:** use [NAGT-Compact.css](https://raw.githubusercontent.com/MaruFPS/NotAnotherAnimeTheme/maru-glass/NAGT-Compact.css). It can be used as a theme file or pasted in full into Vencord's QuickCSS editor. If your loader requires a `.theme.css` suffix, give the downloaded file that suffix.
- The legacy [NotAnotherAnimeTheme.theme.css](https://raw.githubusercontent.com/MaruFPS/NotAnotherAnimeTheme/maru-glass/NotAnotherAnimeTheme.theme.css) filename remains supported as an entry to full NAGT.

Use one injector for the chosen variant. Hybrid loads NAGT itself, so a separate enabled NAGT theme is unnecessary. Replace an older complete QuickCSS theme rather than appending another one beneath it.

The dependency chain is:

```text
Hybrid customization panel + shell
  -> official NotAnotherGlassTheme.theme.css
    -> build/v3/naat.v3.css
```

Hybrid keeps all 122 public controls in one readable panel. Edit its values directly in QuickCSS to keep your personal configuration while inheriting shared NAGT updates on stylesheet/client reload. Remote updates remain subject to normal caching; CSS imports are not live file watchers. Shell changes in the pasted Hybrid itself require a deliberate update that preserves your values.

## Design and coverage

NAGT exposes the existing wallpaper/glass by removing opaque structural paint. Shop artwork, cosmetic previews, camera/screen-share content and interaction states retain their component styling. The theme uses shared Game Shop structure rather than per-game rules.

The shared implementation owns glass, Discord backgrounds, media styling, Shop, calls, voice states and internal DevTools appearance. Hybrid owns shell geometry and suppresses its duplicate viewport outline while a native docked right panel is present. Discord remains responsible for the panel's available-width layout.

The customization audit distinguishes working, legacy and unverified controls. A retained definition does not guarantee an effect in every current Discord component. See the release audit reports under `migration/` before changing or removing legacy controls. Deprecated video-background behavior is not restored.

## Develop and build

Editable shared sources are under `css/v3/`; `source/hybrid.css` is the authoritative Hybrid source. `NAGT-Compact.css` and `build/v3/` are generated artifacts. The minimal stylesheet is independently authored, not the compressed version of full NAGT.

See [build and verification instructions](docs/BUILD.md) for the pinned minifier, deterministic builds, isolated development imports, optional local tests and private personal exports.

Private configurations, browser profiles and diagnostics stay in ignored `.local/` paths. Do not commit personal QuickCSS or copy the historical compatibility workspace into a release. A personal production export is generated locally from the same Hybrid source; it is not a public default.

## Foundation and credits

Thanks to puckzxz for [NotAnotherAnimeTheme](https://github.com/puckzxz/NotAnotherAnimeTheme), capnkitten for the Hybrid foundation, and maru for the glass implementation and customization work. The original foundation remains on `master`; existing community themes and assets are preserved in this repository.

See [LICENSE](LICENSE).
