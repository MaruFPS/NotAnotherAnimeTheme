// Actual Discord Chromium DevTools diagnostic after approved activation.
// Read-only: no fetches, DOM/style mutations, setting changes, or transmitted data.
(() => {
  const roots = [document];
  for (let i = 0; i < roots.length; i++) {
    for (const element of roots[i].querySelectorAll('*')) if (element.shadowRoot) roots.push(element.shadowRoot);
  }
  const local = /^http:\/\/127\.0\.0\.1:8765\/(?:NAGT\.Dev\.theme\.css|backend\/naat\.v3\.css)$/;
  const production = /(?:raw\.githubusercontent\.com\/MaruFPS\/NotAnotherAnimeTheme\/|cdn\.discordthemes\.net\/).*\.css$/i;
  const theme = /(?:vencord:\/\/\/themes\/|NotAnother(?:Glass|Anime)Theme|NAGT(?:[-.]|$))/i;
  const clean = href => {
    try {
      const url = new URL(href, document.baseURI);
      // Do not report query strings, fragments, or URL credentials.
      return url.origin === 'null' ? `${url.protocol}//${url.host}${url.pathname}` : `${url.origin}${url.pathname}`;
    } catch { return '(unparseable stylesheet URL)'; }
  };
  const edges = [], blocked = [], rootSheets = [], providers = [];
  const seenOwners = new Set();
  let inspectedPaths = 0, adoptedCount = 0;
  const combine = (a, b) => a === false || b === false ? false : a === null || b === null ? null : true;
  const mediaMatches = text => {
    try { return !text || text === 'all' || matchMedia(text).matches; } catch { return null; }
  };

  function inspect(sheet, label, chain = [], ancestors = new Set(), inheritedActive = true) {
    if (!sheet || ancestors.has(sheet)) return;
    inspectedPaths++;
    const next = new Set(ancestors); next.add(sheet);
    const from = sheet.href ? clean(sheet.href) : label;
    const active = combine(inheritedActive, combine(!sheet.disabled, mediaMatches(sheet.media?.mediaText)));
    let rules;
    try { rules = [...sheet.cssRules]; }
    catch (error) { blocked.push({ source: from, active, error: error.name }); return; }
    function walk(list, parentActive, conditions = []) {
      for (const rule of list) {
        if (rule.type === CSSRule.IMPORT_RULE) {
          const to = clean(rule.href), media = rule.media?.mediaText || 'all';
          let importActive = combine(parentActive, mediaMatches(media));
          if (rule.supportsText) {
            try { importActive = combine(importActive, CSS.supports(rule.supportsText)); }
            catch { importActive = combine(importActive, null); }
          }
          edges.push({ from, to, active: importActive, path: [...chain, from, to],
            ...(media !== 'all' ? { media } : {}), ...(conditions.length ? { conditions } : {}), sheetAvailable: !!rule.styleSheet });
          inspect(rule.styleSheet, to, [...chain, from], next, importActive);
        } else if ('cssRules' in rule) {
          let state = parentActive, condition = null;
          if (rule.type === CSSRule.MEDIA_RULE) {
            condition = `media: ${rule.conditionText}`;
            state = combine(parentActive, mediaMatches(rule.conditionText));
          } else if (rule.type === CSSRule.SUPPORTS_RULE) {
            condition = `supports: ${rule.conditionText}`;
            try { state = combine(parentActive, CSS.supports(rule.conditionText)); }
            catch { state = combine(parentActive, null); }
          } else if (rule.constructor?.name === 'CSSContainerRule') {
            condition = `container: ${rule.conditionText}`; state = combine(parentActive, null);
          }
          try { walk([...rule.cssRules], state, condition ? [...conditions, condition] : conditions); }
          catch (error) { blocked.push({ source: from, active: state, error: error.name }); }
        }
      }
    }
    walk(rules, active);
  }

  roots.forEach((root, rootIndex) => {
    // Only inline panel owners count as providers: imported public defaults
    // intentionally repeat control definitions and are not another injector.
    for (const node of root.querySelectorAll('style')) {
      if (seenOwners.has(node)) continue;
      seenOwners.add(node);
      const text = (node.textContent || '').replace(/\/\*[\s\S]*?\*\//g, '');
      const names = new Set([...text.matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:/g)].map(match => match[1]));
      if (['--theme-background-image', '--naat-glass-blur', '--maru-media-progress-color'].every(name => names.has(name))) {
        providers.push({ source: `root${rootIndex}/style${providers.length}${node.id ? '#' + node.id : ''}`,
          disabled: node.sheet?.disabled ?? null, declaredCustomProperties: names.size, hybridShellControls: names.has('--maru-app-margin') });
      }
    }
    const ordinary = root === document ? [...document.styleSheets]
      : [...root.querySelectorAll('style,link[rel~="stylesheet"]')].map(node => node.sheet).filter(Boolean);
    const adopted = [...(root.adoptedStyleSheets || [])]; adoptedCount += adopted.length;
    const sheetOwners = new Set(ordinary.map(sheet => sheet.ownerNode));
    [...ordinary, ...adopted].forEach((sheet, index) => {
      const label = `root${rootIndex}/sheet${index}${sheet.ownerNode?.id ? '#' + sheet.ownerNode.id : ''}`;
      rootSheets.push({ source: label, href: sheet.href ? clean(sheet.href) : null, disabled: !!sheet.disabled });
      // Per-path ancestry prevents cycles without hiding repeated injection paths.
      inspect(sheet, label);
    });
    // Failed/unloaded direct links can be absent from document.styleSheets.
    for (const node of root.querySelectorAll('link[rel~="stylesheet"]')) {
      if (!sheetOwners.has(node)) rootSheets.push({ source: `root${rootIndex}/unloaded-link`, href: clean(node.href), disabled: !!node.disabled, sheetAvailable: !!node.sheet });
    }
  });

  const computed = getComputedStyle(document.documentElement);
  const quickCss = roots.flatMap(root => [...root.querySelectorAll('#vencord-custom-css')]);
  const localEdges = edges.filter(edge => local.test(edge.to));
  const activeTargets = localEdges.filter(edge => edge.active === true).map(edge => edge.to);
  const output = {
    scope: 'readOnlyVencordVerification', readOnlyVencordVerification: true,
    channel: computed.getPropertyValue('--nagt-internal-build-channel').trim(),
    revision: computed.getPropertyValue('--nagt-internal-build-revision').trim().replace(/^"|"$/g, ''),
    sharedUpdateProbe: computed.getPropertyValue('--nagt-internal-runtime-probe').trim(),
    hybridMargin: computed.getPropertyValue('--maru-app-margin').trim(),
    quickCssNodes: quickCss.length,
    quickCssDisabled: quickCss.length === 1 ? quickCss[0].sheet?.disabled ?? null : quickCss.map(node => node.sheet?.disabled ?? null),
    coreThemeControlProviders: providers,
    discovered: { documentAndOpenShadowRoots: roots.length, rootSheets: rootSheets.length, adoptedSheets: adoptedCount, inspectedSheetPaths: inspectedPaths, importEdges: edges.length },
    localEdges,
    repeatedActiveLocalTargets: [...new Set(activeTargets.filter((value, index) => activeTargets.indexOf(value) !== index))],
    productionImports: edges.filter(edge => production.test(edge.to)),
    productionRootSheets: rootSheets.filter(sheet => sheet.href && production.test(sheet.href)),
    unreadableSheetCount: blocked.length,
    unreadableThemeSources: blocked.filter(item => local.test(item.source) || production.test(item.source) || theme.test(item.source)),
    observedCssResources: performance.getEntriesByType('resource')
      .map(entry => ({ url: clean(entry.name), initiatorType: entry.initiatorType, responseStatus: entry.responseStatus ?? null }))
      .filter(entry => local.test(entry.url) || production.test(entry.url)),
    limitations: [
      'Closed shadow roots are not inspectable. Unreadable CSSOM limits conclusions about nested imports, duplicate injection, and absence of production CSS.',
      'Resource Timing is request history, not an injector count. Missing entries or zero/unknown status are not proof of failure; correlate actual Network requests.',
      'Inline panel signatures identify candidate providers, not every backend-only injection. Unknown conditional-import activity requires inspection.'
    ]
  };
  console.log(JSON.stringify(output, null, 2));
  return output;
})();
