# Final selector audit

Four minimal-theme identifiers now have exact replacements supported by the already retained native assets. The shared backend's **46 retained identifiers are unchanged**. The minimal theme now retains **two**, both also present in the shared inventory.

| Minimal identifier | Verified replacement | Module / export | Matching native CSS rules |
| --- | --- | --- | ---: |
| `itemCard__7e549` | `itemCard_-7KzVR` | `438879` / `MP` | 3 |
| `wrapper__00943` | `wrapper_o3hXTo` | `356772` / `iE` | 3 |
| `outer_bf1984` | `outer_ERB-Vv` | `939233` / `A7` | 3 |
| `padded_bf1984` | `padded_ERB-Vv` | `939233` / `jC` | 2 |

Only four complete class tokens in the existing compound selector at `css/v3/naat-min.v3.css:154` changed. Declaration blocks, specificity and source order remain identical. This resolves the four minimal-only identifiers that were outside the full-theme migration inventory; it does not change the historical Phase 1 report.

The final minimal inventory is **66 exact migrations + two semantic repairs + two retained identifiers = 70**. The remaining two are `scroller__28a87` and `pill_ed9a5f`.

All **495 indexed asset files** matched their retained SHA-256 values (483 unique bodies). Both historical and November baseline module exports and complete native CSS rules corroborate each replacement. Exact native-asset scans found none of the 46 remaining full identifiers. Their classification is:

- **Two legacy-retain:** `listItem-GuPuDH` and `wrapper-21YSNc`; preservation intent, with no current-functionality claim.
- **44 unverified-retained:** unchanged because retained evidence cannot establish a safe identity mapping or semantic replacement.

The machine-readable [audit](final-selector-audit.json) records every identifier's source locations, intended surface, reason, mapping-report pointer, native evidence limits and overlapping shared coverage. Each resolution includes indexed JavaScript/CSS paths, URLs, hashes, dates, module/export values, rule offsets and matching declarations.

Working Shop, voice, DevTools, media and rail styling can overlap an older selector's intended surface. That does not establish historical class identity, full behavioral redundancy or safe deletion. No broad prefix conversion, guessed suffix, new blur, control rewiring, cache regeneration or active-theme edit was performed.

The retained native evidence dates from November 2026. This audit did not independently inspect current minimal-theme DOM co-occurrence or perform a runtime visual pass. Cache absence also does not prove a selector is unused across every lazy route or legacy frontend.
