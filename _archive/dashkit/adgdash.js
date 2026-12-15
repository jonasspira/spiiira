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

  // Up to one decimal place, so typed values like 4.5 keep their decimal.
  const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  function fmtNum(v, short) {
    const a = Math.abs(v);
    if (short && a >= 10000) return (v / 1000).toFixed(a >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k';
    if (short && a >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return nf.format(v);
  }
  const fmtVal = (v, fmt, short) => (fmt === 'pct' ? `${nf.format(v)}%` : fmtNum(v, short));
  const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  const fmtDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const withUnit = (n, unit) => (unit ? `${n} ${unit}` : String(n));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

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
  const space = (id) => SPACES.find((s) => s.id === id) || SPACES[0];
  const period = (id) => PERIODS.find((p) => p.id === id) || PERIODS[1];
  // The filter bar. Its names and choices can be renamed for show (S.filterBar);
  // S.pick holds the chosen position in each. Sample panels map each position
  // to a sample period and space, so they still react to a renamed filter.
  // Panels with your own data ignore the filters.
  const ORIGINAL_FILTERS = [
    { label: 'Period', options: PERIODS.map((p) => p.name) },
    { label: 'Space', options: SPACES.map((s) => s.name) },
  ];
  const filterDefs = () => S.filterBar || ORIGINAL_FILTERS;
  const defaultPick = () => (S.filterBar ? [0, 0] : [1, 0]);
  const filtersAtDefault = () => defaultPick().every((v, i) => S.pick[i] === v);
  const sampleFilters = () => ({ period: PERIODS[S.pick[0] % PERIODS.length].id, space: SPACES[S.pick[1] % SPACES.length].id });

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
          const value = Math.round(clamp(o.base + (f.space === 'all' ? 0 : (r() - 0.5) * o.spread), 1, 99));
          const prev = Math.round(clamp(value - (r() - 0.35) * o.move, 1, 99));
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
          labels: x.map(fmtDay), xTitle: weekly ? 'Week of' : 'Date', tipPrefix: weekly ? 'Week of ' : '',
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

  // Rovo summary: an AI takeaway written from the other sample datasets, so it
  // follows the filters. Rovo voice: the answer first, then the detail, no filler.
  const rovoSummary = {
    type: 'rovo', label: 'Dashboard summary',
    build(f) {
      const p = period(f.period);
      const where = f.space === 'all' ? 'All spaces' : space(f.space).name;
      const success = DATASETS.searchSuccess.build(f);
      const fresh = DATASETS.fresh.build(f);
      const zero = DATASETS.zeroResult.build(f);
      const queue = DATASETS.reviewQueue.build(f);
      const gaps = DATASETS.gapTerms.build(f).items;
      const overdue = queue.rows.filter((r) => r.status === 'overdue');
      const rose = success.value >= success.prev;
      const pts = Math.round(Math.abs(success.value - success.prev));
      const late = overdue.length ? `${overdue.length} ${overdue.length === 1 ? 'article is' : 'articles are'} overdue for review` : 'no articles are overdue for review';
      const move = pts ? `${rose ? 'rose' : 'fell'} ${pts} ${pts === 1 ? 'point' : 'points'} to` : 'held at';
      const lead = `Search success ${move} ${Math.round(success.value)}%, ${rose === !!overdue.length ? 'but' : 'and'} ${late}.`;
      const points = [];
      const short = Math.round(85 - fresh.value);
      points.push(short > 0
        ? `Review coverage is ${Math.round(fresh.value)}%, ${short} ${short === 1 ? 'point' : 'points'} short of the 85% target.`
        : `Review coverage is ${Math.round(fresh.value)}%, above the 85% target.`);
      points.push(gaps.length
        ? `“${gaps[0].label}” is the top search with no results (${fmtNum(gaps[0].value)} searches). An article on it would close the biggest gap.`
        : `${fmtNum(zero.value)} searches found nothing, and no single term stands out.`);
      const oldest = queue.rows.slice().sort((a, b) => b.days - a.days)[0];
      if (oldest) points.push(`“${oldest.title}” has gone longest without a review (${oldest.days} days). ${oldest.owner} owns it.`);
      return {
        lead, points,
        sources: [
          { name: 'Search analytics', icon: 'search', meta: `${p.name} · ${where} · ${fmtNum(zero.value)} searches with no results` },
          { name: 'Review queue', icon: 'book-with-bookmark', meta: `${queue.rows.length} published articles · ${where}` },
          { name: 'Content health report', icon: 'chart-bar', meta: `Review coverage and ratings · ${p.name}` },
        ],
        prompts: [
          overdue.length ? 'Which overdue articles matter most?' : 'Which articles are due for review next?',
          gaps.length ? `Draft an outline for “${gaps[0].label}”` : 'Where do people search most?',
          `Why did search success ${rose ? 'rise' : 'fall'}?`,
        ],
      };
    },
  };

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
    rovoSummary,
    note: { type: 'message', label: 'Note', build: () => ({}) },
  };

  // What each number means, shown in the tooltip of the info button beside a
  // panel title. Editable per panel.
  const INFO = {
    articles: 'Pages published in knowledge spaces, counted at the end of the period. Drafts and archived pages are left out.',
    overdue: 'Published articles whose review date has passed and nobody has confirmed them since.',
    contributors: 'People who created or edited at least one published article in the period.',
    views: 'Times a published article was opened. Repeat views by the same person count once a day.',
    zeroResult: 'Searches in knowledge spaces that returned no results.',
    fresh: 'Share of published articles that an owner confirmed as accurate in the last 90 days.',
    searchSuccess: 'Share of searches where the person opened a result within 30 seconds.',
    helpful: 'Share of article ratings marked Helpful. Articles with no ratings are left out.',
    searches: 'Every search in knowledge spaces, and the searches among them that returned nothing.',
    viewsTrend: 'Times a published article was opened, per day or per week.',
    successTrend: 'Share of searches where the person opened a result within 30 seconds, per day or per week.',
    staleBySpace: 'Published articles that are overdue or due for review in the next 30 days.',
    byType: 'Published articles, grouped by the content type set on each page.',
    reviewQueue: 'Published articles with their last review date, overdue first.',
    gapTerms: 'The most frequent searches that returned no results. Each one is a candidate for a new article.',
    reviewCoverage: 'Share of published articles reviewed in the last 90 days, against the team target.',
    searchGoal: 'Share of searches that end with a click on a result, against the team target.',
    rovoSummary: 'Written by a Rovo skill from the numbers on this dashboard. Check the sources before acting on it.',
  };

  /* ---------- Your own data ---------- */
  // A panel whose data is 'custom' keeps what was typed in p.custom, as text,
  // so the dialog shows it again exactly as typed. ownRead() turns it into the
  // same shape the sample datasets build. Rows can be pasted from a
  // spreadsheet (tabs) or typed with commas; "double quotes" keep a comma
  // inside a cell. It stays in this browser and goes into the exports.
  function splitLine(line) {
    let out;
    if (line.indexOf('\t') > -1) out = line.split('\t').map((c) => c.trim());
    else {
      out = [];
      let cur = '';
      let quoted = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (quoted) {
          if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') quoted = false; else cur += ch;
        } else if (ch === '"' && !cur.trim()) { quoted = true; cur = ''; } else if (ch === ',') { out.push(cur.trim()); cur = ''; } else cur += ch;
      }
      out.push(cur.trim());
    }
    while (out.length > 1 && out[out.length - 1] === '') out.pop();
    return out;
  }
  const parseGrid = (text) => String(text || '').split(/\r?\n/).filter((l) => l.trim()).map(splitLine);
  const linesOf = (text) => String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const gridText = (rows) => rows.map((r) => r.map((c) => { const s = String(c == null ? '' : c); return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(', ')).join('\n');
  function toNum(s) {
    const t = String(s == null ? '' : s).replace(/[\s,$€£%]/g, '').replace('−', '-');
    return t === '' ? NaN : Number(t);
  }
  const isNum = (s) => Number.isFinite(toNum(s));

  // Status words get a lozenge colour from what they say.
  const TONES = [
    ['danger', /overdue|\blate\b|blocked|off.?track|fail|error|critical|missing|stale|expired|broken|incomplete/i],
    ['warning', /due soon|at risk|pending|waiting|delayed|needs|attention|warning/i],
    ['success', /done|current|on.?track|complete|\bok\b|approved|published|healthy|resolved|\blive\b|reviewed|passed/i],
    ['information', /review|in progress|active|draft|\bopen\b|planned|scheduled/i],
    ['discovery', /\bnew\b|idea|proposed|beta|experiment/i],
  ];
  const TONE_ORDER = ['danger', 'warning', 'information', 'discovery', 'neutral', 'success'];
  const TONE_RULE = 'Lozenge appearance comes from the text: danger for words like overdue, late or blocked; warning for due soon, at risk or pending; success for done, current or on track; information for in review, in progress or draft; discovery for new or proposed; neutral otherwise.';
  const toneFor = (v) => { const t = TONES.find((x) => x[1].test(String(v || ''))); return t ? t[0] : 'neutral'; };
  const toneRank = (v) => TONE_ORDER.indexOf(toneFor(v));

  // The fields "Your own data" shows for each panel type. An array is a row of
  // fields side by side.
  const OWN = {
    metric: [
      [{ k: 'value', label: 'Value', ph: '1,284' }, { k: 'unit', label: 'Unit', ph: 'articles', help: 'Type % for a percentage.' }],
      [{ k: 'prev', label: 'Previous value', ph: '1,210', help: 'Optional. Shows the change.' }, { k: 'good', label: 'Better when it goes', kind: 'select', options: [['up', 'Up'], ['down', 'Down']] }],
      { k: 'compare', label: 'Compared with', ph: 'vs last month' },
    ],
    trend: [
      { k: 'labels', label: 'Labels along the bottom', kind: 'area', rows: 2, ph: 'Jan, Feb, Mar, Apr', help: 'Separate them with commas, or paste a row or column from a spreadsheet.' },
      { k: 'lines', label: 'Lines', kind: 'area', rows: 4, ph: 'Searches, 620, 640, 610, 700\nNo results, 64, 60, 58, 51', help: 'One line per row: its name, then one number for each label. Up to 4 lines.' },
      [{ k: 'unit', label: 'Unit', ph: 'searches', help: 'Type % for percentages.' }, { k: 'desc', label: 'Subtitle', ph: 'Last 4 months, monthly' }],
    ],
    bar: [
      { k: 'rows', label: 'Bars', kind: 'area', rows: 5, ph: 'Engineering, 88\nSupport, 67\nProduct, 41', help: 'One per line, in the order to show them: a label, then its value. A first line of headings is optional.' },
      [{ k: 'unit', label: 'Unit', ph: 'articles' }, { k: 'desc', label: 'Subtitle', ph: 'By space' }],
    ],
    list: [
      { k: 'rows', label: 'Items', kind: 'area', rows: 5, ph: 'parental leave policy, 48\nstaging access, 41', help: 'One per line, top first: a label, then a number (optional).' },
      [{ k: 'unit', label: 'Unit', ph: 'searches' }, { k: 'action', label: 'Button text', ph: 'Create article', help: 'Leave empty for no button.' }],
      { k: 'desc', label: 'Subtitle', ph: 'Last 30 days, most searched first' },
    ],
    table: [
      { k: 'grid', label: 'Table', kind: 'area', rows: 7, ph: 'Article, Owner, Status, Views\nExpense policy, Priya Nair, Overdue, 412', help: 'Headings on the first line, then one row per line. Paste straight from a spreadsheet, or separate cells with commas.' },
      [{ k: 'status', label: 'Status column', kind: 'select', options: [['', 'None']], help: 'Shown as lozenges coloured by what they say, with a count of each above the table.' }, { k: 'noun', label: 'Each row is', ph: 'articles', help: 'Used in the count, like “24 articles”.' }],
      { k: 'link', label: 'Show the first column as links', kind: 'check' },
    ],
    progress: [
      [{ k: 'value', label: 'Current value (%)', ph: '72' }, { k: 'target', label: 'Target (%)', ph: '85' }],
      { k: 'note', label: 'What it measures', ph: 'of articles reviewed in the last 90 days' },
    ],
    rovo: [
      { k: 'lead', label: 'Takeaway', kind: 'area', rows: 2, help: 'The answer first, in one or two sentences.' },
      { k: 'points', label: 'Points', kind: 'area', rows: 3, help: 'One per line.' },
      { k: 'sources', label: 'Sources', kind: 'area', rows: 3, ph: 'Search analytics, Last 30 days · All spaces', help: 'One per line: a name, then a comma and details.' },
      { k: 'prompts', label: 'Follow-up questions', kind: 'area', rows: 3, help: 'One per line, up to 3.' },
    ],
  };
  const ownKeys = (type) => [].concat.apply([], OWN[type] || []).map((f) => f.k);

  // Reads typed fields. Returns { data } plus a "Reads as" note, or a problem
  // and the field it belongs to. data is always usable, even with a problem.
  function ownRead(type, c) {
    c = c || {};
    const str = (k) => String(c[k] == null ? '' : c[k]).trim();
    const bad = (field, problem, data) => ({ data, problem, field });
    if (type === 'metric') {
      const value = toNum(c.value);
      const prev = toNum(c.prev);
      const pct = str('unit') === '%' || /%/.test(str('value'));
      const data = { value: Number.isFinite(value) ? value : 0, prev: Number.isFinite(prev) ? prev : null, fmt: pct ? 'pct' : 'number', unit: pct ? '' : str('unit'), good: c.good === 'down' ? 'down' : 'up', compare: str('compare') };
      if (!Number.isFinite(value)) return bad('value', 'Type a number for the value.', data);
      if (str('prev') && data.prev == null) return bad('prev', 'The previous value isn’t a number. Leave it empty to show no change.', data);
      return { data, note: `Reads as ${withUnit(fmtVal(data.value, data.fmt), data.unit)}${data.prev != null ? `, against ${fmtVal(data.prev, data.fmt)} before` : ''}.` };
    }
    if (type === 'trend') {
      const labels = [].concat.apply([], parseGrid(c.labels)).filter(Boolean);
      const rows = parseGrid(c.lines);
      const n = labels.length;
      let problem = '';
      const series = rows.slice(0, 4).map((r, i) => {
        const named = !isNum(r[0]);
        const name = named ? r[0] || `Line ${i + 1}` : `Line ${i + 1}`;
        const cells = named ? r.slice(1) : r;
        const wrong = cells.find((x) => !isNum(x));
        if (!problem && n && cells.length !== n) problem = `“${name}” has ${plural(cells.length, 'number')}, but there ${n === 1 ? 'is 1 label' : `are ${n} labels`}.`;
        if (!problem && wrong !== undefined) problem = `“${name}” has something that isn’t a number: “${wrong}”.`;
        return { name, color: i, points: labels.map((_, k) => { const v = toNum(cells[k]); return Number.isFinite(v) ? v : 0; }) };
      });
      const pct = str('unit') === '%' || rows.some((r) => r.slice(1).some((x) => /%/.test(x)));
      const data = { labels, xTitle: 'Label', tipPrefix: '', fmt: pct ? 'pct' : 'number', unit: pct ? '' : str('unit'), desc: str('desc'), series };
      if (!n) return bad('labels', 'Type the labels along the bottom.', data);
      if (!rows.length) return bad('lines', 'Add at least one line: a name, then its numbers.', data);
      if (rows.length > 4) return bad('lines', `Up to 4 lines fit on one chart; there are ${rows.length}.`, data);
      if (problem) return bad('lines', problem, data);
      return { data, note: `Reads as ${plural(series.length, 'line')} across ${plural(n, 'label')}.` };
    }
    if (type === 'bar' || type === 'list') {
      let rows = parseGrid(c.rows);
      let dim = 'Category';
      let valueTitle = '';
      if (rows.length > 1 && rows[0][1] && !isNum(rows[0][1]) && isNum(rows[1][1])) { dim = rows[0][0] || dim; valueTitle = rows[0][1]; rows = rows.slice(1); }
      const items = rows.map((r) => ({ label: r[0] || '', raw: r[1] || '', value: toNum(r[1]) }));
      const unit = str('unit');
      const data = {
        items: items.map((it) => ({ label: it.label, value: Number.isFinite(it.value) ? it.value : type === 'bar' ? 0 : null })),
        unit, desc: str('desc'), dim, valueTitle: valueTitle || (unit ? cap(unit) : 'Value'), sorted: false, action: str('action'),
      };
      if (!items.length) return bad('rows', type === 'bar' ? 'Add at least one bar: a label, then its value.' : 'Add at least one item.', data);
      const wrong = items.find((it) => (type === 'bar' || it.raw) && !Number.isFinite(it.value));
      if (wrong) return bad('rows', `“${wrong.label}” needs a number after the comma${wrong.raw ? `, not “${wrong.raw}”` : ''}.`, data);
      return { data, note: `Reads as ${plural(items.length, type === 'bar' ? 'bar' : 'item')}${valueTitle ? `, with the headings “${dim}” and “${valueTitle}”` : ''}.` };
    }
    if (type === 'table') {
      const rows = parseGrid(c.grid);
      const head = rows[0] || [];
      const body = rows.slice(1);
      const statusAt = str('status') ? head.indexOf(str('status')) : -1;
      const columns = head.map((h, i) => {
        const vals = body.map((r) => r[i]).filter((x) => x != null && x !== '');
        const num = i !== statusAt && vals.length > 0 && vals.every(isNum);
        return { key: 'c' + i, label: h || `Column ${i + 1}`, kind: i === statusAt ? 'tag' : i === 0 && c.link ? 'link' : num ? 'num' : 'text', num };
      });
      const data = {
        columns, sort: null, noun: str('noun') || 'rows', desc: '',
        rows: body.map((r) => { const o = {}; columns.forEach((col, i) => { o[col.key] = r[i] == null ? '' : r[i]; }); return o; }),
      };
      if (!head.length) return bad('grid', 'Type the column headings on the first line.', data);
      const extra = body.findIndex((r) => r.length > head.length);
      return { data, note: `Reads as ${plural(columns.length, 'column')} and ${plural(body.length, 'row')}${statusAt > -1 ? `, with “${head[statusAt]}” as lozenges` : ''}.${extra > -1 ? ` Row ${extra + 1} has more cells than headings; the extra ones are left out.` : ''}${body.length ? '' : ' With no rows, the panel shows its empty state.'}` };
    }
    if (type === 'progress') {
      const value = toNum(c.value);
      const target = toNum(c.target);
      const data = { value: Number.isFinite(value) ? value : 0, target: Number.isFinite(target) ? target : 100, note: str('note') };
      if (!Number.isFinite(value)) return bad('value', 'Type a number for the current value.', data);
      if (!Number.isFinite(target)) return bad('target', 'Type a number for the target.', data);
      return { data, note: `Reads as ${fmtVal(data.value, 'pct')} against a target of ${fmtVal(data.target, 'pct')}.` };
    }
    if (type === 'rovo') {
      const data = {
        lead: str('lead'),
        points: linesOf(c.points),
        sources: linesOf(c.sources).map((l) => { const i = l.indexOf(','); return { name: (i > -1 ? l.slice(0, i) : l).trim(), icon: 'page', meta: i > -1 ? l.slice(i + 1).trim() : '' }; }),
        prompts: linesOf(c.prompts).slice(0, 3),
      };
      if (!data.lead && !data.points.length) return bad('lead', 'Write the takeaway, or at least one point.', data);
      return { data, note: `Reads as a takeaway${data.points.length ? ` and ${plural(data.points.length, 'point')}` : ''}, ${plural(data.sources.length, 'source')} and ${plural(data.prompts.length, 'follow-up question')}.` };
    }
    return { data: {} };
  }

  // Fills "Your own data" from a sample, so there is something to edit.
  function ownFrom(type, d) {
    const raw = (v) => String(Math.round(v * 10) / 10);
    if (type === 'metric') return { value: fmtVal(d.value, d.fmt), unit: d.fmt === 'pct' ? '%' : d.unit || '', prev: d.prev == null ? '' : fmtVal(d.prev, d.fmt), good: d.good || 'up', compare: d.compare || '' };
    if (type === 'trend') return { labels: gridText([d.labels]), lines: gridText(d.series.map((s) => [s.name].concat(s.points.map(raw)))), unit: d.fmt === 'pct' ? '%' : d.unit || '', desc: d.desc || '' };
    if (type === 'bar' || type === 'list') return { rows: gridText(d.items.map((it) => [it.label, it.value == null ? '' : raw(it.value)])), unit: d.unit || '', desc: d.desc || '', action: d.action || '' };
    if (type === 'table') {
      const st = d.columns.find((c) => c.kind === 'status' || c.kind === 'tag');
      const show = (r, c) => (c.kind === 'status' ? STATUS[r[c.key]][0] : c.kind === 'days' ? `${r[c.key]} days ago` : r[c.key]);
      return { grid: gridText([d.columns.map((c) => c.label)].concat(d.rows.map((r) => d.columns.map((c) => show(r, c))))), status: st ? st.label : '', noun: d.noun || '', link: !!(d.columns[0] && d.columns[0].kind === 'link') };
    }
    if (type === 'progress') return { value: raw(d.value), target: raw(d.target), note: d.note || '' };
    if (type === 'rovo') return { lead: d.lead, points: d.points.join('\n'), sources: d.sources.map((s) => (s.meta ? `${s.name}, ${s.meta}` : s.name)).join('\n'), prompts: d.prompts.join('\n') };
    return {};
  }

  // The data a panel shows: what was typed, or the sample for the filters.
  const buildData = (p) => (p.data === 'custom' ? ownRead(p.type, p.custom).data : DATASETS[p.data].build(sampleFilters()));

  /* ---------- Panel types and their ADS components ---------- */
  const TYPES = {
    metric: { name: 'Key number', icon: 'data-number', desc: 'One number with a comparison', span: 3, ads: ['Heading', 'MetricText', 'Icon (arrow-up, arrow-down)', 'Text'] },
    trend: { name: 'Line chart', icon: 'chart-trend', desc: 'How a number changes over time', span: 8, ads: ['Heading', 'Line chart in SVG using chart tokens (ADS has no chart component)', 'Tooltip pattern on surface-overlay', 'DynamicTable for the table view'] },
    bar: { name: 'Bar chart', icon: 'chart-bar', desc: 'Compare categories side by side', span: 6, ads: ['Heading', 'Horizontal bars in HTML using chart tokens', 'DynamicTable for the table view'] },
    table: { name: 'Table', icon: 'table', desc: 'Rows people act on, sortable', span: 12, ads: ['Heading', 'DynamicTable', 'Link', 'Avatar (small)', 'Lozenge', 'Pagination'] },
    list: { name: 'Ranked list', icon: 'list-bulleted', desc: 'Top items, each with an action', span: 4, ads: ['Heading', 'Badge', 'Button (default, compact)'] },
    progress: { name: 'Progress to target', icon: 'check-mark', desc: 'A value against a goal', span: 4, ads: ['Heading', 'MetricText (medium)', 'ProgressBar', 'Text'] },
    message: { name: 'Note', icon: 'status-information', desc: 'A message or explanation', span: 12, ads: ['SectionMessage (information)'] },
    rovo: { name: 'Rovo summary', icon: 'ai-sparkle', desc: 'AI takeaway with sources and follow-ups', span: 12, ads: ['Heading', 'Icon (ai-sparkle)', 'Tabs', 'Text', 'Link', 'Badge', 'Button (default) with Icon (ai-chat) for prompt starters', 'Textfield', 'Button (Rovo appearance, icon-only, arrow-up): one per panel', 'Button (subtle, icon-only) with Tooltip for feedback and copy', 'SkillTag (@atlassian/rovo-platform-ui-components, Atlassian only)', 'Generative border while generating (Atlassian only)', 'Skeleton'] },
  };
  const SPANS = [[3, 'Quarter'], [4, 'Third'], [6, 'Half'], [8, 'Two-thirds'], [12, 'Full width']];
  const STATES = [['normal', 'Normal'], ['loading', 'Loading'], ['empty', 'No results'], ['error', 'Error'], ['generating', 'Generating']];

  /* ---------- Panel extras: status lozenge, skills tag ---------- */
  const APPEARANCES = [
    ['neutral', 'Neutral'], ['success', 'Success'], ['warning', 'Warning'], ['danger', 'Danger'], ['information', 'Information'], ['discovery', 'Discovery'],
    ['gray', 'Gray'], ['red', 'Red'], ['orange', 'Orange'], ['yellow', 'Yellow'], ['lime', 'Lime'], ['green', 'Green'], ['teal', 'Teal'], ['blue', 'Blue'], ['purple', 'Purple'], ['magenta', 'Magenta'],
  ];
  const PANEL_STATUS = {
    ontrack: ['On track', 'success', 'status-success'],
    atrisk: ['At risk', 'warning', 'status-warning'],
    offtrack: ['Off track', 'danger', 'status-error'],
    inprogress: ['In progress', 'information', 'status-information'],
    new: ['New', 'discovery', 'status-discovery'],
  };
  // Rovo skill collections and their colours (public Rovo skills tag guidance).
  const SKILL_COLLECTIONS = [['neutral', 'Neutral'], ['teamwork', 'Teamwork (blue)'], ['software', 'Software (lime)'], ['strategy', 'Strategy (orange)'], ['service', 'Service (yellow)'], ['product', 'Product (purple)']];
  const SKILL_ICONS = [['book-with-bookmark', 'Book'], ['search', 'Search'], ['chart-bar', 'Chart'], ['ai-generative-text-summary', 'Summary'], ['lightbulb', 'Idea'], ['ai-agent', 'Agent']];
  const SKILLS = {
    content: { name: 'audit-content-health', collection: 'teamwork', icon: 'book-with-bookmark' },
    search: { name: 'analyze-search-gaps', collection: 'strategy', icon: 'search' },
    summary: { name: 'summarize-dashboard', collection: 'neutral', icon: 'ai-generative-text-summary' },
  };
  const SEARCH_DATA = ['searches', 'successTrend', 'zeroResult', 'searchSuccess', 'searchGoal', 'gapTerms'];
  const skillFor = (data) => Object.assign({}, data === 'rovoSummary' ? SKILLS.summary : SEARCH_DATA.indexOf(data) > -1 ? SKILLS.search : SKILLS.content);
  const defaultSkill = (type, data) => (type === 'metric' || type === 'message' ? null : skillFor(data));

  const P = (type, data, span, extra) => Object.assign({
    id: uid(), type, data, span, title: DATASETS[data].label, state: 'normal',
    info: type === 'message' ? '' : INFO[data] || '', status: type === 'progress' ? 'auto' : '', skill: defaultSkill(type, data),
  }, extra || {});
  function seed() {
    return {
      v: 2,
      active: 'overview',
      pick: [1, 0],
      filterBar: null,
      dashboards: [
        { id: 'overview', title: 'Overview', panels: [
          P('metric', 'articles', 3), P('metric', 'fresh', 3), P('metric', 'searchSuccess', 3), P('metric', 'zeroResult', 3),
          P('rovo', 'rovoSummary', 12, { title: 'Summary' }),
          P('trend', 'searches', 8), P('list', 'gapTerms', 4),
          P('table', 'reviewQueue', 12),
        ] },
        { id: 'health', title: 'Content health', panels: [
          P('metric', 'overdue', 3), P('metric', 'fresh', 3), P('metric', 'helpful', 3), P('metric', 'contributors', 3),
          P('bar', 'staleBySpace', 6), P('bar', 'byType', 6),
          P('progress', 'reviewCoverage', 4),
          P('message', 'note', 8, { title: 'About these dashboards', body: 'Every number here is sample data. To build your own, choose Edit layout, then Add panel (or a panel’s Edit panel), and set Data to Your own data. To hand a dashboard over, choose Export, then Download HTML snapshot or Download layout spec. The spec lists the ADS components and tokens each panel uses.' }),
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
        s.dashboards.forEach((d) => {
          d.panels = (d.panels || []).filter((p) => TYPES[p.type] && (p.data === 'custom' ? p.type !== 'message' && p.custom && typeof p.custom === 'object' : DATASETS[p.data]));
        });
        // Filters: older layouts saved sample ids in s.filters; now a position per filter.
        if (!Array.isArray(s.filterBar) || s.filterBar.length !== 2) s.filterBar = null;
        else s.filterBar = s.filterBar.map((f) => ({ label: String((f && f.label) || ''), options: ((f && f.options) || []).map(String) }));
        if (!Array.isArray(s.pick)) {
          const f = s.filters || {};
          const pi = PERIODS.findIndex((x) => x.id === f.period);
          s.pick = [pi < 0 ? 1 : pi, Math.max(0, SPACES.findIndex((x) => x.id === f.space))];
        }
        s.pick = [0, 1].map((i) => { const v = +s.pick[i] || 0; return v >= 0 && v < (s.filterBar || ORIGINAL_FILTERS)[i].options.length ? v : 0; });
        delete s.filters;
        if (!(s.v >= 2)) {
          // Layouts saved before version 2: add info text, status and skills,
          // and put the Rovo summary on the Overview after its key numbers.
          s.dashboards.forEach((d) => d.panels.forEach((p) => {
            if (p.info == null) p.info = p.type === 'message' ? '' : INFO[p.data] || '';
            if (p.status == null) p.status = p.type === 'progress' ? 'auto' : '';
            if (p.skill === undefined) p.skill = defaultSkill(p.type, p.data);
          }));
          const ov = s.dashboards.find((d) => d.id === 'overview');
          if (ov && !ov.panels.some((p) => p.type === 'rovo')) {
            let at = 0;
            while (at < ov.panels.length && ov.panels[at].type === 'metric') at++;
            ov.panels.splice(at, 0, P('rovo', 'rovoSummary', 12, { title: 'Summary' }));
          }
          s.v = 2;
        }
        return s;
      }
    } catch (e) { /* fall back to the template */ }
    return seed();
  }
  let S = load();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } };
  save(); // keeps an upgraded older layout, so the upgrade runs only once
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
    hideTip();
    DATA = new Map();
    d.panels.forEach((p) => DATA.set(p.id, buildData(p)));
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
      <footer class="page-footer" data-tool>Sample data, plus any numbers you type in, which stay in this browser. Styles use Atlassian Design System tokens (${KIT.tokens}) and icons (${KIT.icons}); the components are plain HTML and CSS that mirror ADS. Your layout is saved in this browser only.</footer>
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
        <div class="page-title-row">${title}${lozenge('Sample data', 'information')}</div>
        <div class="page-actions" data-tool>
          ${editing ? '' : `<button type="button" class="btn" data-act="edit">${icon('edit')}<span>Edit layout</span></button>`}
          <button type="button" class="btn" data-menu="export" aria-haspopup="menu" aria-expanded="false">${icon('download')}<span>Export</span>${icon('chevron-down')}</button>
          <button type="button" class="btn btn-icon" data-menu="theme" aria-haspopup="menu" aria-expanded="false" aria-label="Theme: ${themeName()}" data-tooltip="Theme">${icon('theme')}</button>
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
      <div class="section-message section-message-discovery" data-ads="SectionMessage (discovery)">${icon('customize')}<div class="sm-content"><p><strong>Editing layout.</strong> Choose Add panel, or Edit panel in a panel’s menu, to pick its type and data: a sample set, or Your own data to type or paste your numbers. Drag a panel by its handle to move it, and rename this dashboard above.</p></div></div>
      <div class="edit-actions">
        <button type="button" class="btn" data-act="add-panel">${icon('add')}<span>Add panel</span></button>
        <button type="button" class="btn" data-act="edit-filters">${icon('filter')}<span>Edit filters</span></button>
        <button type="button" class="btn btn-subtle" data-act="reset">${icon('undo')}<span>Reset all</span></button>
        ${S.dashboards.length > 1 ? `<button type="button" class="btn btn-subtle" data-act="delete-dash">${icon('delete')}<span>Delete dashboard</span></button>` : ''}
        <button type="button" class="btn btn-primary" data-act="done">Done</button>
      </div>
    </div>`;
  }

  function filterHTML() {
    // A filter with no name, or no choices, is hidden; with neither shown, so is the bar.
    const shown = filterDefs().map((f, i) => [f, i]).filter(([f]) => f.label && f.options.length);
    if (!shown.length) return '';
    const sel = ([f, i]) => `<div class="field"><label class="field-label" for="f-${i}">${esc(f.label)}</label><span class="select-wrap" data-ads="Select"><select id="f-${i}" class="select" data-filter="${i}">${f.options.map((o, k) => `<option value="${k}"${k === S.pick[i] ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>${icon('chevron-down')}</span></div>`;
    const own = dash().panels.some((p) => p.data === 'custom');
    const summary = shown.map(([f, i]) => f.options[S.pick[i]]).concat(own ? 'filters change sample panels only' : 'sample data').join(' · ');
    return `<div class="filter-bar" role="group" aria-label="Filters for every panel">
      ${shown.map(sel).join('')}
      <button type="button" class="btn btn-subtle" data-act="reset-filters"${filtersAtDefault() ? ' disabled' : ''}>Reset filters</button>
      <p class="filter-summary">${esc(summary)}</p>
    </div>`;
  }

  function isEmpty(type, d) {
    if (type === 'table') return !d.rows.length;
    if (type === 'list' || type === 'bar') return !d.items.length;
    if (type === 'trend') return !d.labels.length || !d.series.length;
    if (type === 'rovo') return !d.lead && !d.points.length;
    return false;
  }

  function panelHTML(p) {
    const data = DATA.get(p.id);
    let state = loading ? 'loading' : (p.state || 'normal');
    if (state === 'generating' && p.type !== 'rovo') state = 'loading';
    const v = view(p.id);
    const bare = p.type === 'message';
    let head = '';
    if (editing) {
      head = `<div class="panel-edit-head" data-tool>
        <button type="button" class="btn btn-subtle btn-icon btn-compact drag-handle" aria-label="Drag to move ${esc(p.title)}" data-tooltip="Drag to move">${icon('drag-handle-vertical')}</button>
        <label class="visually-hidden" for="pt-${p.id}">Panel title</label>
        <input id="pt-${p.id}" class="textfield textfield-compact" data-input="panel-title" data-pid="${p.id}" value="${esc(p.title)}" maxlength="80">
        <button type="button" class="btn btn-subtle btn-icon btn-compact" data-menu="panel" data-pid="${p.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ${esc(p.title)}" data-tooltip="Panel actions">${icon('show-more-horizontal')}</button>
      </div>`;
    } else if (!bare) {
      const desc = p.type === 'rovo' ? bylineHTML(p, state)
        : data && data.desc && state === 'normal' ? `<p class="panel-desc">${esc(data.desc)}</p>` : '';
      const toggle = (p.type === 'trend' || p.type === 'bar') && state === 'normal' && !isEmpty(p.type, data)
        ? `<button type="button" class="btn btn-subtle btn-compact" data-act="as-table" data-pid="${p.id}" aria-pressed="${v.asTable}">${icon('table')}<span>Table</span></button>` : '';
      const count = p.type === 'table' && state === 'normal' && data.rows.length ? `<span class="panel-desc">${data.rows.length} ${data.noun}</span>` : '';
      const mark = p.type === 'rovo' ? icon('ai-sparkle', 'rovo-sparkle') : '';
      const status = state === 'normal' ? statusHTML(statusOf(p, data)) : '';
      head = `<div class="panel-head"><div class="panel-heading"><div class="panel-title-row">${mark}<h2 class="panel-title" id="h-${p.id}" data-ads="Heading">${esc(p.title)}</h2>${status}${infoHTML(p)}</div>${desc}</div>${toggle}${count}</div>`;
    }
    let body;
    if (state === 'loading') body = skeletonHTML(p.type);
    else if (state === 'generating') body = generatingHTML(data);
    else if (state === 'error') body = errorHTML(p);
    else if (bare) body = RENDER.message(p);
    else if (state === 'empty' || isEmpty(p.type, data)) body = emptyHTML(p);
    else body = RENDER[p.type](p, data, v);
    if (editing && bare) {
      body += `<div class="field panel-text-edit" data-tool><label class="field-label" for="pb-${p.id}">Text</label><textarea id="pb-${p.id}" class="textfield textarea" data-input="panel-body" data-pid="${p.id}" rows="3">${esc(p.body || '')}</textarea></div>`;
    }
    const label = !editing && !bare ? `aria-labelledby="h-${p.id}"` : `aria-label="${esc(p.title)}"`;
    // Source line: the skill that makes the data (Rovo panels show it in the
    // byline instead) and where the real data comes from.
    const tag = p.skill && p.type !== 'rovo';
    const source = !bare && (tag || p.source)
      ? `<p class="panel-source"><span>Source</span>${tag ? skillTagHTML(p.skill) : ''}${p.source ? `<span class="source-text">${esc(p.source)}</span>` : ''}</p>` : '';
    return `<section class="panel${bare ? ' panel-bare' : ''}${state === 'generating' ? ' is-generating' : ''}" data-pid="${p.id}" data-type="${p.type}" data-span="${p.span}" data-ads="Box (panel)${state === 'generating' ? ' with generative border' : ''}" ${label}>${head}<div class="panel-body">${body}</div>${source}</section>`;
  }

  /* ---------- Lozenge, status, info button, skills tag ---------- */
  function lozenge(text, appearance, o) {
    o = o || {};
    const a = APPEARANCES.some((x) => x[0] === appearance) ? appearance : 'neutral';
    const metric = o.metric != null;
    const props = [a].concat(o.icon ? ['iconBefore'] : [], metric ? ['trailing metric'] : []);
    return `<span class="lozenge lozenge-${a}${metric ? ' lozenge-has-metric' : ''}" data-ads="Lozenge (${props.join(', ')})">${o.icon ? icon(o.icon) : ''}<span class="lozenge-text">${esc(text)}</span>${metric ? `<span class="badge" data-ads="Badge">${esc(o.metric)}</span>` : ''}</span>`;
  }

  // A panel's status lozenge: a preset, custom text, or (progress panels)
  // worked out from the target.
  function statusOf(p, data) {
    if (p.status === 'custom') return p.statusText ? [p.statusText, p.statusAppearance || 'neutral', ''] : null;
    if (p.status === 'auto') {
      if (p.type !== 'progress' || !data || data.target == null) return null;
      const gap = data.target - data.value;
      return PANEL_STATUS[gap <= 0 ? 'ontrack' : gap <= 5 ? 'atrisk' : 'offtrack'];
    }
    return PANEL_STATUS[p.status] || null;
  }
  const statusHTML = (s) => (s ? `<span class="panel-status">${lozenge(s[0], s[1], { icon: s[2] })}</span>` : '');

  function infoHTML(p) {
    if (!p.info) return '';
    return `<button type="button" class="btn btn-subtle btn-icon btn-compact info-btn" data-act="info" data-tooltip="${esc(p.info)}" aria-label="How ${esc(p.title)} is measured" aria-describedby="pi-${p.id}" data-ads="Button (subtle, icon-only) with Tooltip">${icon('information-circle')}</button><span class="visually-hidden" id="pi-${p.id}">${esc(p.info)}</span>`;
  }

  // Look-alike of the Atlassian-only SkillTag: a slanted chip whose coloured
  // slash shows the skill's collection.
  function skillTagHTML(s) {
    const col = SKILL_COLLECTIONS.some((c) => c[0] === s.collection) ? s.collection : 'neutral';
    return `<span class="skill-tag skill-${col}" data-ads="SkillTag (Atlassian only)">${icon(s.icon || 'ai-agent')}<span class="skill-label" data-tooltip-overflow>${esc(s.name || 'skill')}</span></span>`;
  }

  function bylineHTML(p, state) {
    const who = p.skill ? skillTagHTML(p.skill) : '<span>Rovo</span>';
    return state === 'generating'
      ? `<p class="panel-byline">Writing with ${who}</p>`
      : `<p class="panel-byline">Written by ${who} on ${fmtDay(TODAY)}</p>`;
  }

  const RENDER = {
    metric(p, d) {
      // No previous value (or a previous value of 0): the number and its label only.
      if (d.prev == null || (d.fmt !== 'pct' && !d.prev)) {
        return `<div class="metric" data-ads="MetricText">
        <p class="metric-value"><span class="metric-number">${fmtVal(d.value, d.fmt)}</span>${d.unit ? `<span class="metric-unit">${esc(d.unit)}</span>` : ''}</p>
        ${d.compare ? `<p class="metric-compare"><span>${esc(d.compare)}</span></p>` : ''}
      </div>`;
      }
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
      if (v.asTable) return simpleTable([d.dim, d.valueTitle || cap(d.unit || 'value'), 'Share'], d.items.map((it) => [it.label, fmtNum(it.value), `${Math.round((it.value / total) * 100)}%`]), [1, 2]);
      const max = Math.max(1, ...d.items.map((i) => i.value));
      const about = [p.title].concat(d.desc ? lc(d.desc) : [], d.sorted === false ? [] : 'largest first').join(', ');
      return `<ol class="bar-list" data-ads="Bar chart (chart tokens)" aria-label="${esc(about)}">${d.items.map((it) => `<li class="bar-row" data-tip="${esc(`${it.label}: ${withUnit(fmtNum(it.value), d.unit)}, ${Math.round((it.value / total) * 100)}% of total`)}"><span class="bar-label">${esc(it.label)}</span><span class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:${((Math.max(0, it.value) / max) * 100).toFixed(1)}%"></span></span><span class="bar-value">${fmtNum(it.value)}</span></li>`).join('')}</ol>`;
    },
    table(p, d, v) {
      // Typed tables start in the order they were typed (no sort) until a heading is clicked.
      const sort = v.sort || d.sort;
      const col = sort ? d.columns.find((c) => c.key === sort.key) || d.columns[0] : null;
      const rows = sort ? d.rows.slice().sort((a, b) => compare(a, b, col) * (sort.dir === 'asc' ? 1 : -1)) : d.rows;
      const size = p.span >= 8 ? 8 : 5;
      const pages = Math.max(1, Math.ceil(rows.length / size));
      const page = clamp(v.page, 1, pages);
      v.page = page;
      const slice = rows.slice((page - 1) * size, page * size);
      const th = d.columns.map((c) => {
        const active = !!col && c.key === col.key;
        const ariaSort = active ? ` aria-sort="${sort.dir === 'asc' ? 'ascending' : 'descending'}"` : '';
        return `<th scope="col"${c.num ? ' class="num"' : ''}${ariaSort}><button type="button" class="th-sort" data-act="sort" data-pid="${p.id}" data-key="${c.key}">${esc(c.label)}${icon(active && sort.dir === 'desc' ? 'sort-descending' : 'sort-ascending')}</button></th>`;
      }).join('');
      const tr = (r) => `<tr>${d.columns.map((c) => `<td${c.num ? ' class="num"' : ''}>${cell(r, c)}</td>`).join('')}</tr>`;
      // Status counts as lozenges with a trailing metric, above the table.
      const sc = statusCounts(d);
      const counts = sc.length
        ? `<ul class="status-summary" aria-label="${esc(cap(d.noun))} by status">${sc.map(([t, tone, n]) => `<li>${lozenge(t, tone, { metric: n })}</li>`).join('')}</ul>` : '';
      return `${counts}<div class="table-wrap" data-ads="DynamicTable" tabindex="0" role="region" aria-label="${esc(p.title)}"><table class="dtable"><caption class="visually-hidden">${esc(p.title)}${col ? `, sorted by ${esc(col.label)}, ${sort.dir === 'asc' ? 'ascending' : 'descending'}` : ''}</caption><thead><tr>${th}</tr></thead><tbody>${slice.map(tr).join('')}</tbody></table></div>${pages > 1 ? paginationHTML(p, page, pages) : ''}`;
    },
    list(p, d) {
      return `<ol class="rank-list">${d.items.map((it, i) => {
        const badge = it.value != null ? `<span class="badge" data-ads="Badge"><span class="visually-hidden">${esc(withUnit(fmtNum(it.value), d.unit))}</span><span aria-hidden="true">${fmtNum(it.value)}</span></span>` : '';
        const button = d.action ? `<button type="button" class="btn btn-compact" data-act="noop" data-ads="Button (default, compact)" aria-label="${esc(d.action)}: ${esc(it.label)}">${esc(d.action)}</button>` : '';
        return `<li class="rank-item"><span class="rank-num">${i + 1}</span><span class="rank-label" data-tooltip-overflow>${esc(it.label)}</span>${badge}${button}</li>`;
      }).join('')}</ol>`;
    },
    progress(p, d) {
      const reached = d.value >= d.target;
      const gap = Math.max(1, Math.round(d.target - d.value));
      return `<div class="progress-block">
        <p class="metric-value"><span class="metric-number metric-number-medium" data-ads="MetricText (medium)">${fmtVal(d.value, 'pct')}</span><span class="metric-unit">${esc(d.note)}</span></p>
        <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(d.value)}" aria-label="${esc(p.title)}" data-ads="ProgressBar${reached ? ' (success)' : ''}"><span class="progress-fill${reached ? ' is-success' : ''}" style="width:${clamp(d.value, 0, 100).toFixed(1)}%"></span><span class="progress-mark" style="left:${clamp(d.target, 0, 100)}%" data-tooltip="Target ${fmtVal(d.target, 'pct')}"></span></div>
        <p class="progress-note">${reached ? `Target of ${fmtVal(d.target, 'pct')} reached` : `Target ${fmtVal(d.target, 'pct')} · ${gap} ${gap === 1 ? 'point' : 'points'} to go`}</p>
      </div>`;
    },
    message(p) {
      return `<div class="section-message" data-ads="SectionMessage (information)">${icon('status-information')}<div class="sm-content"><h2 class="sm-title">${esc(p.title)}</h2><p class="sm-body">${esc(p.body || '')}</p></div></div>`;
    },
    // Rovo summary, laid out like the Atlassian AI answer card: Summary and
    // Sources tabs, prompt starters, one Rovo button, and the AI footer.
    rovo(p, d, v) {
      const tab = v.rovoTab === 'sources' ? 'sources' : 'summary';
      const tabs = [['summary', 'Summary', 'ai-generative-text-summary'], ['sources', 'Sources', 'link']];
      const tablist = `<div class="tablist rovo-tabs" role="tablist" aria-label="${esc(p.title)}" data-ads="Tabs">${tabs.map(([k, l, ic]) => `<button type="button" class="tab" role="tab" id="rt-${p.id}-${k}" aria-selected="${k === tab}" aria-controls="rp-${p.id}" tabindex="${k === tab ? 0 : -1}" data-act="rovo-tab" data-pid="${p.id}" data-tab="${k}">${icon(ic)}<span>${l}</span>${k === 'sources' ? `<span class="badge" data-ads="Badge">${d.sources.length}</span>` : ''}</button>`).join('')}</div>`;
      const main = tab === 'sources'
        ? (d.sources.length ? `<ul class="rovo-sources">${d.sources.map((s) => `<li class="rovo-source">${icon(s.icon)}<span><a class="link" href="#" data-act="noop" data-ads="Link">${esc(s.name)}</a>${s.meta ? `<span class="rovo-source-meta">${esc(s.meta)}</span>` : ''}</span></li>`).join('')}</ul>` : '<p class="rovo-source-meta">No sources listed.</p>')
        : `${d.lead ? `<p class="rovo-lead">${esc(d.lead)}</p>` : ''}${d.points.length ? `<ul class="rovo-points">${d.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
      const fb = (val, label, ic) => `<button type="button" class="btn btn-subtle btn-icon btn-compact" data-act="feedback" data-pid="${p.id}" data-value="${val}" aria-pressed="${v.feedback === val}" aria-label="${label}" data-tooltip="${label}">${icon(ic)}</button>`;
      return `<div class="rovo" data-ads="Rovo summary (Atlassian AI answer pattern)">
        ${tablist}
        <div class="rovo-grid">
          <div class="rovo-main" role="tabpanel" id="rp-${p.id}" aria-labelledby="rt-${p.id}-${tab}">${main}</div>
          <div class="rovo-side">
            <h3 class="rovo-side-title">Ask a follow-up</h3>
            <ul class="prompt-starters">${d.prompts.map((q) => `<li><button type="button" class="btn prompt-starter" data-act="rovo-starter" data-pid="${p.id}" data-prompt="${esc(q)}" data-ads="Button (default) with Icon (ai-chat)">${icon('ai-chat')}<span>${esc(q)}</span></button></li>`).join('')}</ul>
            <form class="prompt-box" data-pid="${p.id}" data-ads="Textfield with Button (Rovo appearance, icon-only)"><label class="visually-hidden" for="rq-${p.id}">Ask Rovo about this dashboard</label><input id="rq-${p.id}" class="textfield" data-input="rovo-q" data-pid="${p.id}" placeholder="Ask about this dashboard" value="${esc(v.q || '')}" autocomplete="off"><button type="submit" class="btn btn-rovo btn-icon" aria-label="Send" data-tooltip="Send">${icon('arrow-up')}</button></form>
          </div>
        </div>
        <div class="ai-footer"><p class="ai-note">${icon('information-circle')}<span>Uses AI. Verify results.</span></p><div class="ai-actions">${fb('up', 'Helpful', 'thumbs-up')}${fb('down', 'Not helpful', 'thumbs-down')}<button type="button" class="btn btn-subtle btn-icon btn-compact" data-act="copy-summary" data-pid="${p.id}" aria-label="Copy summary" data-tooltip="Copy summary">${icon('copy')}</button></div></div>
      </div>`;
    },
  };

  function compare(a, b, c) {
    if (c.kind === 'status') return (STATUS[a.status][2] - STATUS[b.status][2]) || (b.days - a.days);
    const x = a[c.key];
    const y = b[c.key];
    if (c.kind === 'tag') return (toneRank(x) - toneRank(y)) || String(x).localeCompare(String(y));
    if (c.kind === 'num') {
      const p = toNum(x);
      const q = toNum(y);
      return isNaN(p) ? (isNaN(q) ? 0 : 1) : isNaN(q) ? -1 : p - q;
    }
    return typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true });
  }

  // Lozenges with a count of each status, above a table: the sample statuses,
  // or the words in a typed table's status column (up to 8 different ones).
  function statusCounts(d) {
    const col = d.columns.find((c) => c.kind === 'status' || c.kind === 'tag');
    if (!col) return [];
    if (col.kind === 'status') return Object.keys(STATUS).map((k) => [STATUS[k][0], STATUS[k][1], d.rows.filter((r) => r.status === k).length]).filter((x) => x[2]);
    const m = new Map();
    d.rows.forEach((r) => { const t = String(r[col.key] || '').trim(); if (t) m.set(t, (m.get(t) || 0) + 1); });
    if (m.size > 8) return [];
    return Array.from(m, ([t, n]) => [t, toneFor(t), n]).sort((a, b) => TONE_ORDER.indexOf(a[1]) - TONE_ORDER.indexOf(b[1]));
  }

  function cell(r, c) {
    const v = r[c.key];
    if (v == null || v === '') return '';
    if (c.kind === 'tag') return lozenge(v, toneFor(v));
    if (c.kind === 'link') return `<a class="link" href="#" data-act="noop" data-ads="Link">${esc(v)}</a>`;
    if (c.kind === 'person') {
      const [bg, fg] = AVATAR[hash(v) % AVATAR.length];
      const initials = v.split(' ').map((w) => w[0]).join('').slice(0, 2);
      return `<span class="person"><span class="avatar" style="background:${bg};color:${fg}" aria-hidden="true" data-ads="Avatar (small)">${esc(initials)}</span>${esc(v)}</span>`;
    }
    if (c.kind === 'status') return lozenge(STATUS[v][0], STATUS[v][1]);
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
      <button type="button" class="page-btn" data-act="page" data-pid="${p.id}" data-page="${page - 1}" aria-label="Previous page" data-tooltip="Previous page"${page === 1 ? ' disabled' : ''}>${icon('chevron-left')}</button>
      ${nums.join('')}
      <button type="button" class="page-btn" data-act="page" data-pid="${p.id}" data-page="${page + 1}" aria-label="Next page" data-tooltip="Next page"${page === pages ? ' disabled' : ''}>${icon('chevron-right')}</button>
    </nav>`;
  }

  function simpleTable(head, rows, numCols) {
    const n = (i) => (numCols.indexOf(i) > -1 ? ' class="num"' : '');
    return `<div class="table-wrap table-scroll" data-ads="DynamicTable" tabindex="0" role="region" aria-label="Chart data as a table"><table class="dtable dtable-small"><thead><tr>${head.map((h, i) => `<th scope="col"${n(i)}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${n(i)}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function trendTable(d) {
    return simpleTable(
      [d.xTitle || 'Label'].concat(d.series.map((s) => s.name)),
      d.labels.map((l, i) => [l].concat(d.series.map((s) => fmtVal(s.points[i], d.fmt)))),
      d.series.map((_, i) => i + 1)
    );
  }

  function trendSummary(d) {
    return d.series.map((s) => {
      const a = s.points[0];
      const b = s.points[s.points.length - 1];
      const dir = b > a ? 'rose' : b < a ? 'fell' : 'held steady';
      return `${s.name} ${dir} from ${fmtVal(a, d.fmt)} to ${fmtVal(b, d.fmt)}`;
    }).join('; ') + (d.desc ? ` (${lc(d.desc)}).` : '.');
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
      rovo: s('70%', '1.25rem') + rows(3, '.75rem', ['92%', '84%', '60%']),
    }[type];
    return `<div class="skel-stack" aria-busy="true" data-ads="Skeleton"><span class="visually-hidden">Loading</span>${inner}</div>`;
  }

  // Rovo summary while it's being written: generative border on the panel
  // (CSS), a status line and skeleton lines inside.
  function generatingHTML(d) {
    const s = (w) => `<span class="skel" style="width:${w};height:.75rem"></span>`;
    const n = d && d.sources ? d.sources.length : 3;
    return `<div class="skel-stack rovo-generating" aria-busy="true" data-ads="Skeleton"><p class="rovo-thinking" role="status">${icon('ai-sparkle')}<span>${n ? `Reading ${plural(n, 'source')}` : 'Writing the summary'}</span></p>${s('92%')}${s('84%')}${s('60%')}</div>`;
  }

  function errorHTML(p) {
    return `<div class="section-message section-message-error" role="alert" data-ads="SectionMessage (error)">${icon('status-error')}<div class="sm-content"><p class="sm-title">This panel didn't load</p><p>The data source didn't respond. Other panels aren't affected.</p><div class="sm-actions"><button type="button" class="btn btn-compact" data-act="retry" data-pid="${p.id}">${icon('refresh')}<span>Try again</span></button></div></div></div>`;
  }

  function emptyHTML(p) {
    // Typed data ignores the filters, so only sample panels offer to reset them.
    const filtered = !filtersAtDefault() && p.data !== 'custom';
    const hint = S.filterBar ? 'Try other choices.' : 'Try another space or a longer period.';
    return `<div class="empty-state" data-ads="EmptyState">${icon('search')}<h3 class="empty-title">Nothing to show</h3><p class="empty-desc">${filtered ? `No data matches these filters. ${hint}` : 'There is no data for this panel yet.'}</p>${filtered ? '<button type="button" class="btn" data-act="reset-filters">Reset filters</button>' : ''}</div>`;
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
    // Percentages stay within 0 to 100 unless a value goes past; numbers start at zero (or below, for negatives).
    if (fmt === 'pct') { lo = lo < 0 ? lo - 4 : Math.max(0, lo - 4); hi = hi > 100 ? hi + 4 : Math.min(100, hi + 4); } else { lo = Math.min(0, lo); }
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
    const n = d.labels.length;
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
      s += `<text class="axis-label" x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="${anchor}">${esc(d.labels[i])}</text>`;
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
    tt.innerHTML = `<p class="tt-title">${esc((c.d.tipPrefix || '') + c.d.labels[i])}</p>${c.d.series.map((s) => `<p class="tt-row"><span class="swatch" style="background:${CAT[s.color]}"></span>${esc(s.name)}<b>${fmtVal(s.points[i], c.d.fmt)}</b></p>`).join('')}`;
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

  /* ---------- Tooltip (ADS Tooltip) ---------- */
  // One shared tooltip. An element with data-tooltip shows that text on hover
  // or keyboard focus after 300 ms, below the element (above when there's no
  // room). data-tooltip-overflow shows an element's own text, only when it's
  // cut off. Escape, a click or scrolling hides it.
  const tooltip = document.createElement('div');
  tooltip.className = 'tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.setAttribute('data-ads', 'Tooltip');
  tooltip.hidden = true;
  document.body.appendChild(tooltip);
  const TIP = '[data-tooltip], [data-tooltip-overflow]';
  let tipEl = null;
  let tipTimer = 0;
  function tipText(el) {
    if (el.hasAttribute('data-tooltip-overflow')) return el.scrollWidth > el.clientWidth + 1 ? el.textContent.trim() : '';
    return el.getAttribute('data-tooltip') || '';
  }
  function showTip(el) {
    const text = el.isConnected ? tipText(el) : '';
    if (!text) { tooltip.hidden = true; return; }
    const host = el.closest('dialog[open]') || document.body; // a modal sits above the page
    if (tooltip.parentNode !== host) host.appendChild(tooltip);
    tooltip.textContent = text;
    tooltip.hidden = false;
    const r = el.getBoundingClientRect();
    const w = tooltip.offsetWidth;
    const h = tooltip.offsetHeight;
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 8 && r.top - h - 8 > 8) top = r.top - h - 8;
    tooltip.style.left = clamp(r.left + r.width / 2 - w / 2, 8, Math.max(8, window.innerWidth - w - 8)) + 'px';
    tooltip.style.top = top + 'px';
  }
  function queueTip(el) {
    if (tipEl === el) return;
    hideTip();
    tipEl = el;
    tipTimer = setTimeout(() => showTip(el), 300);
  }
  function showTipNow(el) { hideTip(); tipEl = el; showTip(el); }
  function hideTip() {
    clearTimeout(tipTimer);
    tipEl = null;
    tooltip.hidden = true;
  }
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const t = e.target.closest && e.target.closest(TIP);
    if (t) queueTip(t);
  });
  document.addEventListener('pointerout', (e) => {
    if (tipEl && tipEl.contains(e.target) && !(e.relatedTarget && tipEl.contains(e.relatedTarget))) hideTip();
  });
  document.addEventListener('focusin', (e) => {
    const t = e.target.closest && e.target.closest(TIP);
    if (t && e.target.matches(':focus-visible')) queueTip(t);
  });
  document.addEventListener('focusout', (e) => { if (tipEl && tipEl.contains(e.target)) hideTip(); });
  document.addEventListener('pointerdown', hideTip, true);
  window.addEventListener('scroll', hideTip, true);

  // Redraw one panel in place (keeps the rest of the page as it is).
  function rerenderPanel(id) {
    const el = $(`.panel[data-pid="${id}"]`, app);
    const p = findPanel(id);
    if (!el || !p) { render(); return; }
    hideTip();
    el.outerHTML = panelHTML(p);
    if (pendingFocus) {
      const f = $(pendingFocus);
      if (f) f.focus();
      pendingFocus = null;
    }
  }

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
    const copy = Object.assign({}, ps[i], { id: uid(), title: `${ps[i].title} (copy)`, custom: ps[i].custom ? Object.assign({}, ps[i].custom) : null });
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
    const draft = existing ? Object.assign({}, existing) : { type: 'metric', data: 'articles', span: 3, title: DATASETS.articles.label, state: 'normal', body: '', info: INFO.articles, status: '', skill: null, source: '', custom: null };
    const opts = (list) => list.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
    const select = (id, name, inner, extra) => `<span class="select-wrap"><select id="${id}" class="select" name="${name}"${extra || ''}>${inner}</select>${icon('chevron-down')}</span>`;
    // "Your own data": one group of fields per panel type, named type_field.
    const ownField = (type, f) => {
      const id = `pd-${type}-${f.k}`;
      const name = `${type}_${f.k}`;
      const by = f.help ? ` aria-describedby="${id}-help"` : '';
      const ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';
      if (f.kind === 'check') return `<label class="check-field" data-ads="Checkbox"><input type="checkbox" id="${id}" name="${name}"><span>${esc(f.label)}</span></label>`;
      const control = f.kind === 'area' ? `<textarea id="${id}" class="textfield textarea textarea-data" name="${name}" rows="${f.rows || 3}" spellcheck="false"${ph}${by}></textarea>`
        : f.kind === 'select' ? select(id, name, opts(f.options), by)
          : `<input id="${id}" class="textfield" name="${name}" autocomplete="off"${ph}${by}>`;
      return `<div class="field"><label class="field-label" for="${id}">${esc(f.label)}</label>${control}${f.help ? `<p class="field-help" id="${id}-help">${esc(f.help)}</p>` : ''}</div>`;
    };
    const ownGroup = (type) => `<div class="own-group" data-own-type="${type}" hidden>${OWN[type].map((f) => (Array.isArray(f) ? `<div class="field-row">${f.map((g) => ownField(type, g)).join('')}</div>` : ownField(type, f))).join('')}<p class="field-help own-read" data-own-read="${type}" aria-live="polite"></p></div>`;
    const dlg = document.createElement('dialog');
    dlg.className = 'modal';
    dlg.setAttribute('aria-labelledby', 'pd-heading');
    dlg.setAttribute('data-ads', 'ModalDialog');
    dlg.innerHTML = `<form class="modal-form" novalidate>
      <div class="modal-header"><h2 class="modal-title" id="pd-heading">${existing ? 'Edit panel' : 'Add a panel'}</h2><button type="button" class="btn btn-subtle btn-icon" data-close aria-label="Close" data-tooltip="Close">${icon('cross')}</button></div>
      <div class="modal-body">
        <fieldset><legend class="field-label">Type</legend><div class="type-grid">${Object.keys(TYPES).map((k) => `<label class="type-card"><input type="radio" name="ptype" value="${k}"${k === draft.type ? ' checked' : ''}>${icon(TYPES[k].icon)}<span class="type-name">${TYPES[k].name}</span><span class="type-desc">${TYPES[k].desc}</span></label>`).join('')}</div></fieldset>
        <div class="field-row">
          <div class="field"><label class="field-label" for="pd-data">Data</label>${select('pd-data', 'pdata', '', ' aria-describedby="pd-data-help"')}</div>
          <div class="field"><label class="field-label" for="pd-span">Width</label>${select('pd-span', 'pspan', opts(SPANS))}</div>
        </div>
        <p class="field-help" id="pd-data-help" data-not="message">A sample set changes with the filters. Your own data shows exactly what you type or paste. It stays in this browser, nothing is sent anywhere, and it goes into the exports.</p>
        <fieldset class="own-data" data-own hidden><legend class="field-label">Your own data</legend>${Object.keys(OWN).map(ownGroup).join('')}</fieldset>
        <div class="field" data-not="message"><label class="field-label" for="pd-source">Where the real data comes from</label><input id="pd-source" class="textfield" name="psource" maxlength="200" autocomplete="off" placeholder="For example: Confluence analytics, weekly export" aria-describedby="pd-source-help"><p class="field-help" id="pd-source-help">Shown under the panel and in the layout spec, so whoever builds the page knows what to connect it to.</p></div>
        <div class="field"><label class="field-label" for="pd-title">Title</label><input id="pd-title" class="textfield" name="ptitle" maxlength="80"></div>
        <div class="field" data-only="message"><label class="field-label" for="pd-body">Text</label><textarea id="pd-body" class="textfield textarea" name="pbody" rows="3"></textarea></div>
        <div class="field-row" data-not="message">
          <div class="field"><label class="field-label" for="pd-status">Status</label>${select('pd-status', 'pstatus', '')}</div>
          <div class="field" data-custom-status><label class="field-label" for="pd-status-text">Status text</label><input id="pd-status-text" class="textfield" name="pstatustext" maxlength="24"></div>
          <div class="field" data-custom-status><label class="field-label" for="pd-status-color">Colour</label>${select('pd-status-color', 'pstatuscolor', opts(APPEARANCES))}</div>
        </div>
        <p class="field-help status-preview" data-not="message" data-status-preview aria-live="polite"></p>
        <div class="field" data-not="message"><label class="field-label" for="pd-info">How it’s measured</label><textarea id="pd-info" class="textfield textarea" name="pinfo" rows="2" maxlength="240" aria-describedby="pd-info-help"></textarea><p class="field-help" id="pd-info-help">Shows in a tooltip on the information button beside the title. Leave it empty to hide the button.</p></div>
        <div class="field-row" data-not="message">
          <div class="field"><label class="field-label" for="pd-skill">Skill</label>${select('pd-skill', 'pskill', opts([['', 'None']].concat(SKILL_COLLECTIONS)))}</div>
          <div class="field" data-skill><label class="field-label" for="pd-skill-name">Skill name</label><input id="pd-skill-name" class="textfield" name="pskillname" maxlength="40" spellcheck="false"></div>
          <div class="field" data-skill><label class="field-label" for="pd-skill-icon">Skill icon</label>${select('pd-skill-icon', 'pskillicon', opts(SKILL_ICONS))}</div>
        </div>
        <p class="field-help" data-not="message">The skill that produces this panel’s data, shown as a skills tag on the panel. The colour follows the skill’s collection.</p>
        <div class="field"><label class="field-label" for="pd-state">Preview state</label>${select('pd-state', 'pstate', '')}<p class="field-help">Shows how the panel looks while loading, with no results, when its data fails, or (Rovo summary) while Rovo writes it. The snapshot exports whichever state is showing.</p></div>
      </div>
      <div class="modal-footer"><button type="button" class="btn btn-subtle" data-close>Cancel</button><button type="submit" class="btn btn-primary">${existing ? 'Save' : 'Add panel'}</button></div>
    </form>`;
    document.body.appendChild(dlg);
    const form = dlg.querySelector('form');
    const F = (n) => form.elements.namedItem(n);
    const fill = (name, list, keep, fallback) => {
      F(name).innerHTML = opts(list);
      F(name).value = list.some((o) => o[0] === keep) ? keep : fallback;
    };
    // The Data list: Your own data first (not for notes), then the sample sets.
    const fillData = (type, keep) => {
      const keys = Object.keys(DATASETS).filter((k) => DATASETS[k].type === type);
      const samples = opts(keys.map((k) => [k, DATASETS[k].label]));
      const own = type !== 'message';
      F('pdata').innerHTML = own ? `<option value="custom">Your own data</option><optgroup label="Sample data">${samples}</optgroup>` : samples;
      F('pdata').value = own && keep === 'custom' ? 'custom' : keys.indexOf(keep) > -1 ? keep : keys[0];
    };
    const statusList = (type) => [['', 'None']].concat(
      Object.keys(PANEL_STATUS).map((k) => [k, PANEL_STATUS[k][0]]),
      type === 'progress' ? [['auto', 'Automatic, from the target']] : [],
      [['custom', 'Custom…']]);
    const fillTypeLists = (type, status, state) => {
      fill('pstatus', statusList(type), status, '');
      fill('pstate', STATES.filter((s) => s[0] !== 'generating' || type === 'rovo'), state, 'normal');
    };
    const setSkill = (s) => {
      F('pskill').value = s ? s.collection : '';
      F('pskillname').value = s ? s.name : '';
      F('pskillicon').value = s && SKILL_ICONS.some((o) => o[0] === s.icon) ? s.icon : SKILL_ICONS[0][0];
    };
    const preview = () => {
      const st = F('pstatus').value;
      const text = F('pstatustext').value.trim();
      const s = st === 'custom' ? (text ? [text, F('pstatuscolor').value, ''] : null) : PANEL_STATUS[st];
      dlg.querySelector('[data-status-preview]').innerHTML = st === 'auto'
        ? 'On track at or above the target, At risk within 5 points, Off track below that.'
        : s ? `Preview: ${lozenge(s[0], s[1], { icon: s[2] })}` : st === 'custom' ? 'Type the status text.' : 'An optional lozenge beside the title.';
    };

    // Your own data: read and write the fields, show what they read as.
    const ownEl = (type, k) => F(`${type}_${k}`);
    const getOwn = (type) => {
      const o = {};
      ownKeys(type).forEach((k) => { const el = ownEl(type, k); o[k] = el.type === 'checkbox' ? el.checked : el.value; });
      return o;
    };
    let statusTouched = false;
    const refreshStatusCols = (keep) => {
      const head = (parseGrid(ownEl('table', 'grid').value)[0] || []).filter(Boolean);
      const sel = ownEl('table', 'status');
      let cur = keep != null ? keep : sel.value;
      if (head.indexOf(cur) < 0 && !statusTouched) cur = head.find((h) => /^(status|state)$/i.test(h)) || '';
      sel.innerHTML = opts([['', 'None']].concat(head.map((h) => [h, h])));
      sel.value = head.indexOf(cur) > -1 ? cur : '';
    };
    const setOwn = (type, c) => {
      ownKeys(type).forEach((k) => {
        const el = ownEl(type, k);
        if (el.type === 'checkbox') el.checked = !!c[k];
        else if (!(type === 'table' && k === 'status')) el.value = c[k] == null ? '' : c[k];
      });
      if (type === 'table') refreshStatusCols(c.status || '');
    };
    let submitted = false; // after a failed Save, the field with the problem is marked
    const showRead = (type) => {
      const r = ownRead(type, getOwn(type));
      const out = dlg.querySelector(`[data-own-read="${type}"]`);
      out.textContent = r.problem || r.note || '';
      out.classList.toggle('is-problem', !!r.problem);
      ownKeys(type).forEach((k) => {
        const el = ownEl(type, k);
        if (submitted && r.problem && k === r.field) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      });
      return r;
    };
    // Each type's fields fill once per dialog: from this panel's own data, or
    // from the sample set picked last, so there is a working example to edit.
    const filled = {};
    let lastSample = draft.data !== 'custom' ? draft.data : null;
    const ensureOwn = (type) => {
      if (filled[type]) return;
      filled[type] = true;
      const mine = existing && existing.custom && (existing.custom.type || existing.type) === type;
      const key = lastSample && DATASETS[lastSample] && DATASETS[lastSample].type === type ? lastSample : Object.keys(DATASETS).find((k) => DATASETS[k].type === type);
      setOwn(type, mine ? existing.custom : ownFrom(type, DATASETS[key].build(sampleFilters())));
    };

    const sync = () => {
      const type = F('ptype').value;
      const own = F('pdata').value === 'custom';
      dlg.querySelector('[data-only="message"]').hidden = type !== 'message';
      $$('[data-not="message"]', dlg).forEach((n) => { n.hidden = type === 'message'; });
      $$('[data-custom-status]', dlg).forEach((n) => { n.hidden = F('pstatus').value !== 'custom'; });
      $$('[data-skill]', dlg).forEach((n) => { n.hidden = !F('pskill').value; });
      dlg.querySelector('[data-own]').hidden = !own;
      $$('[data-own-type]', dlg).forEach((n) => { n.hidden = !own || n.dataset.ownType !== type; });
      if (own) { ensureOwn(type); showRead(type); }
      preview();
    };
    fillData(draft.type, draft.data);
    fillTypeLists(draft.type, draft.status || '', draft.state || 'normal');
    F('pspan').value = String(draft.span);
    F('psource').value = draft.source || '';
    F('ptitle').value = draft.title;
    F('pbody').value = draft.body || '';
    F('pinfo').value = draft.info || '';
    F('pstatustext').value = draft.statusText || '';
    F('pstatuscolor').value = draft.statusAppearance || 'neutral';
    setSkill(draft.skill);
    sync();
    let titleTouched = !!existing;
    let infoTouched = !!existing;
    let skillTouched = !!existing;
    F('ptitle').addEventListener('input', () => { titleTouched = true; });
    F('pinfo').addEventListener('input', () => { infoTouched = true; });
    F('pstatustext').addEventListener('input', preview);
    let readTimer = 0;
    form.addEventListener('input', (e) => {
      const g = e.target.closest('[data-own-type]');
      if (!g) return;
      if (e.target.name === 'table_grid') refreshStatusCols();
      clearTimeout(readTimer);
      readTimer = setTimeout(() => showRead(g.dataset.ownType), 300);
    });
    form.addEventListener('change', (e) => {
      const name = e.target.name;
      if (name === 'table_status') statusTouched = true;
      if (name === 'ptype') {
        fillData(e.target.value, F('pdata').value === 'custom' ? 'custom' : null);
        fillTypeLists(e.target.value, F('pstatus').value, F('pstate').value);
        if (!existing) F('pspan').value = String(TYPES[e.target.value].span);
      }
      if ((name === 'ptype' || name === 'pdata') && F('pdata').value !== 'custom') lastSample = F('pdata').value;
      if (name === 'pskill' || name === 'pskillname' || name === 'pskillicon') {
        skillTouched = true;
        if (name === 'pskill' && F('pskill').value && !F('pskillname').value.trim()) F('pskillname').value = skillFor(F('pdata').value).name;
      }
      // Picking a sample set fills in its title, info and skill (until you change them).
      const ds = DATASETS[F('pdata').value];
      if ((name === 'ptype' || name === 'pdata') && ds) {
        if (!titleTouched) F('ptitle').value = ds.label;
        if (!infoTouched) F('pinfo').value = INFO[F('pdata').value] || '';
        if (!skillTouched) setSkill(defaultSkill(F('ptype').value, F('pdata').value));
      }
      sync();
    });
    dlg.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) dlg.close(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const type = F('ptype').value;
      const note = type === 'message';
      const own = F('pdata').value === 'custom' && !note;
      const data = own ? 'custom' : F('pdata').value;
      if (own) {
        submitted = true;
        const r = showRead(type);
        if (r.problem) { ownEl(type, r.field).focus(); return; }
      }
      const values = {
        type,
        data,
        // Typed data is kept even when a sample set is picked, so switching back restores it.
        custom: own ? Object.assign({ type }, getOwn(type)) : (existing && existing.custom) || null,
        source: note ? '' : F('psource').value.trim(),
        span: +F('pspan').value,
        title: F('ptitle').value.trim() || (DATASETS[data] ? DATASETS[data].label : TYPES[type].name),
        state: F('pstate').value,
        body: F('pbody').value,
        info: note ? '' : F('pinfo').value.trim(),
        status: note ? '' : F('pstatus').value,
        statusText: F('pstatustext').value.trim(),
        statusAppearance: F('pstatuscolor').value,
        skill: note || !F('pskill').value ? null : { name: F('pskillname').value.trim() || skillFor(data).name, collection: F('pskill').value, icon: F('pskillicon').value },
      };
      let id;
      if (existing) { Object.assign(existing, values); id = existing.id; } else { id = uid(); dash().panels.push(Object.assign({ id }, values)); }
      VIEW.delete(id); // a new table starts unsorted, on page 1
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
      clearTimeout(readTimer);
      dlg.remove();
      if (returnTo && returnTo.isConnected && (!document.activeElement || document.activeElement === document.body)) returnTo.focus();
    });
    dlg.showModal();
    const checked = dlg.querySelector('input[name="ptype"]:checked');
    if (checked) checked.focus();
  }

  /* ---------- Filter bar dialog (ModalDialog) ---------- */
  // Rename the two filters and their choices, for show. Sample panels map each
  // choice to a sample period and space by position; typed panels ignore them.
  function openFilterDialog(opener) {
    const defs = filterDefs();
    const dlg = document.createElement('dialog');
    dlg.className = 'modal';
    dlg.setAttribute('aria-labelledby', 'fd-heading');
    dlg.setAttribute('data-ads', 'ModalDialog');
    const group = (i) => `<fieldset class="filter-def"><legend class="field-label">Filter ${i + 1}</legend>
        <div class="field"><label class="field-label" for="fd-name-${i}">Name</label><input id="fd-name-${i}" class="textfield" name="name${i}" maxlength="40" autocomplete="off" value="${esc(defs[i].label)}"></div>
        <div class="field"><label class="field-label" for="fd-opts-${i}">Choices</label><textarea id="fd-opts-${i}" class="textfield textarea" name="opts${i}" rows="5" aria-describedby="fd-help">${esc(defs[i].options.join('\n'))}</textarea></div>
      </fieldset>`;
    dlg.innerHTML = `<form class="modal-form" novalidate>
      <div class="modal-header"><h2 class="modal-title" id="fd-heading">Edit filters</h2><button type="button" class="btn btn-subtle btn-icon" data-close aria-label="Close" data-tooltip="Close">${icon('cross')}</button></div>
      <div class="modal-body">
        <p>Rename the filters and their choices to match the dashboard you want. They are for show: sample panels still change when you pick a choice, and panels with your own data stay as typed.</p>
        <div class="field-row">${group(0)}${group(1)}</div>
        <p class="field-help" id="fd-help">One choice per line; the first one is selected to start. Leave a name empty to hide that filter.</p>
        <p class="field-help own-read is-problem" data-fd-error aria-live="polite"></p>
      </div>
      <div class="modal-footer"><button type="button" class="btn btn-subtle modal-footer-start" data-original${S.filterBar ? '' : ' disabled'}>Use the original filters</button><button type="button" class="btn btn-subtle" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
    </form>`;
    document.body.appendChild(dlg);
    const form = dlg.querySelector('form');
    const F = (n) => form.elements.namedItem(n);
    const finish = (msg) => {
      VIEW.forEach((v) => { v.page = 1; });
      save();
      pendingFocus = '[data-act="edit-filters"]';
      dlg.close();
      if (document.activeElement) document.activeElement.blur();
      render();
      flag(msg);
    };
    dlg.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) dlg.close(); });
    dlg.querySelector('[data-original]').addEventListener('click', () => { S.filterBar = null; S.pick = [1, 0]; finish('Original filters back'); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const next = [0, 1].map((i) => ({ label: F(`name${i}`).value.trim(), options: linesOf(F(`opts${i}`).value).slice(0, 30) }));
      const missing = next.findIndex((f) => f.label && !f.options.length);
      [0, 1].forEach((i) => F(`opts${i}`).removeAttribute('aria-invalid'));
      if (missing > -1) {
        F(`opts${missing}`).setAttribute('aria-invalid', 'true');
        dlg.querySelector('[data-fd-error]').textContent = `Add at least one choice for “${next[missing].label}”.`;
        F(`opts${missing}`).focus();
        return;
      }
      S.filterBar = next;
      S.pick = [0, 0];
      finish(next.some((f) => f.label) ? 'Filters updated' : 'Filters hidden');
    });
    dlg.addEventListener('close', () => {
      dlg.remove();
      if (!document.activeElement || document.activeElement === document.body) {
        const back = opener && opener.isConnected ? opener : $('[data-act="edit-filters"]');
        if (back) back.focus();
      }
    });
    dlg.showModal();
    F('name0').focus();
  }

  /* ---------- Flags ---------- */
  function flag(title, o) {
    o = o || {};
    const el = document.createElement('div');
    el.className = 'flag' + (o.tone ? ' flag-' + o.tone : '');
    el.setAttribute('data-ads', 'Flag');
    const ic = o.tone === 'error' ? 'status-error' : o.tone === 'info' ? 'status-information' : 'status-success';
    el.innerHTML = `${icon(ic)}<div class="flag-body"><p class="flag-title">${esc(title)}</p>${o.desc ? `<p class="flag-desc">${esc(o.desc)}</p>` : ''}${o.actions ? `<div class="flag-actions">${o.actions.map((a, i) => `<button type="button" class="flag-action" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div><button type="button" class="btn btn-subtle btn-icon btn-compact" data-dismiss aria-label="Dismiss" data-tooltip="Dismiss">${icon('cross')}</button>`;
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
    // Tooltips become data-ads-tooltip: "wrap this in an ADS Tooltip with this text".
    $$('[data-tooltip]', page).forEach((n) => { n.setAttribute('data-ads-tooltip', n.getAttribute('data-tooltip')); });
    const strip = ['data-act', 'data-menu', 'data-pid', 'data-filter', 'data-input', 'data-chart', 'data-id', 'data-key', 'data-page', 'data-tip', 'data-tab', 'data-prompt', 'data-value', 'data-tooltip', 'data-tooltip-overflow', 'aria-expanded', 'aria-haspopup', 'aria-roledescription'];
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
  data-ads-tooltip marks an element that gets an ADS Tooltip; its value is
  the tooltip text (position bottom).
  The skills tag and the generative border are look-alikes of Atlassian-only
  Rovo components, drawn from public Rovo tokens. Use the real ones.
  All numbers are sample data or placeholders typed into the kit. The text
  after "Source" under a panel says where its real data comes from.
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
    const d = buildData(p);
    if (p.type === 'trend') {
      const out = { fmt: d.fmt, unit: d.unit || null, labels: d.labels, series: d.series.map((s) => ({ name: s.name, colorToken: CAT[s.color], points: s.points })) };
      if (d.x) Object.assign(out, { interval: d.weekly ? 'week' : 'day', x: d.x.map((x) => x.toISOString().slice(0, 10)) });
      return out;
    }
    if (p.type === 'table') {
      if (p.data === 'custom') {
        return {
          columns: d.columns.map((c) => ({ label: c.label, kind: c.kind === 'tag' ? 'status (Lozenge)' : c.kind === 'link' ? 'link (Link)' : c.kind === 'num' ? 'number, right-aligned' : 'text' })),
          defaultSort: null,
          rows: d.rows.map((r) => d.columns.map((c) => r[c.key])),
          lozengeRule: d.columns.some((c) => c.kind === 'tag') ? TONE_RULE : undefined,
        };
      }
      return { columns: d.columns, defaultSort: d.sort, rows: d.rows.map((r) => ({ title: r.title, space: r.space, owner: r.owner, days: r.days, status: STATUS[r.status][0], views: r.views })) };
    }
    if (p.type === 'metric') {
      return { value: Math.round(d.value * 10) / 10, previous: d.prev == null ? null : Math.round(d.prev * 10) / 10, format: d.fmt, unit: d.unit || null, goodDirection: d.good, comparison: d.compare || null };
    }
    return d;
  }

  function statusSpec(p) {
    const s = statusOf(p, buildData(p));
    if (!s) return null;
    const out = { component: 'Lozenge', label: s[0], appearance: s[1], iconBefore: s[2] || null };
    if (p.status === 'auto') out.rule = 'On track at or above the target, At risk within 5 points, Off track below that';
    return out;
  }

  function specJSON() {
    const d = dash();
    return JSON.stringify({
      schema: 'adgdash/3',
      generated: new Date().toISOString(),
      note: 'Values are sample data or placeholders typed into the kit. Each panel’s realDataSource says where its real numbers come from; connect that before building the page.',
      designSystem: {
        tokens: KIT.tokens,
        icons: KIT.icons,
        htmlAttributes: { 'data-color-mode': 'light or dark', 'data-theme': 'light:light dark:dark spacing:spacing typography:typography shape:shape' },
        conventions: {
          'data-ads': 'Names the ADS component each element mirrors.',
          'data-ads-tooltip': 'In the HTML snapshot: wrap this element in an ADS Tooltip with this text (position bottom).',
          atlassianOnly: 'SkillTag (@atlassian/rovo-platform-ui-components) and the Rovo generative border are Atlassian-only. The kit draws look-alikes from public Rovo tokens; build with the real components.',
        },
      },
      page: {
        title: d.title,
        components: ['PageHeader', 'Breadcrumbs', 'Heading (large)', 'Lozenge', 'Tabs', 'Select', 'Button (subtle)', 'Tooltip'],
        dashboards: S.dashboards.map((x) => x.title),
        filters: filterDefs().map((f, i) => ({ label: f.label, component: 'Select', options: f.options, value: f.options[S.pick[i]] || null }))
          .filter((f) => f.label && f.options.length),
        filterNote: 'One filter bar for the whole page. Panels with sample data follow it; panels with typed data show fixed values in the kit, but their real data should follow the filters too.',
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
        data: p.type === 'message' ? null : p.data === 'custom'
          ? { kind: 'typed', note: 'Placeholder values typed into the kit to show the shape of the data.' }
          : { kind: 'sample', dataset: p.data, label: DATASETS[p.data].label },
        realDataSource: p.source || null,
        adsComponents: TYPES[p.type].ads,
        status: statusSpec(p),
        info: p.info ? { text: p.info, component: 'Button (subtle, icon-only, information-circle) with Tooltip, beside the title' } : null,
        skill: p.skill ? Object.assign({ component: 'SkillTag (@atlassian/rovo-platform-ui-components, Atlassian only)', placement: p.type === 'rovo' ? 'byline under the title' : 'source line under the panel' }, p.skill) : null,
        states: Object.assign({ loading: 'Skeleton', empty: 'EmptyState', error: 'SectionMessage (error) with a Try again button' },
          p.type === 'rovo' ? { generating: 'Generative border around the panel (Atlassian only; still border, no motion, under reduced motion), Skeleton inside' } : {}),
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
        S.pick = defaultPick();
        VIEW.forEach((v) => { v.page = 1; });
        save();
        pendingFocus = '.filter-bar select';
        render();
        break;
      case 'edit-filters':
        openFilterDialog(a);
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
        const cur = v.sort || DATA.get(pid).sort || {};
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
      case 'info':
        // Click or tap opens the tooltip straight away (hover and focus wait 300 ms).
        showTipNow(a);
        break;
      case 'rovo-tab':
        view(pid).rovoTab = a.dataset.tab;
        pendingFocus = `#rt-${pid}-${a.dataset.tab}`;
        rerenderPanel(pid);
        break;
      case 'rovo-starter': {
        const input = $(`#rq-${pid}`);
        if (!input) break;
        input.value = a.dataset.prompt;
        view(pid).q = input.value;
        input.focus();
        break;
      }
      case 'feedback': {
        const v = view(pid);
        v.feedback = v.feedback === a.dataset.value ? null : a.dataset.value;
        $$(`[data-act="feedback"][data-pid="${pid}"]`, app).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === v.feedback)));
        announce(v.feedback ? `Marked as ${v.feedback === 'up' ? 'helpful' : 'not helpful'}` : 'Feedback removed');
        break;
      }
      case 'copy-summary': {
        const d = DATA.get(pid);
        if (!d || !d.points) break;
        const text = [d.lead].concat(d.points.map((t) => `- ${t}`)).join('\n');
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('clipboard')))
          .then(() => flag('Summary copied'), () => flag('Couldn’t copy', { tone: 'error', desc: 'The browser blocked the clipboard.' }));
        break;
      }
      default:
        break;
    }
  });

  // The Rovo prompt box is a mock-up: it explains itself instead of sending.
  app.addEventListener('submit', (e) => {
    const f = e.target.closest('.prompt-box');
    if (!f) return;
    e.preventDefault();
    const input = f.querySelector('input');
    if (!input.value.trim()) { input.focus(); return; }
    flag('Not sent: this is a layout kit', { tone: 'info', desc: 'In Rovo, the question goes to the skill that wrote the summary.' });
  });

  app.addEventListener('change', (e) => {
    const f = e.target.closest('[data-filter]');
    if (!f) return;
    const key = f.dataset.filter;
    S.pick[+key] = +f.value;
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
    if (k === 'rovo-q') { view(t.dataset.pid).q = t.value; return; }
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

  // Arrow keys move between tabs: the dashboard tabs, or a Rovo panel's tabs.
  app.addEventListener('keydown', (e) => {
    const t = e.target.closest && e.target.closest('[role="tab"]');
    if (!t) return;
    const tabs = $$('[role="tab"]', t.closest('[role="tablist"]'));
    const i = tabs.indexOf(t);
    const go = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!(e.key in go)) return;
    e.preventDefault();
    const next = tabs[go[e.key]];
    if (next.dataset.act === 'rovo-tab') {
      view(next.dataset.pid).rovoTab = next.dataset.tab;
      pendingFocus = `#${next.id}`;
      rerenderPanel(next.dataset.pid);
      return;
    }
    S.active = next.dataset.id;
    save();
    pendingFocus = `#tab-${S.active}`;
    if (document.activeElement) document.activeElement.blur();
    render();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (tipEl) hideTip();
    if (menu) closeMenu(true);
  });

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
