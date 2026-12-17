# Final customization control functionality audit

All **122 controls** were reviewed. No definition, value, source consumer, plugin or active configuration was changed. The machine-readable record is [final-control-audit.json](final-control-audit.json).

| Primary classification | Controls | Meaning |
| --- | ---: | --- |
| Confirmed functional | 70 | Actual computed CSS changes in the synthetic representative DOM using unchanged current stylesheets |
| Externally consumed | 0 | Actual external source consumer found; not inferred from a definition |
| Legacy compatibility | 51 | Historical/alternate consumer proven; no modeled current full-theme rendered effect |
| Inactive | 1 | Intended current property is shadowed by a later fixed color |
| Unverified | 0 | Insufficient evidence for a primary classification |

**Confirmed functional is fixture-scoped.** It does not mean that each variable was individually varied in actual Discord. All controls retain a separate unverified per-control active-client status. General visual/dependency passes do not substitute for individual interaction tests.

## Findings requiring review

- The original 50 controls without internal references all have real older consumers. Forty-nine are present in the pre-March-2025 UI implementation. The remaining `--maru-home-favorites-offset` had a rail-offset consumer removed by the October 22 alignment correction. Preserve these legacy definitions; do not silently reconnect them.
- `--main-theme-color` is a further legacy case: current references only feed member-role and unread-bubble aliases that have no terminal consumer in full NAGT. Current accent behavior uses `--maru-accent`.
- `--maru-select-background` is consumed earlier, but the later important fixed color at `css/v3/naat.v3.css:1594-1597` overrides its dropdown background color. Both motion modes reproduce the unchanged computed paint when this control is varied. A future correction or explicit inactive documentation is a user-review decision; no fix was made here.
- `--message-box-transparency` still has actual consumers in the independent minimal theme. `--font-size` has actual consumers in the old column themes. Neither establishes support in the full NAGT/Hybrid backend.
- No literal public-control consumer was found in **639** inspected current Vencord core/plugin source files. A definition/name alone would not count. Other builds or dynamically constructed names remain outside that conclusion.
- Deprecated video-background plugin code was not restored, enabled or counted as evidence of active functionality. Wallpaper Engine runtime/capture behavior remains separately scoped.

## Verification method and limits

`node tests/controls/audit.cjs` probes all 122 definitions against representative wallpaper, structural glass, overlay, icon/rail, message/reply, media and floating-shell elements using the current shared and Hybrid sources. It checks motion and reduced-motion computed paint/geometry/filter/animation properties. It also checks 51 negative controls against a vector of the modeled rendered properties. It does not duplicate implementation rules as expected CSS.

`node tests/controls/hover.cjs` then forces the real Chromium `:hover` state on two representative controls in a separate headless browser, covering the accent-hover and message-hover variables. This changes neither the theme stylesheet nor any user's app/browser. These are synthetic state-emulation results, not actual Discord mouse interaction.

An installed Chromium is required (`NAGT_CHROME` can select it). Diagnostics/profiles remain ignored. No public report contains personal control values, absolute machine paths, screenshots, settings projections or raw runtime logs. External source reproduction uses `NAGT_VENCORD_SRC` when the local source directory differs from the conventional location. After the two fixtures, `node tests/controls/report.cjs` regenerates this inventory from source evidence.

Historical consumers are identified by exact Git commit/file/line, including `3e6c589700d9933169e955331147a009a7244d4f` (before the March 2025 UI change) and `6ced82238be183bb9747a49a9944785498f83753` (before the October 22 rail correction). Legacy existence is evidence of compatibility intent, not a current-selector/runtime pass.

Remote artwork loading, actual lazy-route mounting, visual motion direction, Wallpaper Engine operation and individual active-client interactions remain outside these computed-style results. Any restoration, deprecation or reconnection recommendation requires review and separate regression testing.

## Per-control inventory

| Control | Primary classification | Scope / limitation | Source evidence |
| --- | --- | --- | --- |
| `--maru-accent` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:668](../css/v3/naat.v3.css); [css/v3/naat.v3.css:680](../css/v3/naat.v3.css) |
| `--maru-accent-soft` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:666](../css/v3/naat.v3.css); [css/v3/naat.v3.css:806](../css/v3/naat.v3.css) |
| `--maru-accent-hover` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1180](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1182](../css/v3/naat.v3.css) |
| `--main-theme-color` | Legacy compatibility | Current alias chain has no terminal consumer | [source/hybrid.css:129](../source/hybrid.css); [source/hybrid.css:134](../source/hybrid.css) |
| `--maru-ui-text-color` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1678](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1685](../css/v3/naat.v3.css) |
| `--maru-ui-muted-text-color` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1692](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1702](../css/v3/naat.v3.css) |
| `--theme-background-image` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:4](../css/v3/naat.v3.css); [source/hybrid.css:144](../source/hybrid.css) |
| `--theme-background-position` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:5](../css/v3/naat.v3.css) |
| `--theme-background-size` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:6](../css/v3/naat.v3.css) |
| `--theme-background-repeat` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:7](../css/v3/naat.v3.css) |
| `--theme-transparency` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:18](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1797](../css/v3/naat.v3.css) |
| `--naat-glass-settings` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:482](../css/v3/naat.v3.css); [css/v3/naat.v3.css:492](../css/v3/naat.v3.css) |
| `--naat-glass-page` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:524](../css/v3/naat.v3.css); [css/v3/naat.v3.css:578](../css/v3/naat.v3.css) |
| `--naat-glass-modal` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:738](../css/v3/naat.v3.css); [css/v3/naat.v3.css:760](../css/v3/naat.v3.css) |
| `--naat-glass-card` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:632](../css/v3/naat.v3.css); [css/v3/naat.v3.css:654](../css/v3/naat.v3.css) |
| `--naat-glass-activity` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:542](../css/v3/naat.v3.css); [css/v3/naat.v3.css:986](../css/v3/naat.v3.css) |
| `--naat-glass-quest` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:568](../css/v3/naat.v3.css) |
| `--naat-glass-shop` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:598](../css/v3/naat.v3.css); [css/v3/naat.v3.css:604](../css/v3/naat.v3.css) |
| `--naat-glass-player` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:58](../css/v3/naat.v3.css) |
| `--naat-glass-composer` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:112](../css/v3/naat.v3.css) |
| `--naat-glass-account` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1362](../css/v3/naat.v3.css) |
| `--naat-glass-blur` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:22](../css/v3/naat.v3.css); [css/v3/naat.v3.css:611](../css/v3/naat.v3.css) |
| `--naat-glass-popout-blur` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:740](../css/v3/naat.v3.css); [css/v3/naat.v3.css:761](../css/v3/naat.v3.css) |
| `--naat-glass-activity-blur` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:60](../css/v3/naat.v3.css); [css/v3/naat.v3.css:62](../css/v3/naat.v3.css) |
| `--home-icon-image` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:380](../css/v3/naat.v3.css) |
| `--home-icon-image-position` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:384](../css/v3/naat.v3.css) |
| `--home-icon-image-zoom` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:382](../css/v3/naat.v3.css) |
| `--home-icon-image-repeat` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:386](../css/v3/naat.v3.css) |
| `--maru-favorites-icon-image` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1525](../css/v3/naat.v3.css) |
| `--maru-favorites-icon-position` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1527](../css/v3/naat.v3.css) |
| `--maru-favorites-icon-size` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1529](../css/v3/naat.v3.css) |
| `--maru-favorites-icon-repeat` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1531](../css/v3/naat.v3.css) |
| `--maru-app-margin` | Confirmed functional | Computed CSS differential; representative fixture | [source/hybrid.css:248](../source/hybrid.css); [source/hybrid.css:249](../source/hybrid.css) |
| `--maru-app-radius` | Confirmed functional | Computed CSS differential; representative fixture | [source/hybrid.css:255](../source/hybrid.css); [source/hybrid.css:271](../source/hybrid.css) |
| `--maru-titlebar-height` | Confirmed functional | Computed CSS differential; representative fixture | [source/hybrid.css:265](../source/hybrid.css); [source/hybrid.css:286](../source/hybrid.css) |
| `--maru-shell-tint` | Confirmed functional | Computed CSS differential; representative fixture | [source/hybrid.css:257](../source/hybrid.css) |
| `--maru-shell-sidebar-tint` | Confirmed functional | Computed CSS differential; representative fixture | [source/hybrid.css:306](../source/hybrid.css) |
| `--maru-shell-edge` | Confirmed functional | Computed CSS differential; representative fixture | [source/hybrid.css:273](../source/hybrid.css) |
| `--maru-shell-edge-dark` | Confirmed functional | Computed CSS differential; representative fixture | [source/hybrid.css:258](../source/hybrid.css); [source/hybrid.css:274](../source/hybrid.css) |
| `--server-listing-width` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:142](../css/v3/naat.v3.css); [css/v3/naat.v3.css:148](../css/v3/naat.v3.css) |
| `--maru-guild-list-offset` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1473](../css/v3/naat.v3.css) |
| `--maru-home-favorites-width` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1460](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1461](../css/v3/naat.v3.css) |
| `--maru-home-favorites-offset` | Legacy compatibility | Old rail offset intentionally removed | `git:6ced82238be183bb9747a49a9944785498f83753:css/v3/naat.v3.css:1511` |
| `--maru-home-favorites-bottom-margin` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1545](../css/v3/naat.v3.css) |
| `--font-size` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | [css/scsl.css:4](../css/scsl.css); [css/dcsl.css:4](../css/dcsl.css) |
| `--maru-message-background` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1062](../css/v3/naat.v3.css) |
| `--maru-message-background-hover` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:660](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1068](../css/v3/naat.v3.css) |
| `--maru-message-radius` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1060](../css/v3/naat.v3.css) |
| `--maru-message-padding-block` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1054](../css/v3/naat.v3.css) |
| `--maru-message-padding-inline` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1056](../css/v3/naat.v3.css) |
| `--maru-message-margin-left` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1052](../css/v3/naat.v3.css) |
| `--maru-message-margin-right` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1052](../css/v3/naat.v3.css) |
| `--maru-message-row-gap` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1082](../css/v3/naat.v3.css) |
| `--mention-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:648` |
| `--mention-sider` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:643` |
| `--mention-hover-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:653` |
| `--maru-reply-glow-opacity` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1150](../css/v3/naat.v3.css) |
| `--maru-reply-glow-border-opacity` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1146](../css/v3/naat.v3.css) |
| `--maru-reply-glow-blur` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1148](../css/v3/naat.v3.css) |
| `--maru-reply-glow-spread` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1148](../css/v3/naat.v3.css) |
| `--category-hover-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:489` |
| `--member-listing-role-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:494` |
| `--text-voice-channel-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:834` |
| `--text-voice-channel-hover-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:829` |
| `--text-voice-channel-selected-text-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:891` |
| `--unread-text-channel-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:818`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:1229` |
| `--unread-text-channel-bubble-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:823` |
| `--channel-limit-count-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:441` |
| `--channel-limit-background-left` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:446`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:451` |
| `--channel-limit-background-right` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:455` |
| `--small-user-popout-background-image` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:511`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:541` |
| `--small-user-popout-background-transparency` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:102`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:515` |
| `--small-user-popout-background-image-position` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:510`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:540` |
| `--big-user-popout-background-image` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:577` |
| `--big-user-popout-background-transparency` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:583`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:587` |
| `--big-user-popout-background-image-position` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:576` |
| `--code-markup-background-color` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:902](../css/v3/naat.v3.css) |
| `--code-markup-border` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:659`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:1192` |
| `--message-box-transparency` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | [css/v3/naat-min.v3.css:20](../css/v3/naat-min.v3.css); [css/v3/naat-min.v3.css:53](../css/v3/naat-min.v3.css) |
| `--embed-background-transparency` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:890](../css/v3/naat.v3.css) |
| `--message-hover-buttons-background` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:417` |
| `--context-menu-transparency` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:422` |
| `--maru-select-background` | Inactive | Later fixed color overrides control | [css/v3/naat.v3.css:788](../css/v3/naat.v3.css) |
| `--emoji-menu-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:731`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:735` |
| `--emoji-menu-sider-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:743` |
| `--emoji-menu-server-header-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:755` |
| `--emoji-menu-bottom-bar-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:747`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:751` |
| `--emoji-menu-search-bar-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:759` |
| `--message-search-menu-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:764` |
| `--message-search-container-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:780` |
| `--message-search-result-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:792` |
| `--add-discover-icon-transparency` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:427` |
| `--add-discover-icon-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:426` |
| `--folder-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:843` |
| `--expanded-folder-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:839` |
| `--reaction-emoji-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:861`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:1052` |
| `--reaction-emoji-border-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:899`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:1070` |
| `--reaction-emoji-hover-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:865`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:1060` |
| `--reaction-emoji-hover-border-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:866`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:1061` |
| `--unread-message-divider-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:707`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:712` |
| `--unread-message-divider-font-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:711` |
| `--new-messages-bar-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:722` |
| `--new-messages-bar-font-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:726` |
| `--scrollbar-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:240`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:505` |
| `--video-screen-button-background-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:170`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:387` |
| `--video-screen-button-foreground-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:388` |
| `--video-screen-button-background-hovor-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:175`; `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:393` |
| `--video-screen-button-foreground-hovor-color` | Legacy compatibility | Older/alternate consumer; inactive in modeled full theme | `git:3e6c589700d9933169e955331147a009a7244d4f:css/v3/naat.v3.css:394` |
| `--maru-media-knob-color` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1404](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1406](../css/v3/naat.v3.css) |
| `--maru-media-progress-color` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1397](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1418](../css/v3/naat.v3.css) |
| `--maru-media-knob-glow` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1408](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1427](../css/v3/naat.v3.css) |
| `--maru-media-progress-glow` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1398](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1419](../css/v3/naat.v3.css) |
| `--maru-media-bar-glow-duration` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1906](../css/v3/naat.v3.css) |
| `--maru-media-bar-glow-spread` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1887](../css/v3/naat.v3.css) |
| `--maru-media-knob-glow-duration` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1927](../css/v3/naat.v3.css) |
| `--maru-media-knob-glow-spread` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1915](../css/v3/naat.v3.css) |
| `--maru-media-glow-opacity` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1873](../css/v3/naat.v3.css) |
| `--maru-media-glow-color-1` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1890](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1895](../css/v3/naat.v3.css) |
| `--maru-media-glow-color-2` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1891](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1896](../css/v3/naat.v3.css) |
| `--maru-media-glow-color-3` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1892](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1897](../css/v3/naat.v3.css) |
| `--maru-media-glow-color-4` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1893](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1898](../css/v3/naat.v3.css) |
| `--maru-media-glow-color-5` | Confirmed functional | Computed CSS differential; representative fixture | [css/v3/naat.v3.css:1894](../css/v3/naat.v3.css); [css/v3/naat.v3.css:1899](../css/v3/naat.v3.css) |
