/* The shelf: reads collection.csv, draws one case per row in file order,
   and opens a case into a detail view. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const scroller = $('scroller');
  const shelf = $('shelf');
  const peek = $('peek');
  const detail = $('detail');
  const dCase = $('d-case');
  const search = $('search');
  const scrubber = $('scrubber');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const EASE = 'cubic-bezier(.22,.9,.25,1)';

  let items = [];
  let current = -1;       // which case is open, -1 for none
  let pushed = false;     // did opening add a browser history entry
  let closing = false;
  let drag = null;
  let justDragged = false;

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const list = (value) => (value || '').split(';').map((s) => s.trim()).filter(Boolean);
  const kindOf = (format) => /4k|uhd/i.test(format) ? 'uhd' : /dvd/i.test(format) ? 'dvd' : 'bd';

  function toItem(row) {
    const format = row.format || 'Blu-ray';
    const packaging = row.packaging || 'Standard';
    const steel = /steel/i.test(packaging);
    const id = shelfId(row);
    return {
      ...row,
      id,
      format,
      packaging,
      steel,
      kind: kindOf(format),
      mm: parseFloat(row.spine_mm) || (steel ? 15 : /box|set/i.test(packaging) ? 32 : 13),
      discs: list(row.discs).length ? list(row.discs) : [format],
      tags: list(row.tags),
      status: list(row.status),
      front: `images/${id}-front.jpg`,
      spine: `images/${id}-spine.jpg`,
      thumb: `images/${id}-thumb.jpg`,
      standin: false,
    };
  }

  // The real spine scan, or a labelled stand-in cut from the cover if there is none yet.
  function makeSpine(item) {
    const standIn = () => {
      const node = el('span', 'standin');
      // The thumbnail, not the cover: 38 of these are on screen at once.
      node.style.setProperty('--art', `url("${item.thumb}")`);
      node.append(el('span', 'standin-title', item.title));
      return node;
    };
    if (item.standin) return standIn();
    const img = el('img', 'art');
    img.alt = '';
    img.draggable = false;
    img.addEventListener('error', () => {
      item.standin = true;
      img.replaceWith(standIn());
      if (items[current] === item) fillTags(item);
    });
    img.src = item.spine;
    return img;
  }

  function buildCase(item, i) {
    const button = el('button', `case ${item.kind}${item.steel ? ' steel' : ''}`);
    button.type = 'button';
    button.style.setProperty('--mm', item.mm);
    button.setAttribute('aria-label',
      [item.title, item.year, item.format, item.steel ? 'SteelBook' : ''].filter(Boolean).join(', '));

    const solid = el('span', 'solid');
    const spine = el('span', 'side-spine');
    const cover = el('span', 'side-cover');
    spine.append(makeSpine(item));
    solid.append(spine, cover);
    button.append(solid);

    item.node = button;
    // Covers are only downloaded once someone reaches for that case.
    item.loadCover = () => { cover.style.backgroundImage = `url("${item.front}")`; };

    button.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || drag?.moved) return;
      item.loadCover();
      showPeek(item);
    });
    button.addEventListener('pointerleave', hidePeek);
    button.addEventListener('focus', () => {
      item.loadCover();
      if (button.matches(':focus-visible')) showPeek(item);
    });
    button.addEventListener('blur', hidePeek);
    button.addEventListener('click', () => { if (!justDragged) open(i); });

    const li = el('li');
    li.append(button);
    return li;
  }

  /* ---------- hover preview ---------- */

  function showPeek(item) {
    if (!canHover.matches || detail.open) return;
    $('peek-img').src = item.front;
    $('peek-title').textContent = item.title;
    $('peek-sub').textContent = [item.year, item.format, item.steel ? 'SteelBook' : ''].filter(Boolean).join(' · ');

    const rect = item.node.getBoundingClientRect();
    const width = 220;
    const clear = rect.height * 0.14 + 16;   // stay clear of the pulled-out cover
    let left = rect.right + clear;
    if (left + width > innerWidth - 12) left = rect.left - 16 - width;
    peek.style.left = `${Math.max(12, left)}px`;
    peek.style.bottom = `${Math.max(12, innerHeight - rect.bottom)}px`;
    peek.dataset.open = 'true';
  }
  function hidePeek() { peek.dataset.open = 'false'; }

  /* ---------- opened case ---------- */

  // Not a feature of the disc but a caveat about our own data, so it is drawn
  // like the stand-in spine: dashed, muted, plainly not a selling point.
  const CAVEAT_TAGS = new Set(['Generic cover']);

  function chip(text, className = '', kind = '') {
    const node = el('span', `chip ${className}`.trim());
    if (kind) node.append(el('i', `swatch ${kind}`));
    node.append(text);
    return node;
  }

  function fillTags(item) {
    const chips = [chip(item.format, 'chip--main', item.kind)];
    if (item.packaging !== 'Standard') chips.push(chip(item.packaging, 'chip--main', item.steel ? 'steel' : ''));
    if (item.edition) chips.push(chip(item.edition));
    item.tags.forEach((tag) => chips.push(chip(tag, CAVEAT_TAGS.has(tag) ? 'chip--missing' : '')));
    if (item.standin) chips.push(chip('Stand-in spine', 'chip--missing'));
    $('d-tags').replaceChildren(...chips);
  }

  // Filled dot: done. Hollow dot: not yet. Same code as the other tools.
  function statusNode(text) {
    const mark = /^watched/i.test(text) ? 'dot--actual'
      : /unwatched|sealed|wishlist|pre-?order/i.test(text) ? 'dot--hollow'
      : /loan|lent/i.test(text) ? 'dot--alt' : 'dot--plain';
    const node = el('span', 'node');
    node.append(el('i', `dot ${mark}`), text);
    return node;
  }

  function fill(i) {
    const item = items[i];
    dCase.className = `d-case ${item.kind}${item.steel ? ' steel' : ''}`;
    dCase.style.setProperty('--mm', item.mm);

    const front = $('d-front');
    front.onload = () => dCase.style.setProperty('--ar', front.naturalWidth / front.naturalHeight);
    front.src = item.front;
    front.alt = `${item.title} cover`;
    $('d-spine').replaceChildren(makeSpine(item));
    $('d-disc').style.backgroundImage = `url("${item.front}")`;

    $('d-title').textContent = item.title;
    $('d-sub').textContent = [item.year, item.director, item.runtime && `${item.runtime} min`].filter(Boolean).join(' · ');
    fillTags(item);
    $('d-status').replaceChildren(...item.status.map(statusNode));

    $('d-discs').replaceChildren(...item.discs.map((name) => {
      const li = el('li');
      li.append(el('i', /4k|uhd|blu|dvd/i.test(name) ? kindOf(name) : item.kind), name);
      return li;
    }));

    const facts = [
      ['Discs', String(item.discs.length)],
      ['Packaging', item.packaging],
      ['Edition', item.edition],
      ['Director', item.director],
      ['Year', item.year],
      ['Runtime', item.runtime && `${item.runtime} min`],
    ].filter(([, value]) => value);
    $('d-facts').replaceChildren(...facts.flatMap(([k, v]) => [el('dt', '', k), el('dd', '', v)]));
    $('d-notes').textContent = item.notes || '';

    const n = items.length;
    $('d-prev').textContent = `‹ ${items[(i - 1 + n) % n].title}`;
    $('d-next').textContent = `${items[(i + 1) % n].title} ›`;
  }

  // The path between a spine on the shelf and the opened, turned case.
  function flight(item) {
    const from = item.node.getBoundingClientRect();
    const to = $('d-stage').getBoundingClientRect();
    const dx = (from.left + from.width / 2) - (to.left + to.width / 2);
    const dy = (from.top + from.height / 2) - (to.top + to.height / 2);
    return [
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${from.height / dCase.offsetHeight}) translateZ(${-dCase.offsetWidth / 2}px) rotateY(90deg)` },
      { transform: 'translate3d(0, 0, 0) scale(1) translateZ(0px) rotateY(24deg)' },
    ];
  }

  function open(i, { push = true } = {}) {
    if (closing) return;
    const item = items[i];
    current = i;
    hidePeek();
    fill(i);
    detail.classList.remove('settled', 'closing');
    detail.showModal();
    $('d-close').focus({ preventScroll: true });

    if (push) { history.pushState({ shelf: true }, '', `#${item.id}`); pushed = true; }

    const settle = () => { if (detail.open) detail.classList.add('settled'); };
    if (reduced.matches) settle();
    else dCase.animate(flight(item), { duration: 560, easing: EASE }).finished.then(settle, settle);
    item.node.style.visibility = 'hidden';   // it is off the shelf while you hold it
  }

  function step(direction) { show((current + direction + items.length) % items.length); }

  function show(i) {
    if (current < 0 || i === current) return;
    items[current].node.style.visibility = '';
    current = i;
    fill(i);
    items[i].node.style.visibility = 'hidden';
    center(items[i].node, 'auto');
    history.replaceState(history.state, '', `#${items[i].id}`);
    if (!reduced.matches) {
      dCase.animate([{ transform: 'rotateY(70deg)', opacity: 0 }, { transform: 'rotateY(24deg)', opacity: 1 }],
        { duration: 320, easing: EASE });
    }
  }

  async function close({ fromHistory = false } = {}) {
    if (!detail.open || closing) return;
    closing = true;
    const item = items[current];
    detail.classList.add('closing');
    if (!reduced.matches) {
      await dCase.animate(flight(item).reverse(), { duration: 380, easing: EASE, fill: 'forwards' }).finished.catch(() => {});
    }
    detail.close();
    dCase.getAnimations().forEach((a) => a.cancel());
    detail.classList.remove('settled', 'closing');
    item.node.style.visibility = '';
    item.node.focus({ preventScroll: true });
    current = -1;
    closing = false;
    if (!fromHistory) {
      if (pushed) history.back();
      else history.replaceState(null, '', location.pathname + location.search);
    }
    pushed = false;
  }

  /* ---------- moving along the shelf ---------- */

  function center(node, behavior = 'smooth') {
    const target = node.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    const delta = (target.left + target.width / 2) - (frame.left + frame.width / 2);
    scroller.scrollBy({ left: delta, behavior: reduced.matches ? 'auto' : behavior });
  }

  function updateScrubber() {
    const overflows = scroller.scrollWidth > scroller.clientWidth + 40;   // not worth it for a few pixels
    scrubber.hidden = !overflows;
    if (!overflows) return;
    $('window').style.left = `${(scroller.scrollLeft / scroller.scrollWidth) * 100}%`;
    $('window').style.width = `${(scroller.clientWidth / scroller.scrollWidth) * 100}%`;
  }

  function scrubTo(clientX) {
    const rect = scrubber.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    scroller.scrollLeft = share * scroller.scrollWidth - scroller.clientWidth / 2;
  }

  function setCount(text) { $('count').textContent = text; }

  function summary() {
    const n = (test) => items.filter(test).length;
    return [
      `${items.length} ${items.length === 1 ? 'title' : 'titles'}`,
      n((i) => i.kind === 'uhd') && `${n((i) => i.kind === 'uhd')} 4K UHD`,
      n((i) => i.kind === 'bd') && `${n((i) => i.kind === 'bd')} Blu-ray`,
      n((i) => i.kind === 'dvd') && `${n((i) => i.kind === 'dvd')} DVD`,
      n((i) => i.steel) && `${n((i) => i.steel)} SteelBook`,
    ].filter(Boolean).join(' · ');
  }

  function applySearch() {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hits = items.filter((item) => {
      const text = [item.title, item.year, item.director, item.format, item.packaging, item.edition,
        ...item.tags, ...item.status].join(' ').toLowerCase();
      const hit = words.every((w) => text.includes(w));
      item.node.classList.toggle('dim', !hit);
      return hit;
    });
    setCount(words.length ? `${hits.length} of ${items.length} match` : summary());
    if (words.length && hits.length) center(hits[0].node);
    return words.length ? hits : [];
  }

  function wireUp() {
    search.addEventListener('input', applySearch);
    search.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const [first] = applySearch();
        if (first) { search.blur(); open(items.indexOf(first)); }
      }
      if (e.key === 'Escape') { search.value = ''; applySearch(); search.blur(); }
    });

    let last = -1;
    $('random').addEventListener('click', () => {
      if (!items.length) return;
      let i = Math.floor(Math.random() * items.length);
      if (items.length > 1 && i === last) i = (i + 1) % items.length;
      last = i;
      if (search.value) { search.value = ''; applySearch(); }
      const item = items[i];
      item.loadCover();
      center(item.node);
      item.node.classList.add('out');
      setTimeout(() => { item.node.classList.remove('out'); if (!detail.open) open(i); }, reduced.matches ? 0 : 650);
    });

    // An ordinary mouse wheel moves along the row.
    $('stage').addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || scroller.scrollWidth <= scroller.clientWidth) return;
      scroller.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 20 : 1);
      e.preventDefault();
    }, { passive: false });

    // Click and drag also moves it.
    scroller.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, left: scroller.scrollLeft, moved: false };
    });
    addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      drag.moved = true;
      hidePeek();
      scroller.classList.add('dragging');
      scroller.scrollLeft = drag.left - dx;
    });
    addEventListener('pointerup', () => {
      if (drag?.moved) { justDragged = true; setTimeout(() => { justDragged = false; }, 0); }
      drag = null;
      scroller.classList.remove('dragging');
    });
    scroller.addEventListener('scroll', () => { hidePeek(); updateScrubber(); }, { passive: true });
    new ResizeObserver(updateScrubber).observe(scroller);

    scrubber.addEventListener('pointerdown', (e) => { scrubber.setPointerCapture(e.pointerId); scrubTo(e.clientX); });
    scrubber.addEventListener('pointermove', (e) => { if (scrubber.hasPointerCapture(e.pointerId)) scrubTo(e.clientX); });

    // Arrow keys walk the shelf.
    shelf.addEventListener('keydown', (e) => {
      const direction = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!direction) return;
      e.preventDefault();
      const i = items.findIndex((item) => item.node === document.activeElement);
      const next = items[Math.min(items.length - 1, Math.max(0, i + direction))];
      next.node.focus({ preventScroll: true });
      center(next.node, 'auto');
      showPeek(next);
    });

    $('d-close').addEventListener('click', () => close());
    $('d-prev').addEventListener('click', () => step(-1));
    $('d-next').addEventListener('click', () => step(1));
    $('d-stage').addEventListener('click', () => close());
    detail.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    detail.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });

    // Back and forward buttons, and shared links like /shelf/#dune-2021.
    addEventListener('popstate', () => {
      const i = items.findIndex((item) => `#${item.id}` === location.hash);
      if (i < 0) close({ fromHistory: true });
      else if (detail.open) show(i);
      else open(i, { push: false });
    });
  }

  async function start() {
    try {
      const response = await fetch('collection.csv', { cache: 'no-cache' });
      if (!response.ok) throw new Error(response.status);
      items = parseShelfCSV(await response.text()).map(toItem);
    } catch (error) {
      setCount('The shelf could not load. Try reloading the page.');
      return;
    }
    shelf.replaceChildren(...items.map(buildCase));
    $('ticks').replaceChildren(...items.map(() => el('i')));
    setCount(items.length ? summary() : 'The shelf is empty.');
    wireUp();
    updateScrubber();

    const linked = items.findIndex((item) => `#${item.id}` === location.hash);
    if (linked >= 0) { center(items[linked].node, 'auto'); open(linked, { push: false }); }
  }

  start();
})();
