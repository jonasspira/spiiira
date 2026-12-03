/*
  adgdash.js - ADS dashboard kit.
  Plain JavaScript, no framework. Renders dashboards from Atlassian Design
  System components written in HTML and CSS (see adgdash.css), lets you
  rearrange them, and exports a snapshot (HTML) and a layout spec (JSON).
  All data is generated sample data.
*/
(() => {
  'use strict';

  const KIT = { tokens: '@atlaskit/tokens 20.15.0', icons: '@atlaskit/icon 38.3.0' };
  const STORE = 'adgdash.v1';
  const THEME = 'adgdash.theme';
  const ICONS = window.ADS_ICONS || {};
  const app = document.getElementById('app');
  const flags = document.getElementById('flags');
  const live = document.getElementById('live');

  /* ---------- Helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const uid = () => 'p' + Math.random().toString(36).slice(2, 9);
  const icon = (name, cls) => `<svg class="ads-icon${cls ? ' ' + cls : ''}" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
  const announce = (msg) => { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 50); };

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const nf = new Intl.NumberFormat('en-US');
  function fmtNum(v, short) {
    const a = Math.abs(v);
    if (short && a >= 10000) return (v / 1000).toFixed(a >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k';
    if (short && a >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return nf.format(Math.round(v));
  }
  const fmtVal = (v, fmt, short) => (fmt === 'pct' ? `${Math.round(v)}%` : fmtNum(v, short));
  const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  const fmtDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- Sample data ---------- */
  const SPACES = [
    { id: 'all', name: 'All spaces', w: 1 },
    { id: 'eng', name: 'Engineering', w: 0.34 },
    { id: 'sup', name: 'Support', w: 0.26 },
    { id: 'prd', name: 'Product', w: 0.16 },
    { id: 'ppl', name: 'People ops', w: 0.14 },
    { id: 'sal', name: 'Sales', w: 0.10 },
  ];
  const PERIODS = [
    { id: '7d', name: 'Last 7 days', days: 7 },
    { id: '30d', name: 'Last 30 days', days: 30 },
    { id: '90d', name: 'Last 90 days', days: 90 },
  ];
  const DEFAULT_FILTERS = { period: '30d', space: 'all' };
  const space = (id) => SPACES.find((s) => s.id === id) || SPACES[0];
  const period = (id) => PERIODS.find((p) => p.id === id) || PERIODS[1];
  const filtersAtDefault = () => S.filters.period === DEFAULT_FILTERS.period && S.filters.space === DEFAULT_FILTERS.space;

  // Chart colors are ADS chart tokens, assigned in fixed order.
  const CAT = ['var(--ds-chart-categorical-1)', 'var(--ds-chart-categorical-2)', 'var(--ds-chart-categorical-3)', 'var(--ds-chart-categorical-4)'];
  const AVATAR = [
    ['var(--ds-background-accent-blue-subtler)', 'var(--ds-text-accent-blue-bolder)'],
    ['var(--ds-background-accent-green-subtler)', 'var(--ds-text-accent-green-bolder)'],
    ['var(--ds-background-accent-purple-subtler)', 'var(--ds-text-accent-purple-bolder)'],
    ['var(--ds-background-accent-orange-subtler)', 'var(--ds-text-accent-orange-bolder)'],
    ['var(--ds-background-accent-teal-subtler)', 'var(--ds-text-accent-teal-bolder)'],
    ['var(--ds-background-accent-magenta-subtler)', 'var(--ds-text-accent-magenta-bolder)'],
  ];

  const PEOPLE = ['Alex Chen', 'Priya Nair', 'Sam Okafor', 'Jordan Lee', 'Maria Garcia', 'Tom Becker', 'Aisha Khan', 'Leo Rossi', 'Mei Tanaka', 'Chris Doyle'];
  const CONTENT_TYPES = ['How-to', 'Troubleshooting', 'Reference', 'Policy', 'FAQ', 'Onboarding'];
  const ARTICLES = [
    ['Escalation path for P1 incidents', 'eng'], ['Code review guidelines', 'eng'], ['Setting up two-step sign-in', 'eng'],
    ['API rate limits explained', 'eng'], ['Writing a good postmortem', 'eng'], ['Release freeze calendar', 'eng'],
    ['Data retention policy', 'eng'], ['VPN troubleshooting', 'sup'], ['Customer refund policy', 'sup'],
    ['Support macro library', 'sup'], ['Handling data deletion requests', 'sup'], ['Password reset emails not arriving', 'sup'],
    ['Product glossary', 'prd'], ['Quarterly planning template', 'prd'], ['Accessibility checklist', 'prd'],
    ['How we run retros', 'prd'], ['Onboarding checklist for managers', 'ppl'], ['Benefits enrollment FAQ', 'ppl'],
    ['Expense policy', 'ppl'], ['Travel booking guide', 'ppl'], ['Holiday calendar', 'ppl'],
    ['Discount approval steps', 'sal'], ['Brand voice basics', 'sal'], ['Demo environment access', 'sal'],
  ];
  const GAP_TERMS = [
    ['parental leave policy', 'ppl', 48], ['staging access', 'eng', 41], ['sso error 403', 'eng', 37],
    ['laptop refresh', 'sup', 33], ['on-call pay', 'eng', 29], ['refund exceptions', 'sup', 26],
    ['travel per diem', 'ppl', 22], ['roadmap template', 'prd', 19], ['discount over 20%', 'sal', 17],
    ['brand fonts', 'prd', 14], ['quota relief', 'sal', 11], ['expense limits', 'ppl', 9],
  ];
  const STATUS = {
    overdue: ['Overdue', 'danger', 0],
    soon: ['Due soon', 'warning', 1],
    review: ['In review', 'information', 2],
    current: ['Current', 'success', 3],
  };

  function metricDS(label, o) {
    return {
      type: 'metric', label,
      build(f) {
        const r = rng(hash(label + f.space + f.period));
        const days = period(f.period).days;
        const compare = o.stock ? `vs ${days} days ago` : `vs previous ${days} days`;
        if (o.fmt === 'pct') {
          const value = clamp(o.base + (f.space === 'all' ? 0 : (r() - 0.5) * o.spread), 1, 99);
          const prev = clamp(value - (r() - 0.35) * o.move, 1, 99);
          return { value, prev, fmt: 'pct', good: o.good, compare };
        }
        const scale = o.scale === 'linear' ? days / 30 : o.scale === 'sqrt' ? Math.sqrt(days / 30) : 1;
        const value = Math.max(0, Math.round(o.base * space(f.space).w * scale * (0.92 + r() * 0.16)));
        const prev = Math.max(1, Math.round(value / (1 + (r() - 0.35) * o.move)));
        return { value, prev, fmt: 'number', unit: o.unit, good: o.good, compare };
      },
    };
  }

  function trendDS(label, series, o) {
    return {
      type: 'trend', label,
      build(f) {
        const days = period(f.period).days;
        const weekly = days > 30;
        const step = weekly ? 7 : 1;
        const n = weekly ? Math.round(days / 7) : days;
        const x = [];
        for (let i = n - 1; i >= 0; i--) { const d = new Date(TODAY); d.setDate(d.getDate() - i * step); x.push(d); }
        const w = space(f.space).w;
        const DOW = [0.5, 1.05, 1.1, 1.08, 1.02, 0.95, 0.55];
        return {
          x, weekly, fmt: o.fmt, unit: o.unit,
          desc: `${period(f.period).name}, ${weekly ? 'weekly' : 'daily'}`,
          series: series.map((s, si) => {
            const r = rng(hash(label + s.name + f.space + f.period));
            let v = s.base;
            const points = [];
            for (let i = 0; i < n; i++) {
              if (o.fmt === 'pct') {
                v = clamp(v + (r() - 0.45) * s.vol, s.min, s.max);
                points.push(Math.round(v * 10) / 10);
              } else {
                const season = weekly ? 1 : DOW[x[i].getDay()];
                points.push(Math.round(s.base * w * step * (1 + (i / n) * s.trend) * (0.88 + r() * 0.24) * season));
              }
            }
            return { name: s.name, color: si, points };
          }),
        };
      },
    };
  }

  function barDS(label, o) {
    return {
      type: 'bar', label,
      build(f) {
        const r = rng(hash(label + f.space + f.period));
        const bySpace = o.by === 'space' && f.space === 'all';
        const items = bySpace
          ? SPACES.slice(1).map((s) => ({ label: s.name, value: Math.round(o.base * s.w * (0.8 + r() * 0.4)) }))
          : CONTENT_TYPES.map((t, i) => ({ label: t, value: Math.round(o.base * space(f.space).w * [0.3, 0.22, 0.18, 0.12, 0.1, 0.08][i] * (0.75 + r() * 0.5)) }));
        items.sort((a, b) => b.value - a.value);
        return { items, unit: o.unit, dim: bySpace ? 'Space' : 'Content type', desc: bySpace ? 'By space' : 'By content type' };
      },
    };
  }

  const reviewQueue = {
    type: 'table', label: 'Review queue',
    build(f) {
      const days = period(f.period).days;
      const rows = ARTICLES.map((a) => {
        const r = rng(hash(a[0]));
        const age = Math.round(20 + r() * 230);
        const status = age > 180 ? 'overdue' : age > 150 ? 'soon' : r() < 0.25 ? 'review' : 'current';
        return { title: a[0], space: space(a[1]).name, spaceId: a[1], owner: PEOPLE[Math.floor(r() * PEOPLE.length)], days: age, status, views: Math.round((40 + r() * 900) * days / 30) };
      }).filter((row) => f.space === 'all' || row.spaceId === f.space);
      return {
        rows, noun: 'articles',
        sort: { key: 'status', dir: 'asc' },
        columns: [
          { key: 'title', label: 'Article', kind: 'link' },
          { key: 'space', label: 'Space' },
          { key: 'owner', label: 'Owner', kind: 'person' },
          { key: 'days', label: 'Last reviewed', kind: 'days', num: true },
          { key: 'status', label: 'Status', kind: 'status' },
          { key: 'views', label: 'Views', kind: 'number', num: true },
        ],
      };
    },
  };

  const gapTerms = {
    type: 'list', label: 'Top searches with no results',
    build(f) {
      const p = period(f.period);
      const items = GAP_TERMS.filter((g) => f.space === 'all' || g[1] === f.space)
        .map((g) => ({ label: g[0], value: Math.max(1, Math.round(g[2] * p.days / 30)) }))
        .slice(0, 6);
      return { items, unit: 'searches', action: 'Create article', desc: `${p.name}, most searched first` };
    },
  };

  function progressDS(label, metricKey, target, note) {
    return { type: 'progress', label, build(f) { return { value: DATASETS[metricKey].build(f).value, target, note }; } };
  }

  const DATASETS = {
    articles: metricDS('Published articles', { base: 1284, fmt: 'number', unit: 'articles', good: 'up', move: 0.06, stock: true }),
    overdue: metricDS('Reviews overdue', { base: 96, fmt: 'number', unit: 'articles', good: 'down', move: 0.3, stock: true }),
    contributors: metricDS('Active contributors', { base: 146, fmt: 'number', unit: 'people', good: 'up', move: 0.2, scale: 'sqrt' }),
    views: metricDS('Article views', { base: 48200, fmt: 'number', unit: 'views', good: 'up', move: 0.18, scale: 'linear' }),
    zeroResult: metricDS('Zero-result searches', { base: 1310, fmt: 'number', unit: 'searches', good: 'down', move: 0.24, scale: 'linear' }),
    fresh: metricDS('Reviewed in last 90 days', { base: 72, fmt: 'pct', good: 'up', move: 6, spread: 24, stock: true }),
    searchSuccess: metricDS('Search success rate', { base: 78, fmt: 'pct', good: 'up', move: 5, spread: 16 }),
    helpful: metricDS('Rated helpful', { base: 84, fmt: 'pct', good: 'up', move: 4, spread: 12 }),
    searches: trendDS('Searches', [{ name: 'All searches', base: 620, trend: 0.08 }, { name: 'No results', base: 64, trend: -0.12 }], { fmt: 'number', unit: 'searches' }),
    viewsTrend: trendDS('Article views', [{ name: 'Views', base: 1600, trend: 0.1 }], { fmt: 'number', unit: 'views' }),
    successTrend: trendDS('Search success rate', [{ name: 'Success rate', base: 76, vol: 2.2, min: 62, max: 92 }], { fmt: 'pct' }),
    staleBySpace: barDS('Articles needing review', { base: 260, by: 'space', unit: 'articles' }),
    byType: barDS('Published articles by type', { base: 1284, by: 'type', unit: 'articles' }),
    reviewQueue,
    gapTerms,
    reviewCoverage: progressDS('Review coverage', 'fresh', 85, 'of articles reviewed in the last 90 days'),
    searchGoal: progressDS('Search success goal', 'searchSuccess', 80, 'of searches end with a click'),
    note: { type: 'message', label: 'Note', build: () => ({}) },
  };

  /* ---------- Panel types and their ADS components ---------- */
  const TYPES = {
    metric: { name: 'Key number', icon: 'data-number', desc: 'One number with a comparison', span: 3, ads: ['Heading', 'MetricText', 'Icon (arrow-up, arrow-down)', 'Text'] },
    trend: { name: 'Line chart', icon: 'chart-trend', desc: 'How a number changes over time', span: 8, ads: ['Heading', 'Line chart in SVG using chart tokens (ADS has no chart component)', 'Tooltip pattern on surface-overlay', 'DynamicTable for the table view'] },
    bar: { name: 'Bar chart', icon: 'chart-bar', desc: 'Compare categories, largest first', span: 6, ads: ['Heading', 'Horizontal bars in HTML using chart tokens', 'DynamicTable for the table view'] },
    table: { name: 'Table', icon: 'table', desc: 'Rows people act on, sortable', span: 12, ads: ['Heading', 'DynamicTable', 'Link', 'Avatar (small)', 'Lozenge', 'Pagination'] },
    list: { name: 'Ranked list', icon: 'list-bulleted', desc: 'Top items, each with an action', span: 4, ads: ['Heading', 'Badge', 'Button (default, compact)'] },
    progress: { name: 'Progress to target', icon: 'check-mark', desc: 'A value against a goal', span: 4, ads: ['Heading', 'MetricText (medium)', 'ProgressBar', 'Text'] },
    message: { name: 'Note', icon: 'status-information', desc: 'A message or explanation', span: 12, ads: ['SectionMessage (information)'] },
  };
  const SPANS = [[3, 'Quarter'], [4, 'Third'], [6, 'Half'], [8, 'Two-thirds'], [12, 'Full width']];
  const STATES = [['normal', 'Normal'], ['loading', 'Loading'], ['empty', 'No results'], ['error', 'Error']];

  const P = (type, data, span, extra) => Object.assign({ id: uid(), type, data, span, title: DATASETS[data].label, state: 'normal' }, extra || {});
  function seed() {
    return {
      active: 'overview',
      filters: Object.assign({}, DEFAULT_FILTERS),
      dashboards: [
        { id: 'overview', title: 'Overview', panels: [
          P('metric', 'articles', 3), P('metric', 'fresh', 3), P('metric', 'searchSuccess', 3), P('metric', 'zeroResult', 3),
          P('trend', 'searches', 8), P('list', 'gapTerms', 4),
          P('table', 'reviewQueue', 12),
        ] },
        { id: 'health', title: 'Content health', panels: [
          P('metric', 'overdue', 3), P('metric', 'fresh', 3), P('metric', 'helpful', 3), P('metric', 'contributors', 3),
          P('bar', 'staleBySpace', 6), P('bar', 'byType', 6),
          P('progress', 'reviewCoverage', 4),
          P('message', 'note', 8, { title: 'About these dashboards', body: 'Every number here is sample data. To hand a dashboard over, choose Export, then Download HTML snapshot or Download layout spec. The spec lists the ADS components and tokens each panel uses.' }),
          P('table', 'reviewQueue', 12, { title: 'Articles to review' }),
        ] },
        { id: 'search', title: 'Search and gaps', panels: [
          P('metric', 'searchSuccess', 4), P('metric', 'zeroResult', 4), P('metric', 'views', 4),
          P('trend', 'successTrend', 6), P('list', 'gapTerms', 6),
          P('trend', 'viewsTrend', 8), P('progress', 'searchGoal', 4),
        ] },
      ],
    };
  }

  /* ---------- State ---------- */
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE));
      if (s && Array.isArray(s.dashboards) && s.dashboards.length) {
        s.dashboards.forEach((d) => { d.panels = (d.panels || []).filter((p) => DATASETS[p.data] && TYPES[p.type]); });
        s.filters = Object.assign({}, DEFAULT_FILTERS, s.filters);
        return s;
      }
    } catch (e) { /* fall back to the template */ }
    return seed();
  }
  let S = load();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } };
  const dash = () => S.dashboards.find((d) => d.id === S.active) || S.dashboards[0];
  const findPanel = (id) => dash().panels.find((p) => p.id === id);
  const VIEW = new Map(); // per panel, not saved: sorting, page, table view
  const view = (id) => { if (!VIEW.has(id)) VIEW.set(id, { page: 1, sort: null, asTable: false }); return VIEW.get(id); };
  let DATA = new Map();
  let editing = false;
  let loading = false;
  let loadTimer = 0;
  let pendingFocus = null;

  /* ---------- Theme ---------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  let themePref = 'auto';
  try { themePref = localStorage.getItem(THEME) || 'auto'; } catch (e) { /* default */ }
  const themeName = () => ({ light: 'Light', dark: 'Dark', auto: 'Match system' })[themePref];
  function applyTheme() {
    const dark = themePref === 'dark' || (themePref === 'auto' && mq.matches);
    document.documentElement.setAttribute('data-color-mode', dark ? 'dark' : 'light');
  }
  function setTheme(v) {
    themePref = v;
    try { localStorage.setItem(THEME, v); } catch (e) { /* not saved */ }
    applyTheme();
    const b = $('[data-menu="theme"]');
    if (b) b.setAttribute('aria-label', `Theme: ${themeName()}`);
  }
  if (mq.addEventListener) mq.addEventListener('change', () => { if (themePref === 'auto') applyTheme(); });

  /* ---------- Render ---------- */
  function render() {
    const d = dash();
    DATA = new Map();
    d.panels.forEach((p) => DATA.set(p.id, DATASETS[p.data].build(S.filters)));
    app.innerHTML = `<div class="page${editing ? ' is-editing' : ''}">
      ${headerHTML(d)}
      ${tabsHTML(d)}
      ${editing ? editBarHTML() : ''}
      ${filterHTML()}
      <main>
        <div id="grid" class="grid" role="tabpanel" aria-labelledby="tab-${esc(d.id)}" data-ads="Grid (12 columns)">
          ${d.panels.length ? d.panels.map(panelHTML).join('') : emptyDashHTML()}
        </div>
      </main>
      <footer class="page-footer" data-tool>Sample data only. Styles use Atlassian Design System tokens (${KIT.tokens}) and icons (${KIT.icons}); the components are plain HTML and CSS that mirror ADS. Your layout is saved in this browser only.</footer>
    </div>`;
    drawCharts();
    if (pendingFocus && (!document.activeElement || document.activeElement === document.body)) {
      const el = $(pendingFocus);
      if (el) el.focus();
    }
    pendingFocus = null;
  }

  function headerHTML(d) {
    const title = editing
      ? `<label class="visually-hidden" for="dash-title">Dashboard name</label><input id="dash-title" class="textfield textfield-title" data-input="dash-title" value="${esc(d.title)}" maxlength="60">`
      : `<h1 class="page-title" data-ads="Heading (large)">${esc(d.title || 'Untitled dashboard')}</h1>`;
    return `<header class="page-header" data-ads="PageHeader">
      <nav aria-label="Breadcrumbs"><ol class="breadcrumbs" data-ads="Breadcrumbs"><li><a href="#" data-act="noop">Knowledge</a></li><li><a href="#" data-act="noop">Dashboards</a></li></ol></nav>
      <div class="page-header-main">
        <div class="page-title-row">${title}<span class="lozenge lozenge-information" data-ads="Lozenge (inprogress)">Sample data</span></div>
        <div class="page-actions" data-tool>
          ${editing ? '' : `<button type="button" class="btn" data-act="edit">${icon('edit')}<span>Edit layout</span></button>`}
          <button type="button" class="btn" data-menu="export" aria-haspopup="menu" aria-expanded="false">${icon('download')}<span>Export</span>${icon('chevron-down')}</button>
          <button type="button" class="btn btn-icon" data-menu="theme" aria-haspopup="menu" aria-expanded="false" aria-label="Theme: ${themeName()}" title="Theme">${icon('theme')}</button>
        </div>
      </div>
    </header>`;
  }

  function tabsHTML(d) {
    return `<div class="tabs-row" data-ads="Tabs">
      <div class="tablist" role="tablist" aria-label="Dashboards">
        ${S.dashboards.map((x) => `<button type="button" class="tab" role="tab" id="tab-${esc(x.id)}" aria-selected="${x.id === d.id}" aria-controls="grid" tabindex="${x.id === d.id ? 0 : -1}" data-act="tab" data-id="${esc(x.id)}">${esc(x.title || 'Untitled dashboard')}</button>`).join('')}
      </div>
      ${editing ? `<button type="button" class="btn btn-subtle btn-compact" data-act="add-dash" data-tool>${icon('add')}<span>Dashboard</span></button>` : ''}
    </div>`;
  }

  function editBarHTML() {
    return `<div class="edit-bar" data-tool>
      <div class="section-message section-message-discovery" data-ads="SectionMessage (discovery)">${icon('customize')}<div class="sm-content"><p><strong>Editing layout.</strong> Drag a panel by its handle, or use its menu to move, resize or change it. Rename this dashboard above.</p></div></div>
      <div class="edit-actions">
        <button type="button" class="btn" data-act="add-panel">${icon('add')}<span>Add panel</span></button>
        <button type="button" class="btn btn-subtle" data-act="reset">${icon('undo')}<span>Reset all</span></button>
        ${S.dashboards.length > 1 ? `<button type="button" class="btn btn-subtle" data-act="delete-dash">${icon('delete')}<span>Delete dashboard</span></button>` : ''}
        <button type="button" class="btn btn-primary" data-act="done">Done</button>
      </div>
    </div>`;
  }

  function filterHTML() {
    const sel = (key, label, list) => `<div class="field"><label class="field-label" for="f-${key}">${label}</label><span class="select-wrap" data-ads="Select"><select id="f-${key}" class="select" data-filter="${key}">${list.map((o) => `<option value="${o.id}"${o.id === S.filters[key] ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select>${icon('chevron-down')}</span></div>`;
    return `<div class="filter-bar" role="group" aria-label="Filters for every panel">
      ${sel('period', 'Period', PERIODS)}${sel('space', 'Space', SPACES)}
      <button type="button" class="btn btn-subtle" data-act="reset-filters"${filtersAtDefault() ? ' disabled' : ''}>Reset filters</button>
      <p class="filter-summary">${esc(period(S.filters.period).name)} · ${esc(space(S.filters.space).name)} · sample data</p>
    </div>`;
  }

  function isEmpty(type, d) {
    if (type === 'table') return !d.rows.length;
    if (type === 'list' || type === 'bar') return !d.items.length;
    return false;
  }

  function panelHTML(p) {
    const data = DATA.get(p.id);
    const state = loading ? 'loading' : (p.state || 'normal');
    const v = view(p.id);
    const bare = p.type === 'message';
    let head = '';
    if (editing) {
      head = `<div class="panel-edit-head" data-tool>
        <button type="button" class="btn btn-subtle btn-icon btn-compact drag-handle" aria-label="Drag to move ${esc(p.title)}" title="Drag to move">${icon('drag-handle-vertical')}</button>
        <label class="visually-hidden" for="pt-${p.id}">Panel title</label>
        <input id="pt-${p.id}" class="textfield textfield-compact" data-input="panel-title" data-pid="${p.id}" value="${esc(p.title)}" maxlength="80">
        <button type="button" class="btn btn-subtle btn-icon btn-compact" data-menu="panel" data-pid="${p.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ${esc(p.title)}">${icon('show-more-horizontal')}</button>
      </div>`;
    } else if (!bare) {
      const desc = data && data.desc && state === 'normal' ? `<p class="panel-desc">${esc(data.desc)}</p>` : '';
      const toggle = (p.type === 'trend' || p.type === 'bar') && state === 'normal' && !isEmpty(p.type, data)
        ? `<button type="button" class="btn btn-subtle btn-compact" data-act="as-table" data-pid="${p.id}" aria-pressed="${v.asTable}">${icon('table')}<span>Table</span></button>` : '';
      const count = p.type === 'table' && state === 'normal' && data.rows.length ? `<span class="panel-desc">${data.rows.length} ${data.noun}</span>` : '';
      head = `<div class="panel-head"><div class="panel-heading"><h2 class="panel-title" id="h-${p.id}" data-ads="Heading">${esc(p.title)}</h2>${desc}</div>${toggle}${count}</div>`;
    }
    let body;
    if (state === 'loading') body = skeletonHTML(p.type);
    else if (state === 'error') body = errorHTML(p);
    else if (bare) body = RENDER.message(p);
    else if (state === 'empty' || isEmpty(p.type, data)) body = emptyHTML();
    else body = RENDER[p.type](p, data, v);
    if (editing && bare) {
      body += `<div class="field panel-text-edit" data-tool><label class="field-label" for="pb-${p.id}">Text</label><textarea id="pb-${p.id}" class="textfield textarea" data-input="panel-body" data-pid="${p.id}" rows="3">${esc(p.body || '')}</textarea></div>`;
    }
    const label = !editing && !bare ? `aria-labelledby="h-${p.id}"` : `aria-label="${esc(p.title)}"`;
    return `<section class="panel${bare ? ' panel-bare' : ''}" data-pid="${p.id}" data-type="${p.type}" data-span="${p.span}" data-ads="Box (panel)" ${label}>${head}<div class="panel-body">${body}</div></section>`;
  }

  const RENDER = {
    metric(p, d) {
      const diff = d.fmt === 'pct' ? Math.round((d.value - d.prev) * 10) / 10 : ((d.value - d.prev) / d.prev) * 100;
      const flat = Math.abs(diff) < 0.05;
      const sign = diff > 0 ? '+' : '−';
      const shown = flat ? 'No change' : `${sign}${Math.abs(diff).toFixed(1)}${d.fmt === 'pct' ? ' pts' : '%'}`;
      const tone = flat ? 'flat' : (diff > 0) === (d.good === 'up') ? 'good' : 'bad';
      const dir = flat ? '' : diff > 0 ? 'Up ' : 'Down ';
      return `<div class="metric" data-ads="MetricText">
        <p class="metric-value"><span class="metric-number">${fmtVal(d.value, d.fmt)}</span>${d.unit ? `<span class="metric-unit">${esc(d.unit)}</span>` : ''}</p>
        <p class="metric-compare"><span class="delta delta-${tone}">${flat ? '' : icon(diff > 0 ? 'arrow-up' : 'arrow-down')}<span class="visually-hidden">${dir}</span>${shown}</span><span>${esc(d.compare)}</span></p>
      </div>`;
    },
    trend(p, d, v) {
      if (v.asTable) return trendTable(d);
      const legend = d.series.length > 1
        ? `<ul class="legend" aria-label="Legend">${d.series.map((s) => `<li><span class="swatch" style="background:${CAT[s.color]}"></span>${esc(s.name)}</li>`).join('')}</ul>` : '';
      return `<figure class="chart-figure" data-ads="Line chart (chart tokens)"><div class="chart" data-chart="trend" data-pid="${p.id}" tabindex="0" role="group" aria-roledescription="line chart" aria-label="${esc(trendSummary(d))} Use the left and right arrow keys to read each value."></div>${legend}</figure>`;
    },
    bar(p, d, v) {
      const total = d.items.reduce((a, b) => a + b.value, 0) || 1;
      if (v.asTable) return simpleTable([d.dim, cap(d.unit), 'Share'], d.items.map((it) => [it.label, fmtNum(it.value), `${Math.round((it.value / total) * 100)}%`]), [1, 2]);
      const max = Math.max(1, ...d.items.map((i) => i.value));
      return `<ol class="bar-list" data-ads="Bar chart (chart tokens)" aria-label="${esc(p.title)}, ${esc(d.desc.toLowerCase())}, largest first">${d.items.map((it) => `<li class="bar-row" data-tip="${esc(`${it.label}: ${fmtNum(it.value)} ${d.unit}, ${Math.round((it.value / total) * 100)}% of total`)}"><span class="bar-label">${esc(it.label)}</span><span class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:${((it.value / max) * 100).toFixed(1)}%"></span></span><span class="bar-value">${fmtNum(it.value)}</span></li>`).join('')}</ol>`;
    },
    table(p, d, v) {
      const sort = v.sort || d.sort;
      const col = d.columns.find((c) => c.key === sort.key) || d.columns[0];
      const rows = d.rows.slice().sort((a, b) => compare(a, b, col) * (sort.dir === 'asc' ? 1 : -1));
      const size = p.span >= 8 ? 8 : 5;
      const pages = Math.max(1, Math.ceil(rows.length / size));
      const page = clamp(v.page, 1, pages);
      v.page = page;
      const slice = rows.slice((page - 1) * size, page * size);
      const th = d.columns.map((c) => {
        const active = c.key === col.key;
        const ariaSort = active ? ` aria-sort="${sort.dir === 'asc' ? 'ascending' : 'descending'}"` : '';
        return `<th scope="col"${c.num ? ' class="num"' : ''}${ariaSort}><button type="button" class="th-sort" data-act="sort" data-pid="${p.id}" data-key="${c.key}">${esc(c.label)}${icon(active && sort.dir === 'desc' ? 'sort-descending' : 'sort-ascending')}</button></th>`;
      }).join('');
      const tr = (r) => `<tr>${d.columns.map((c) => `<td${c.num ? ' class="num"' : ''}>${cell(r, c)}</td>`).join('')}</tr>`;
      return `<div class="table-wrap" data-ads="DynamicTable" tabindex="0" role="region" aria-label="${esc(p.title)}"><table class="dtable"><caption class="visually-hidden">${esc(p.title)}, sorted by ${esc(col.label)}, ${sort.dir === 'asc' ? 'ascending' : 'descending'}</caption><thead><tr>${th}</tr></thead><tbody>${slice.map(tr).join('')}</tbody></table></div>${pages > 1 ? paginationHTML(p, page, pages) : ''}`;
    },
    list(p, d) {
      return `<ol class="rank-list">${d.items.map((it, i) => `<li class="rank-item"><span class="rank-num">${i + 1}</span><span class="rank-label">${esc(it.label)}</span><span class="badge" data-ads="Badge"><span class="visually-hidden">${fmtNum(it.value)} ${d.unit}</span><span aria-hidden="true">${fmtNum(it.value)}</span></span><button type="button" class="btn btn-compact" data-act="noop" data-ads="Button (default, compact)" aria-label="${esc(d.action)}: ${esc(it.label)}">${esc(d.action)}</button></li>`).join('')}</ol>`;
    },
    progress(p, d) {
      const reached = d.value >= d.target;
      const gap = Math.max(1, Math.round(d.target - d.value));
      return `<div class="progress-block">
        <p class="metric-value"><span class="metric-number metric-number-medium" data-ads="MetricText (medium)">${fmtVal(d.value, 'pct')}</span><span class="metric-unit">${esc(d.note)}</span></p>
        <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(d.value)}" aria-label="${esc(p.title)}" data-ads="ProgressBar${reached ? ' (success)' : ''}"><span class="progress-fill${reached ? ' is-success' : ''}" style="width:${clamp(d.value, 0, 100).toFixed(1)}%"></span><span class="progress-mark" style="left:${d.target}%" title="Target ${d.target}%"></span></div>
        <p class="progress-note">${reached ? `Target of ${d.target}% reached` : `Target ${d.target}% · ${gap} ${gap === 1 ? 'point' : 'points'} to go`}</p>
      </div>`;
    },
    message(p) {
      return `<div class="section-message" data-ads="SectionMessage (information)">${icon('status-information')}<div class="sm-content"><h2 class="sm-title">${esc(p.title)}</h2><p class="sm-body">${esc(p.body || '')}</p></div></div>`;
    },
  };

  function compare(a, b, c) {
    if (c.kind === 'status') return (STATUS[a.status][2] - STATUS[b.status][2]) || (b.days - a.days);
    const x = a[c.key];
    const y = b[c.key];
    return typeof x === 'number' ? x - y : String(x).localeCompare(String(y));
  }

  function cell(r, c) {
    const v = r[c.key];
    if (c.kind === 'link') return `<a class="link" href="#" data-act="noop" data-ads="Link">${esc(v)}</a>`;
    if (c.kind === 'person') {
      const [bg, fg] = AVATAR[hash(v) % AVATAR.length];
      const initials = v.split(' ').map((w) => w[0]).join('').slice(0, 2);
      return `<span class="person"><span class="avatar" style="background:${bg};color:${fg}" aria-hidden="true" data-ads="Avatar (small)">${esc(initials)}</span>${esc(v)}</span>`;
    }
    if (c.kind === 'status') { const s = STATUS[v]; return `<span class="lozenge lozenge-${s[1]}" data-ads="Lozenge">${s[0]}</span>`; }
    if (c.kind === 'days') return `${v} days ago`;
    if (c.kind === 'number') return fmtNum(v);
    return esc(v);
  }

  function paginationHTML(p, page, pages) {
    const nums = [];
    for (let n = 1; n <= pages; n++) {
      nums.push(`<button type="button" class="page-btn" data-act="page" data-pid="${p.id}" data-page="${n}"${n === page ? ' aria-current="page"' : ''} aria-label="Page ${n}">${n}</button>`);
    }
    return `<nav class="pagination" aria-label="${esc(p.title)} pages" data-ads="Pagination">
      <button type="button" class="page-btn" data-act="page" data-pid="${p.id}" data-page="${page - 1}" aria-label="Previous page"${page === 1 ? ' disabled' : ''}>${icon('chevron-left')}</button>
      ${nums.join('')}
      <button type="button" class="page-btn" data-act="page" data-pid="${p.id}" data-page="${page + 1}" aria-label="Next page"${page === pages ? ' disabled' : ''}>${icon('chevron-right')}</button>
    </nav>`;
  }

  function simpleTable(head, rows, numCols) {
    const n = (i) => (numCols.indexOf(i) > -1 ? ' class="num"' : '');
    return `<div class="table-wrap table-scroll" data-ads="DynamicTable" tabindex="0" role="region" aria-label="Chart data as a table"><table class="dtable dtable-small"><thead><tr>${head.map((h, i) => `<th scope="col"${n(i)}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${n(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function trendTable(d) {
    return simpleTable(
      [d.weekly ? 'Week of' : 'Date'].concat(d.series.map((s) => s.name)),
      d.x.map((x, i) => [fmtDay(x)].concat(d.series.map((s) => fmtVal(s.points[i], d.fmt)))),
      d.series.map((_, i) => i + 1)
    );
  }

  function trendSummary(d) {
    return d.series.map((s) => {
      const a = s.points[0];
      const b = s.points[s.points.length - 1];
      const dir = b > a ? 'rose' : b < a ? 'fell' : 'held steady';
      return `${s.name} ${dir} from ${fmtVal(a, d.fmt)} to ${fmtVal(b, d.fmt)}`;
    }).join('; ') + ` (${d.desc.toLowerCase()}).`;
  }

  function skeletonHTML(type) {
    const s = (w, h) => `<span class="skel" style="width:${w};height:${h}"></span>`;
    const rows = (n, h, ws) => Array.from({ length: n }, (_, i) => s(ws ? ws[i % ws.length] : '100%', h)).join('');
    const inner = {
      metric: s('55%', '1.75rem') + s('80%', '.75rem'),
      trend: s('100%', '12.5rem'),
      bar: rows(5, '.75rem', ['90%', '72%', '58%', '40%', '26%']),
      table: rows(6, '1.25rem'),
      list: rows(6, '1.25rem'),
      progress: s('35%', '1.5rem') + s('100%', '6px') + s('50%', '.75rem'),
      message: s('100%', '4rem'),
    }[type];
    return `<div class="skel-stack" aria-busy="true" data-ads="Skeleton"><span class="visually-hidden">Loading</span>${inner}</div>`;
  }

  function errorHTML(p) {
    return `<div class="section-message section-message-error" role="alert" data-ads="SectionMessage (error)">${icon('status-error')}<div class="sm-content"><p class="sm-title">This panel didn't load</p><p>The data source didn't respond. Other panels aren't affected.</p><div class="sm-actions"><button type="button" class="btn btn-compact" data-act="retry" data-pid="${p.id}">${icon('refresh')}<span>Try again</span></button></div></div></div>`;
  }

  function emptyHTML() {
    const filtered = !filtersAtDefault();
    return `<div class="empty-state" data-ads="EmptyState">${icon('search')}<h3 class="empty-title">Nothing to show</h3><p class="empty-desc">${filtered ? 'No data matches these filters. Try another space or a longer period.' : 'There is no data for this panel yet.'}</p>${filtered ? '<button type="button" class="btn" data-act="reset-filters">Reset filters</button>' : ''}</div>`;
  }

  function emptyDashHTML() {
    return `<section class="panel" aria-label="Empty dashboard"><div class="empty-state" data-ads="EmptyState">${icon('grid')}<h2 class="empty-title">No panels yet</h2><p class="empty-desc">Add key numbers, charts, tables and notes to build this dashboard.</p>${editing ? `<button type="button" class="btn btn-primary" data-act="add-panel">${icon('add')}<span>Add panel</span></button>` : `<button type="button" class="btn" data-act="edit">${icon('edit')}<span>Edit layout</span></button>`}</div></section>`;
  }

  /* ---------- Line chart ---------- */
  function niceStep(range, count) {
    const raw = range / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / mag;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  }
  function yScale(values, fmt) {
    let lo = Math.min.apply(null, values);
    let hi = Math.max.apply(null, values);
    if (fmt === 'pct') { lo = Math.max(0, lo - 4); hi = Math.min(100, hi + 4); } else { lo = 0; }
    const step = niceStep(hi - lo || 1, 4);
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    const ticks = [];
    for (let t = lo; t <= hi + step / 1000; t += step) ticks.push(Math.round(t * 100) / 100);
    return { lo, hi, ticks };
  }

  function drawCharts() {
    $$('.chart[data-chart="trend"]').forEach((el) => {
      const d = DATA.get(el.dataset.pid);
      if (d) drawTrend(el, d);
    });
  }

  function drawTrend(el, d) {
    const W = Math.max(240, el.clientWidth);
    const H = el.clientHeight || 200;
    const m = { t: 8, r: 52, b: 24, l: 44 };
    const n = d.x.length;
    const { lo, hi, ticks } = yScale([].concat.apply([], d.series.map((s) => s.points)), d.fmt);
    const X = (i) => m.l + (n <= 1 ? 0 : (i * (W - m.l - m.r)) / (n - 1));
    const Y = (v) => m.t + (1 - (v - lo) / (hi - lo || 1)) * (H - m.t - m.b);
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    ticks.forEach((t) => {
      s += `<line class="grid-line${t === lo ? ' baseline' : ''}" x1="${m.l}" x2="${W - m.r}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/>`;
      s += `<text class="axis-label" x="${m.l - 8}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end">${d.fmt === 'pct' ? t + '%' : fmtNum(t, true)}</text>`;
    });
    const xi = n <= 1 ? [0] : [0, Math.floor((n - 1) / 2), n - 1];
    xi.forEach((i, k) => {
      const anchor = k === 0 ? 'start' : k === xi.length - 1 ? 'end' : 'middle';
      s += `<text class="axis-label" x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="${anchor}">${fmtDay(d.x[i])}</text>`;
    });
    const ends = [];
    d.series.forEach((se) => {
      const path = se.points.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
      s += `<path class="series-line" d="${path}" stroke="${CAT[se.color]}"/>`;
      ends.push({ y: Y(se.points[n - 1]), v: se.points[n - 1], color: se.color });
    });
    // End-of-line value labels, nudged apart so they never overlap.
    ends.sort((a, b) => a.y - b.y);
    ends.forEach((e, i) => { e.ly = i ? Math.max(e.y, ends[i - 1].ly + 14) : e.y; });
    ends.forEach((e) => {
      s += `<circle class="end-dot" cx="${X(n - 1).toFixed(1)}" cy="${e.y.toFixed(1)}" r="4" fill="${CAT[e.color]}"/>`;
      s += `<text class="end-label" x="${(X(n - 1) + 8).toFixed(1)}" y="${(e.ly + 4).toFixed(1)}">${fmtVal(e.v, d.fmt, true)}</text>`;
    });
    s += `<g class="crosshair-g" style="display:none"><line class="crosshair" y1="${m.t}" y2="${H - m.b}"/>${d.series.map((se) => `<circle class="cross-dot" r="4" fill="${CAT[se.color]}"/>`).join('')}</g>`;
    s += `</svg><div class="chart-tooltip" role="status" aria-live="polite" hidden></div>`;
    el.innerHTML = s;
    el._c = { X, Y, n, m, W, d };
    el.onpointermove = (e) => {
      const r = el.getBoundingClientRect();
      const span = (W - m.l - m.r) / Math.max(1, n - 1);
      showPoint(el, clamp(Math.round((e.clientX - r.left - m.l) / span), 0, n - 1));
    };
    el.onpointerleave = () => hidePoint(el);
    el.onfocus = () => showPoint(el, el._i == null ? n - 1 : el._i);
    el.onblur = () => hidePoint(el);
    el.onkeydown = (e) => {
      const i = el._i == null ? n - 1 : el._i;
      const keys = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 };
      if (e.key in keys) { e.preventDefault(); showPoint(el, clamp(keys[e.key], 0, n - 1)); }
      else if (e.key === 'Escape') hidePoint(el);
    };
  }

  function showPoint(el, i) {
    const c = el._c;
    if (!c) return;
    el._i = i;
    const x = c.X(i);
    const g = el.querySelector('.crosshair-g');
    g.style.display = '';
    const line = g.querySelector('line');
    line.setAttribute('x1', x);
    line.setAttribute('x2', x);
    $$('circle', g).forEach((dot, si) => { dot.setAttribute('cx', x); dot.setAttribute('cy', c.Y(c.d.series[si].points[i])); });
    const tt = el.querySelector('.chart-tooltip');
    tt.innerHTML = `<p class="tt-title">${c.d.weekly ? 'Week of ' : ''}${fmtDay(c.d.x[i])}</p>${c.d.series.map((s) => `<p class="tt-row"><span class="swatch" style="background:${CAT[s.color]}"></span>${esc(s.name)}<b>${fmtVal(s.points[i], c.d.fmt)}</b></p>`).join('')}`;
    tt.hidden = false;
    const tw = tt.offsetWidth;
    let left = x + 12;
    if (left + tw > c.W) left = x - tw - 12;
    tt.style.left = Math.max(0, left) + 'px';
    tt.style.top = c.m.t + 'px';
  }
  function hidePoint(el) {
    const g = el.querySelector('.crosshair-g');
    const tt = el.querySelector('.chart-tooltip');
    if (g) g.style.display = 'none';
    if (tt) tt.hidden = true;
  }

  // Hover detail for bar rows (the value is always printed; this adds the share).
  const tip = document.createElement('div');
  tip.className = 'chart-tooltip';
  tip.style.position = 'fixed';
  tip.hidden = true;
  document.body.appendChild(tip);
  app.addEventListener('pointermove', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip;
    tip.hidden = false;
    const left = Math.min(e.clientX + 12, window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = Math.max(8, left) + 'px';
    tip.style.top = (e.clientY + 16) + 'px';
  });
  app.addEventListener('pointerleave', () => { tip.hidden = true; });

  /* ---------- Dropdown menus ---------- */
  let menu = null;
  function openMenu(trigger, items) {
    closeMenu(false);
    const el = document.createElement('div');
    el.className = 'menu';
    el.setAttribute('role', 'menu');
    el.setAttribute('data-ads', 'DropdownMenu');
    el.setAttribute('aria-label', trigger.getAttribute('aria-label') || trigger.textContent.trim());
    el.innerHTML = items.map((it, i) => {
      if (it.sep) return '<div class="menu-sep" role="separator"></div>';
      const radio = 'checked' in it;
      return `<button type="button" class="menu-item${it.danger ? ' is-danger' : ''}" role="${radio ? 'menuitemradio' : 'menuitem'}"${radio ? ` aria-checked="${it.checked}"` : ''}${it.disabled ? ' disabled' : ''} tabindex="-1" data-i="${i}">${radio ? icon(it.checked ? 'check-mark' : '') : icon(it.icon || '')}<span>${esc(it.label)}</span></button>`;
    }).join('');
    document.body.appendChild(el);
    const r = trigger.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let left = r.right - w;
    if (left < 8) left = Math.min(r.left, window.innerWidth - w - 8);
    let top = r.bottom + 4;
    if (top + h > window.innerHeight - 8 && r.top - h - 4 > 8) top = r.top - h - 4;
    el.style.left = Math.max(8, left) + 'px';
    el.style.top = top + 'px';
    trigger.setAttribute('aria-expanded', 'true');
    menu = { el, trigger };
    const first = el.querySelector('.menu-item:not(:disabled)');
    if (first) first.focus();
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.menu-item');
      if (!b || b.disabled) return;
      const it = items[+b.dataset.i];
      closeMenu(true);
      it.run();
    });
    el.addEventListener('keydown', (e) => {
      const list = $$('.menu-item:not(:disabled)', el);
      const i = list.indexOf(document.activeElement);
      const go = { ArrowDown: (i + 1) % list.length, ArrowUp: (i - 1 + list.length) % list.length, Home: 0, End: list.length - 1 };
      if (e.key in go) { e.preventDefault(); list[go[e.key]].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
      else if (e.key === 'Tab') closeMenu(false);
    });
  }
  function closeMenu(refocus) {
    if (!menu) return;
    const { el, trigger } = menu;
    menu = null;
    el.remove();
    if (trigger.isConnected) {
      trigger.setAttribute('aria-expanded', 'false');
      if (refocus) trigger.focus();
    }
  }
  document.addEventListener('pointerdown', (e) => {
    if (menu && !menu.el.contains(e.target) && !menu.trigger.contains(e.target)) closeMenu(false);
  });
  window.addEventListener('resize', () => closeMenu(false));

  function menuItems(kind, trigger) {
    if (kind === 'export') {
      return [
        { label: 'Download HTML snapshot', icon: 'download', run: exportHTML },
        { label: 'Download layout spec (JSON)', icon: 'download', run: exportJSON },
        { label: 'Copy HTML', icon: 'copy', run: copyHTML },
        { sep: true },
        { label: 'Print or save as PDF', icon: 'page', run: () => window.print() },
      ];
    }
    if (kind === 'theme') {
      return [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match system']].map(([v, l]) => ({ label: l, checked: themePref === v, run: () => setTheme(v) }));
    }
    const ps = dash().panels;
    const id = trigger.dataset.pid;
    const i = ps.findIndex((p) => p.id === id);
    return [
      { label: 'Edit panel…', icon: 'edit', run: () => openPanelDialog(id) },
      { label: 'Move earlier', icon: 'chevron-left', disabled: i === 0, run: () => movePanel(id, -1) },
      { label: 'Move later', icon: 'chevron-right', disabled: i === ps.length - 1, run: () => movePanel(id, 1) },
      { label: 'Duplicate', icon: 'copy', run: () => duplicatePanel(id) },
      { sep: true },
      { label: 'Remove', icon: 'delete', danger: true, run: () => removePanel(id) },
    ];
  }

  /* ---------- Panel actions ---------- */
  function movePanel(id, delta) {
    const ps = dash().panels;
    const i = ps.findIndex((p) => p.id === id);
    const j = clamp(i + delta, 0, ps.length - 1);
    if (i === j) return;
    ps.splice(j, 0, ps.splice(i, 1)[0]);
    save();
    pendingFocus = `[data-menu="panel"][data-pid="${id}"]`;
    if (document.activeElement) document.activeElement.blur();
    render();
    announce(`Moved to position ${j + 1} of ${ps.length}`);
  }
  function movePanelTo(id, targetId, after) {
    const ps = dash().panels;
    const from = ps.findIndex((p) => p.id === id);
    if (from < 0) return;
    const moving = ps.splice(from, 1)[0];
    let to = ps.findIndex((p) => p.id === targetId);
    if (to < 0) to = ps.length; else if (after) to += 1;
    ps.splice(to, 0, moving);
    save();
    render();
    announce(`Moved to position ${to + 1} of ${ps.length}`);
  }
  function duplicatePanel(id) {
    const ps = dash().panels;
    const i = ps.findIndex((p) => p.id === id);
    const copy = Object.assign({}, ps[i], { id: uid(), title: `${ps[i].title} (copy)` });
    ps.splice(i + 1, 0, copy);
    save();
    pendingFocus = `#pt-${copy.id}`;
    if (document.activeElement) document.activeElement.blur();
    render();
  }
  function removePanel(id) {
    const d = dash();
    const i = d.panels.findIndex((p) => p.id === id);
    const gone = d.panels.splice(i, 1)[0];
    save();
    render();
    flag(`Removed “${gone.title}”`, {
      actions: [{ label: 'Undo', run: () => { d.panels.splice(Math.min(i, d.panels.length), 0, gone); S.active = d.id; save(); render(); } }],
    });
  }

  /* ---------- Add / edit panel dialog (ModalDialog) ---------- */
  function openPanelDialog(pid, opener) {
    const existing = pid ? findPanel(pid) : null;
    const returnTo = opener || (pid ? $(`[data-menu="panel"][data-pid="${pid}"]`) : null);
    const draft = existing ? Object.assign({}, existing) : { type: 'metric', data: 'articles', span: 3, title: DATASETS.articles.label, state: 'normal', body: '' };
    const dlg = document.createElement('dialog');
    dlg.className = 'modal';
    dlg.setAttribute('aria-labelledby', 'pd-heading');
    dlg.setAttribute('data-ads', 'ModalDialog');
    dlg.innerHTML = `<form class="modal-form" novalidate>
      <div class="modal-header"><h2 class="modal-title" id="pd-heading">${existing ? 'Edit panel' : 'Add a panel'}</h2><button type="button" class="btn btn-subtle btn-icon" data-close aria-label="Close">${icon('cross')}</button></div>
      <div class="modal-body">
        <fieldset><legend class="field-label">Type</legend><div class="type-grid">${Object.keys(TYPES).map((k) => `<label class="type-card"><input type="radio" name="ptype" value="${k}"${k === draft.type ? ' checked' : ''}>${icon(TYPES[k].icon)}<span class="type-name">${TYPES[k].name}</span><span class="type-desc">${TYPES[k].desc}</span></label>`).join('')}</div></fieldset>
        <div class="field-row">
          <div class="field"><label class="field-label" for="pd-data">Data</label><span class="select-wrap"><select id="pd-data" class="select" name="pdata"></select>${icon('chevron-down')}</span></div>
          <div class="field"><label class="field-label" for="pd-span">Width</label><span class="select-wrap"><select id="pd-span" class="select" name="pspan">${SPANS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>${icon('chevron-down')}</span></div>
        </div>
        <div class="field"><label class="field-label" for="pd-title">Title</label><input id="pd-title" class="textfield" name="ptitle" maxlength="80"></div>
        <div class="field" data-only="message"><label class="field-label" for="pd-body">Text</label><textarea id="pd-body" class="textfield textarea" name="pbody" rows="3"></textarea></div>
        <div class="field"><label class="field-label" for="pd-state">Preview state</label><span class="select-wrap"><select id="pd-state" class="select" name="pstate">${STATES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>${icon('chevron-down')}</span><p class="field-help">Shows how the panel looks while loading, with no results, or when its data fails. The snapshot exports whichever state is showing.</p></div>
      </div>
      <div class="modal-footer"><button type="button" class="btn btn-subtle" data-close>Cancel</button><button type="submit" class="btn btn-primary">${existing ? 'Save' : 'Add panel'}</button></div>
    </form>`;
    document.body.appendChild(dlg);
    const form = dlg.querySelector('form');
    const F = (n) => form.elements.namedItem(n);
    const fillData = (type, keep) => {
      const opts = Object.keys(DATASETS).filter((k) => DATASETS[k].type === type);
      F('pdata').innerHTML = opts.map((k) => `<option value="${k}">${esc(DATASETS[k].label)}</option>`).join('');
      F('pdata').value = keep && opts.indexOf(keep) > -1 ? keep : opts[0];
    };
    const sync = () => { dlg.querySelector('[data-only="message"]').hidden = F('ptype').value !== 'message'; };
    fillData(draft.type, draft.data);
    F('pspan').value = String(draft.span);
    F('ptitle').value = draft.title;
    F('pbody').value = draft.body || '';
    F('pstate').value = draft.state || 'normal';
    sync();
    let titleTouched = !!existing;
    F('ptitle').addEventListener('input', () => { titleTouched = true; });
    form.addEventListener('change', (e) => {
      const name = e.target.name;
      if (name === 'ptype') {
        fillData(e.target.value);
        if (!existing) F('pspan').value = String(TYPES[e.target.value].span);
        sync();
      }
      if ((name === 'ptype' || name === 'pdata') && !titleTouched) F('ptitle').value = DATASETS[F('pdata').value].label;
    });
    dlg.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) dlg.close(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const values = {
        type: F('ptype').value,
        data: F('pdata').value,
        span: +F('pspan').value,
        title: F('ptitle').value.trim() || DATASETS[F('pdata').value].label,
        state: F('pstate').value,
        body: F('pbody').value,
      };
      let id;
      if (existing) { Object.assign(existing, values); id = existing.id; } else { id = uid(); dash().panels.push(Object.assign({ id }, values)); }
      save();
      dlg.close();
      pendingFocus = `[data-menu="panel"][data-pid="${id}"]`;
      if (document.activeElement) document.activeElement.blur();
      render();
      const added = $(`.panel[data-pid="${id}"]`);
      if (added && !existing) added.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      flag(existing ? 'Panel updated' : 'Panel added');
    });
    dlg.addEventListener('close', () => {
      dlg.remove();
      if (returnTo && returnTo.isConnected && (!document.activeElement || document.activeElement === document.body)) returnTo.focus();
    });
    dlg.showModal();
    const checked = dlg.querySelector('input[name="ptype"]:checked');
    if (checked) checked.focus();
  }

  /* ---------- Flags ---------- */
  function flag(title, o) {
    o = o || {};
    const el = document.createElement('div');
    el.className = 'flag' + (o.tone ? ' flag-' + o.tone : '');
    el.setAttribute('data-ads', 'Flag');
    const ic = o.tone === 'error' ? 'status-error' : o.tone === 'info' ? 'status-information' : 'status-success';
    el.innerHTML = `${icon(ic)}<div class="flag-body"><p class="flag-title">${esc(title)}</p>${o.desc ? `<p class="flag-desc">${esc(o.desc)}</p>` : ''}${o.actions ? `<div class="flag-actions">${o.actions.map((a, i) => `<button type="button" class="flag-action" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div><button type="button" class="btn btn-subtle btn-icon btn-compact" data-dismiss aria-label="Dismiss">${icon('cross')}</button>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('flag-action')) o.actions[+b.dataset.i].run();
      el.remove();
    });
    flags.prepend(el);
    setTimeout(() => el.remove(), o.actions ? 10000 : 6000);
  }

  /* ---------- Export ---------- */
  async function cssText() {
    const out = [];
    for (const href of ['tokens.css', 'adgdash.css']) {
      let text = null;
      try { const r = await fetch(href, { cache: 'no-cache' }); if (r.ok) text = await r.text(); } catch (e) { /* try the loaded sheet */ }
      if (text == null) {
        try {
          const sheet = Array.from(document.styleSheets).find((s) => s.href && s.href.split('?')[0].endsWith('/' + href));
          text = Array.from(sheet.cssRules).map((r) => r.cssText).join('\n');
        } catch (e) { /* unreadable */ }
      }
      if (text == null) throw new Error('styles');
      out.push(text);
    }
    return out;
  }

  async function snapshotHTML() {
    closeMenu(false);
    if (editing) { editing = false; render(); }
    const d = dash();
    const page = $('.page').cloneNode(true);
    $$('[data-tool], .chart-tooltip, .crosshair-g', page).forEach((n) => n.remove());
    const strip = ['data-act', 'data-menu', 'data-pid', 'data-filter', 'data-input', 'data-chart', 'data-id', 'data-key', 'data-page', 'data-tip', 'aria-expanded', 'aria-haspopup', 'aria-roledescription'];
    $$('*', page).forEach((n) => strip.forEach((a) => n.removeAttribute(a)));
    $$('.chart', page).forEach((n) => {
      n.removeAttribute('tabindex');
      n.setAttribute('role', 'img');
      n.setAttribute('aria-label', (n.getAttribute('aria-label') || '').replace(/ Use the left.*$/, ''));
      n.style.height = 'auto';
      const svg = n.querySelector('svg');
      if (svg) { svg.removeAttribute('width'); svg.removeAttribute('height'); svg.setAttribute('style', 'width:100%;height:auto'); }
    });
    const [tokens, styles] = await cssText();
    const mode = document.documentElement.getAttribute('data-color-mode');
    return `<!doctype html>
<html lang="en" data-color-mode="${mode}" data-theme="light:light dark:dark spacing:spacing typography:typography shape:shape">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title)} - dashboard snapshot</title>
<!--
  Dashboard snapshot from the ADS dashboard kit, ${new Date().toISOString()}.
  Plain HTML and CSS, no JavaScript. Every style value is an Atlassian Design
  System token (--ds-*). data-ads attributes name the ADS component each
  element mirrors. Tokens: ${KIT.tokens}. Icons: ${KIT.icons}.
  All numbers are sample data.
  For dark mode, set data-color-mode="dark" on the html element.
-->
<style>
${tokens}
</style>
<style>
${styles}
</style>
</head>
<body>
${page.outerHTML}
</body>
</html>
`;
  }

  function fileName(ext) {
    const slug = (dash().title || 'dashboard').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dashboard';
    return `adgdash-${slug}-${new Date().toISOString().slice(0, 10)}.${ext}`;
  }
  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function exportHTML() {
    try {
      const html = await snapshotHTML();
      const name = fileName('html');
      download(name, html, 'text/html');
      flag('Snapshot downloaded', { desc: name });
    } catch (e) {
      flag('Couldn’t read the page styles', { tone: 'error', desc: 'Open this page from its web address, not a saved copy, and try again.' });
    }
  }
  async function copyHTML() {
    try {
      const html = await snapshotHTML();
      await navigator.clipboard.writeText(html);
      flag('HTML copied', { desc: `${Math.round(html.length / 1024)} KB is on your clipboard.` });
    } catch (e) {
      flag('Couldn’t copy', { tone: 'error', desc: 'The browser blocked the clipboard. Use Download HTML snapshot instead.' });
    }
  }
  function exportJSON() {
    const name = fileName('json');
    download(name, specJSON(), 'application/json');
    flag('Layout spec downloaded', { desc: name });
  }

  function sampleFor(p) {
    const d = DATASETS[p.data].build(S.filters);
    if (p.type === 'trend') {
      return { fmt: d.fmt, unit: d.unit, interval: d.weekly ? 'week' : 'day', x: d.x.map((x) => x.toISOString().slice(0, 10)), series: d.series.map((s) => ({ name: s.name, colorToken: CAT[s.color], points: s.points })) };
    }
    if (p.type === 'table') {
      return { columns: d.columns, defaultSort: d.sort, rows: d.rows.map((r) => ({ title: r.title, space: r.space, owner: r.owner, days: r.days, status: STATUS[r.status][0], views: r.views })) };
    }
    if (p.type === 'metric') {
      return { value: Math.round(d.value * 10) / 10, previous: Math.round(d.prev * 10) / 10, format: d.fmt, unit: d.unit || null, goodDirection: d.good, comparison: d.compare };
    }
    return d;
  }

  function specJSON() {
    const d = dash();
    return JSON.stringify({
      schema: 'adgdash/1',
      generated: new Date().toISOString(),
      note: 'All values are sample data. Replace each panel’s data source before building the page.',
      designSystem: {
        tokens: KIT.tokens,
        icons: KIT.icons,
        htmlAttributes: { 'data-color-mode': 'light or dark', 'data-theme': 'light:light dark:dark spacing:spacing typography:typography shape:shape' },
      },
      page: {
        title: d.title,
        components: ['PageHeader', 'Breadcrumbs', 'Heading (large)', 'Lozenge', 'Tabs', 'Select', 'Button (subtle)'],
        dashboards: S.dashboards.map((x) => x.title),
        filters: [
          { id: 'period', label: 'Period', component: 'Select', options: PERIODS.map((x) => x.name), value: period(S.filters.period).name },
          { id: 'space', label: 'Space', component: 'Select', options: SPACES.map((x) => x.name), value: space(S.filters.space).name },
        ],
      },
      grid: {
        columns: 12,
        gap: 'var(--ds-space-200)',
        responsive: { desktop: '1200px and wider: spans as set', tablet: '768 to 1199px: quarter and third become half, two-thirds becomes full', phone: 'under 768px: every panel is full width' },
      },
      panelContainer: { component: 'Box', background: 'var(--ds-surface)', border: 'var(--ds-border-width) solid var(--ds-border)', radius: 'var(--ds-radius-large)', padding: 'var(--ds-space-200)' },
      panels: d.panels.map((p, i) => Object.assign({
        order: i + 1,
        type: p.type,
        typeName: TYPES[p.type].name,
        title: p.title,
        span: p.span,
        width: (SPANS.find((s) => s[0] === p.span) || [0, ''])[1],
        dataSource: p.data,
        adsComponents: TYPES[p.type].ads,
        states: { loading: 'Skeleton', empty: 'EmptyState', error: 'SectionMessage (error) with a Try again button' },
        previewState: p.state || 'normal',
      }, p.type === 'message' ? { text: p.body || '' } : { sampleData: sampleFor(p) })),
    }, null, 2);
  }

  /* ---------- Events ---------- */
  app.addEventListener('click', (e) => {
    const m = e.target.closest('[data-menu]');
    if (m) {
      if (menu && menu.trigger === m) { closeMenu(false); return; }
      openMenu(m, menuItems(m.dataset.menu, m));
      return;
    }
    const a = e.target.closest('[data-act]');
    if (!a) return;
    const pid = a.dataset.pid;
    switch (a.dataset.act) {
      case 'noop':
        e.preventDefault();
        break;
      case 'edit':
        editing = true;
        pendingFocus = '[data-act="add-panel"]';
        render();
        break;
      case 'done':
        editing = false;
        pendingFocus = '[data-act="edit"]';
        render();
        flag('Layout saved', { desc: 'It’s kept in this browser.' });
        break;
      case 'tab':
        S.active = a.dataset.id;
        save();
        pendingFocus = `#tab-${S.active}`;
        render();
        break;
      case 'add-dash': {
        const d = { id: uid(), title: 'Untitled dashboard', panels: [P('message', 'note', 12, { title: 'New dashboard', body: 'Choose Add panel to start building this dashboard.' })] };
        S.dashboards.push(d);
        S.active = d.id;
        save();
        pendingFocus = '#dash-title';
        render();
        break;
      }
      case 'delete-dash':
        if (S.dashboards.length > 1 && window.confirm(`Delete the “${dash().title}” dashboard? This can’t be undone.`)) {
          S.dashboards = S.dashboards.filter((d) => d.id !== S.active);
          S.active = S.dashboards[0].id;
          save();
          render();
        }
        break;
      case 'reset':
        if (window.confirm('Reset every dashboard to the original template? Your changes will be lost.')) {
          S = seed();
          VIEW.clear();
          save();
          render();
          flag('Reset to the template');
        }
        break;
      case 'add-panel':
        openPanelDialog(null, a);
        break;
      case 'reset-filters':
        S.filters = Object.assign({}, DEFAULT_FILTERS);
        VIEW.forEach((v) => { v.page = 1; });
        save();
        pendingFocus = '#f-period';
        render();
        break;
      case 'as-table': {
        const v = view(pid);
        v.asTable = !v.asTable;
        pendingFocus = `[data-act="as-table"][data-pid="${pid}"]`;
        render();
        break;
      }
      case 'sort': {
        const v = view(pid);
        const cur = v.sort || DATA.get(pid).sort;
        const key = a.dataset.key;
        v.sort = { key, dir: cur.key === key && cur.dir === 'asc' ? 'desc' : 'asc' };
        v.page = 1;
        pendingFocus = `[data-act="sort"][data-pid="${pid}"][data-key="${key}"]`;
        render();
        break;
      }
      case 'page':
        view(pid).page = +a.dataset.page;
        pendingFocus = `[data-act="page"][data-pid="${pid}"][aria-current="page"]`;
        render();
        break;
      case 'retry': {
        const p = findPanel(pid);
        if (!p) break;
        p.state = 'loading';
        render();
        setTimeout(() => { p.state = 'normal'; save(); render(); }, 700);
        break;
      }
      default:
        break;
    }
  });

  app.addEventListener('change', (e) => {
    const f = e.target.closest('[data-filter]');
    if (!f) return;
    const key = f.dataset.filter;
    S.filters[key] = f.value;
    VIEW.forEach((v) => { v.page = 1; });
    save();
    loading = true;
    pendingFocus = `[data-filter="${key}"]`;
    render();
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => {
      loading = false;
      pendingFocus = `[data-filter="${key}"]`;
      render();
    }, 400);
  });

  app.addEventListener('input', (e) => {
    const t = e.target;
    const k = t.dataset && t.dataset.input;
    if (!k) return;
    if (k === 'dash-title') {
      dash().title = t.value;
      const tab = $(`#tab-${dash().id}`);
      if (tab) tab.textContent = t.value || 'Untitled dashboard';
    } else {
      const p = findPanel(t.dataset.pid);
      if (!p) return;
      if (k === 'panel-title') p.title = t.value;
      if (k === 'panel-body') {
        p.body = t.value;
        const body = t.closest('.panel').querySelector('.sm-body');
        if (body) body.textContent = t.value;
      }
    }
    save();
  });

  app.addEventListener('keydown', (e) => {
    const t = e.target.closest && e.target.closest('[role="tab"]');
    if (!t) return;
    const tabs = $$('[role="tab"]', app);
    const i = tabs.indexOf(t);
    const go = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!(e.key in go)) return;
    e.preventDefault();
    S.active = tabs[go[e.key]].dataset.id;
    save();
    pendingFocus = `#tab-${S.active}`;
    if (document.activeElement) document.activeElement.blur();
    render();
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu) closeMenu(true); });

  // Drag and drop (mouse). Keyboard and touch use each panel's menu instead.
  let dragId = null;
  let dropAt = null;
  const clearDrop = () => $$('.drop-before, .drop-after', app).forEach((n) => n.classList.remove('drop-before', 'drop-after', 'drop-y'));
  function endDrag() {
    clearDrop();
    $$('.panel[draggable]', app).forEach((n) => { n.removeAttribute('draggable'); n.classList.remove('is-dragging'); });
    dragId = null;
    dropAt = null;
  }
  app.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('.drag-handle');
    if (h) h.closest('.panel').setAttribute('draggable', 'true');
  });
  app.addEventListener('pointerup', () => { if (!dragId) $$('.panel[draggable]', app).forEach((n) => n.removeAttribute('draggable')); });
  app.addEventListener('dragstart', (e) => {
    const panel = e.target.closest && e.target.closest('.panel');
    if (!editing || !panel || panel.getAttribute('draggable') !== 'true') return;
    dragId = panel.dataset.pid;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragId);
    requestAnimationFrame(() => panel.classList.add('is-dragging'));
  });
  app.addEventListener('dragover', (e) => {
    if (!dragId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const t = e.target.closest('.panel');
    if (!t) return;
    clearDrop();
    if (t.dataset.pid === dragId) { dropAt = null; return; }
    const r = t.getBoundingClientRect();
    const yAxis = t.dataset.span === '12' || r.width > app.clientWidth * 0.75;
    const after = yAxis ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
    t.classList.add(after ? 'drop-after' : 'drop-before');
    if (yAxis) t.classList.add('drop-y');
    dropAt = { id: t.dataset.pid, after };
  });
  app.addEventListener('drop', (e) => {
    if (!dragId) return;
    e.preventDefault();
    const id = dragId;
    const target = dropAt;
    endDrag();
    if (target) movePanelTo(id, target.id, target.after);
  });
  app.addEventListener('dragend', endDrag);

  /* ---------- Start ---------- */
  applyTheme();
  render();
  let lastWidth = app.clientWidth;
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      if (app.clientWidth !== lastWidth) { lastWidth = app.clientWidth; requestAnimationFrame(drawCharts); }
    }).observe(app);
  }
})();
