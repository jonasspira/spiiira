'use strict';

const $ = id => document.getElementById(id);
const shelf = $('shelf'), query = $('query'), reader = $('reader'), object = $('object');
const position = $('position'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
const preview = $('preview');
const byTitle = new Intl.Collator('en', {numeric: true, sensitivity: 'base', ignorePunctuation: true});
const pageTitle = document.title;
let previewTimer;
let films = [], visible = [], selected = null, lifted = null, returning = null;
let closing = false, focusIndex = 0, frame = 0;
let first = 0, last = 0, extent = 0, pageSize = 0;

function parseCSV(source) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const text = source.replace(/^\uFEFF/, '') + '\n';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (ch === ',' || ch === '\n' || ch === '\r')) {
      row.push(cell.trim());
      cell = '';
      if (ch !== ',') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
        if (ch === '\r' && text[i + 1] === '\n') i++;
      }
    } else cell += ch;
  }
  const keys = rows.shift() || [];
  return rows.map(values => Object.fromEntries(keys.map((key, i) => [key, values[i] || ''])))
    .filter(row => row.title);
}

function list(value) { return value.split(';').map(s => s.trim()).filter(Boolean); }
function searchable(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}
function element(tag, name, text) {
  const child = document.createElement(tag);
  if (name) child.className = name;
  if (text) child.textContent = text;
  return child;
}
function dimensions(row) {
  const dvd = row.format === 'DVD', metal = row.packaging === 'SteelBook';
  const box = row.packaging === 'Box set';
  const wrap = box || row.packaging === 'Digipak' || list(row.tags).includes('Slipcover');
  const standard = box ? 32 : metal ? 15 : dvd ? 14 : 13;
  const override = Number(row.spine_mm);
  return {
    mm: Number.isFinite(override) && override > 0 ? override : standard,
    height: dvd ? 190 : 171,
    material: 'plastic' + (dvd ? ' dvd' : row.format === '4K UHD' ? ' uhd' : '')
      + (metal ? ' steel' : wrap ? ' cardboard' : '')
  };
}

function makeFilm(row, index) {
  const film = { ...row, ...dimensions(row), index, key: row.id || 'case-' + (index + 1),
    sortTitle: row.title.replace(/^(?:a|an|the)\s+/i, ''),
    search: searchable(row.title), contents: list(row.discs) };
  const facts = [film.year, film.format, film.packaging === 'SteelBook' ? 'SteelBook' : ''].filter(Boolean);
  film.caption = facts.join(' · ');
  const slot = element('button', 'slot ' + film.material);
  slot.style.setProperty('--height', film.height);
  slot.style.setProperty('--thickness', film.mm);
  slot.tabIndex = -1;
  slot.setAttribute('aria-haspopup', 'dialog');
  slot.setAttribute('aria-label', [film.title, ...facts].join(', '));
  const solid = element('span', 'solid'), spine = element('span', 'spine');
  solid.setAttribute('aria-hidden', 'true');
  film.canvas = element('canvas');
  film.face = element('span', 'face');
  spine.append(film.canvas);
  solid.append(element('span', 'roof'), film.face, spine);
  solid.addEventListener('transitionend', event => {
    if (event.target === solid && lifted !== film) film.face.replaceChildren();
  });
  slot.append(solid);
  film.slot = slot;
  film.tick = element('i');
  film.tick.style.flexGrow = film.mm;
  film.tick.style.height = film.height / 190 * 100 + '%';
  slot.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !reader.open) lift(film);
  });
  slot.addEventListener('pointerleave', () => {
    if (lifted === film && !slot.matches(':focus-visible')) lift(null);
  });
  slot.addEventListener('focus', () => {
    setTabStop(visible.indexOf(film));
    if (slot.matches(':focus-visible') && !reader.open) lift(film);
  });
  slot.addEventListener('blur', () => { if (lifted === film) lift(null); });
  slot.addEventListener('click', () => openFilm(film));
  return film;
}

function titleArt(film) {
  const card = element('span', 'titleArt');
  card.append(element('small', '', film.format), element('b', '', film.title), element('small', '', film.year));
  return card;
}

// The preview sits outside the scrolling row so it can't widen the shelf or
// move the pointer target. Reserve space for the projected face of the case.
function positionPreview() {
  const rect = lifted.slot.getBoundingClientRect();
  const left = rect.left, right = shelf.clientWidth - rect.right;
  if (rect.right <= 0 || rect.left >= shelf.clientWidth) return lift(null);
  const projection = reduced.matches ? 0 : rect.height * .25;
  const turned = right < projection;
  lifted.slot.classList.toggle('turned', turned);
  const freeLeft = left - (turned ? projection : 0);
  const freeRight = right - (turned ? 0 : projection);
  const onLeft = freeRight < 290 && freeLeft > freeRight;
  const room = onLeft ? freeLeft : freeRight;
  preview.style.maxWidth = Math.max(0, room - 26) + 'px';
  preview.style.left = onLeft ? 'auto' : Math.round(shelf.clientWidth - room + 14) + 'px';
  preview.style.right = onLeft ? Math.round(shelf.clientWidth - room + 14) + 'px' : 'auto';
}

function lift(film) {
  if (lifted === film) return;
  clearTimeout(previewTimer);
  lifted?.slot.classList.remove('lift');
  preview.hidden = true;
  $('previewArt').replaceChildren();
  lifted = film;
  $('range').hidden = !!film;
  $('hover').hidden = !film;
  if (!film) return;
  positionPreview();
  if (lifted !== film) return;
  film.slot.classList.add('lift');
  $('hover').replaceChildren(element('b', '', film.title), film.caption);
  $('previewTitle').textContent = film.title;
  $('previewFacts').textContent = film.caption;
  $('previewArt').style.aspectRatio = '135 / ' + film.height;
  for (const surface of [film.face, $('previewArt')]) {
    surface.style.setProperty('--jacket', film.ink.background);
    surface.style.setProperty('--ink', film.ink.color);
    surface.replaceChildren(titleArt(film));
  }

  // Skimming past a row of spines shouldn't download a row of full jackets.
  previewTimer = setTimeout(async () => {
    const cover = await Spines.front(film);
    if (lifted !== film || reader.open) return;
    if (cover) {
      if (!reduced.matches) film.face.replaceChildren(cover.cloneNode());
      $('previewArt').replaceChildren(cover);
      if (cover.dataset.poster) $('previewFacts').textContent = film.caption + ' · Poster';
    }
    preview.hidden = false;
  }, 75);
}

function setTabStop(i) {
  if (!visible[i]) return;
  if (visible[focusIndex]) visible[focusIndex].slot.tabIndex = -1;
  focusIndex = i;
  visible[i].slot.tabIndex = 0;
}

function filterShelf() {
  lift(null);
  const term = searchable(query.value);
  visible = films.filter(f => f.search.includes(term));
  for (const film of films) film.slot.tabIndex = -1;
  shelf.replaceChildren(...visible.map(f => f.slot));
  $('map').replaceChildren(...visible.map(f => f.tick));
  $('clear').hidden = !query.value;
  $('message').hidden = !!visible.length;
  $('messageText').textContent = visible.length ? '' : 'No matching titles';
  $('reset').hidden = !!visible.length;
  const n = visible.length;
  const stats = $('stats');
  const count = visible.reduce((sum, f) => sum + f.contents.length, 0);
  const titles = element('span');
  titles.append(element('strong', '', String(n)), n === 1 ? ' title' : ' titles');
  const discs = element('span');
  discs.append(element('strong', '', String(count)), count === 1 ? ' disc' : ' discs');
  stats.replaceChildren(titles, discs);
  setTabStop(0);
  shelf.scrollTo({left: 0, behavior: 'instant'});
  measure();
}

function clearSearch() {
  query.value = '';
  filterShelf();
  query.focus();
}

// Offsets are measured only on layout changes. Scrolling updates the slider
// and range without walking the DOM or repainting any jackets.
function measure() {
  const inset = parseFloat(getComputedStyle(shelf).paddingLeft);
  const left = shelf.getBoundingClientRect().left;
  for (const film of visible) {
    const rect = film.slot.getBoundingClientRect();
    film.left = rect.left - left + shelf.scrollLeft;
    film.right = film.left + rect.width;
  }
  extent = Math.max(0, shelf.scrollWidth - shelf.clientWidth);
  pageSize = Math.max(1, shelf.clientWidth - 2 * inset);
  const total = extent + pageSize;
  $('rail').style.setProperty('--handle', pageSize / total * 100 + '%');
  $('rail').classList.toggle('static', !extent);
  position.disabled = !extent;
  position.max = Math.max(1, extent);
  position.step = 1;
  syncOverview();
}

function syncOverview() {
  frame = 0;
  if (lifted) positionPreview();
  const x = Math.min(extent, Math.max(0, shelf.scrollLeft));
  $('pageLeft').disabled = x < 1;
  $('pageRight').disabled = x >= extent - 1;
  $('rail').style.setProperty('--start', x / (pageSize + extent) * 100 + '%');
  position.value = x;
  if (!visible.length) {
    $('range').replaceChildren();
    return;
  }
  first = visible.findIndex(f => f.right > x + 1);
  last = visible.findLastIndex(f => f.left < x + shelf.clientWidth - 1);
  const shown = first === last ? String(first + 1) : (first + 1) + '–' + (last + 1);
  $('range').replaceChildren(element('strong', '', shown), ' of ', element('strong', '', String(visible.length)));
  position.setAttribute('aria-valuetext', 'Showing ' + shown + ' of ' + visible.length);
  if (!shelf.contains(document.activeElement) && !reader.open && (focusIndex < first || focusIndex > last)) {
    setTabStop(first);
  }
}

function moveTo(x, smooth = true) {
  shelf.scrollTo({left: x, behavior: smooth && !reduced.matches ? 'smooth' : 'instant'});
}
function reveal(film) {
  const x = shelf.scrollLeft, margin = 14;
  if (film.left < x + margin || film.right > x + shelf.clientWidth - margin) {
    moveTo((film.left + film.right - shelf.clientWidth) / 2, false);
  }
}
function focusCase(i) {
  const film = visible[i];
  if (!film) return;
  reveal(film);
  film.slot.focus({preventScroll: true});
}
shelf.addEventListener('scroll', () => {
  if (!frame) frame = requestAnimationFrame(syncOverview);
}, {passive: true});
shelf.addEventListener('wheel', event => {
  if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
  const delta = event.deltaY * (event.deltaMode === 1 ? 20 : event.deltaMode === 2 ? pageSize : 1);
  if (delta > 0 ? shelf.scrollLeft >= extent - .5 : shelf.scrollLeft <= .5) return;
  event.preventDefault();
  shelf.scrollLeft += delta;
}, {passive: false});
$('pageLeft').onclick = () => moveTo(shelf.scrollLeft - pageSize);
$('pageRight').onclick = () => moveTo(shelf.scrollLeft + pageSize);

// Keep the grabbed part of the outlined window underneath the pointer.
let drag = null;
function scrub(event) {
  if (event.pointerId !== drag?.id) return;
  const fraction = (event.clientX - drag.left - drag.grab) / drag.travel;
  moveTo(fraction * extent, false);
}
position.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !extent) return;
  event.preventDefault();
  const box = position.getBoundingClientRect();
  const handle = $('window').getBoundingClientRect();
  const offset = event.clientX - handle.left;
  drag = { id: event.pointerId, left: box.left, travel: box.width - handle.width,
    grab: offset >= 0 && offset <= handle.width ? offset : handle.width / 2 };
  position.setPointerCapture(event.pointerId);
  scrub(event);
});
position.onpointermove = scrub;
position.onlostpointercapture = () => { drag = null; };
position.oninput = () => { if (!drag) moveTo(Number(position.value), false); };
position.onkeydown = event => {
  const x = shelf.scrollLeft;
  const targets = {ArrowLeft: x - 40, ArrowRight: x + 40, PageUp: x - pageSize, PageDown: x + pageSize,
    Home: 0, End: extent};
  if (Object.hasOwn(targets, event.key)) {
    event.preventDefault();
    moveTo(targets[event.key], false);
  }
};
query.oninput = filterShelf;
$('clear').onclick = $('reset').onclick = clearSearch;
query.onkeydown = event => {
  if (event.key === 'Escape' && query.value) {
    event.preventDefault();
    clearSearch();
  } else if (event.key === 'ArrowDown' || event.key === 'Enter') {
    event.preventDefault();
    if (visible.length === 1 && event.key === 'Enter') openFilm(visible[0]);
    else focusCase(0);
  }
};
new ResizeObserver(measure).observe(shelf);

function runtime(value) {
  if (!value) return '';
  const m = Number(value);
  if (!Number.isFinite(m)) return value;
  return [m >= 60 ? Math.floor(m / 60) + 'h' : '', m % 60 ? m % 60 + 'm' : ''].filter(Boolean).join(' ');
}
function describe(film) {
  const at = visible.indexOf(film);
  $('previous').disabled = at <= 0;
  $('next').disabled = at === visible.length - 1;
  $('counter').replaceChildren(element('strong', '', String(at + 1)), ' of ' + visible.length);
  $('filmTitle').textContent = film.title;
  $('letterboxd').replaceChildren(Letterboxd.render(film));
  $('facts').replaceChildren(...[film.year, runtime(film.runtime), film.format]
    .filter(Boolean).map(value => element('span', '', value)));
  const metadata = $('metadata');
  metadata.replaceChildren();
  function add(label, value) {
    if (value) metadata.append(element('dt', '', label), element('dd', '', value));
  }
  const directors = list(film.director);
  add(directors.length === 1 ? 'Director' : 'Directors', directors.join(', '));
  const types = new Map();
  for (const type of film.contents) types.set(type, (types.get(type) || 0) + 1);
  const discs = Array.from(types, ([key, n]) => n === 1 ? key : n + ' × ' + key);
  add(film.contents.length === 1 ? 'Disc' : 'Discs', discs.join('  ·  '));
  add('Packaging', film.packaging);
  add('Edition', film.edition);
  add('Tags', list(film.tags).join(', '));
  add('Status', film.status);
  $('notes').textContent = film.notes;
}

function enlargeCover(enlarge) {
  object.classList.toggle('enlarged', enlarge);
  const poster = object.querySelector('.portrait[data-poster]');
  $('zoomLabel').textContent = enlarge ? 'Show open case' : poster ? 'Enlarge poster' : 'Enlarge cover';
}
$('zoom').onclick = () => {
  cancelMotion();
  enlargeCover(!object.classList.contains('enlarged'));
  reader.scrollTop = 0;
};

async function buildCase(film) {
  object.className = film.material;
  $('zoom').hidden = true;
  $('artNote').hidden = true;
  object.style.setProperty('--proportion', (270 + film.mm) / film.height);
  object.style.setProperty('--binding', 100 * film.mm / (270 + film.mm) + '%');
  object.style.setProperty('--thick', film.mm * 100 / 135 + '%');
  object.style.setProperty('--lid-width', 13500 / film.mm + '%');
  object.style.setProperty('--jacket', film.ink.background);
  object.style.setProperty('--ink', film.ink.color);
  object.replaceChildren($('book').content.cloneNode(true));
  const binding = object.querySelector('.binding');
  binding.width = film.canvas.width;
  binding.height = film.canvas.height;
  binding.getContext('2d').drawImage(film.canvas, 0, 0);
  const title = object.querySelector('.discTitle');
  title.textContent = film.title;
  if (film.title.length > 28) title.style.fontSize = '1.6cqw';
  object.querySelector('.discType').textContent = film.format || film.contents[0] || '';
  const prints = object.querySelectorAll('.print');
  for (const print of prints) print.append(titleArt(film));
  // Each load owns its two print nodes. A late response cannot overwrite
  // a different title when someone moves rapidly through the collection.
  const cover = film.face.querySelector('img') || await Spines.front(film);
  if (selected !== film || !object.contains(prints[0])) return;
  film.face.replaceChildren();
  if (!cover || cover.dataset.poster) {
    $('artNote').textContent = cover ? 'Showing the film poster. The matching DVD cover is unavailable.'
      : 'Showing a title design. The matching cover is unavailable.';
    $('artNote').hidden = false;
  }
  if (!cover) return;
  for (const print of prints) print.replaceChildren(cover.cloneNode());
  const portrait = cover.cloneNode();
  portrait.className = 'portrait';
  object.append(portrait);
  enlargeCover(false);
  $('zoom').hidden = false;
}

// The tray's left edge is the pivot. The closed lid is one spine thickness
// in front of it. First turn the entire box from spine-out to cover-out,
// then unfold the hinge between the two leaves and swing the front lid left.
function handleCase(film, reverse = false, progress = 1, liftedSpine = null) {
  if (reduced.matches || !object.animate) return [];
  const slot = liftedSpine || film.slot.getBoundingClientRect(), box = object.getBoundingClientRect();
  const unit = box.width / (270 + film.mm);
  const d = unit * 135, t = unit * film.mm;
  const x = slot.left - box.left - d - t;
  const y = slot.top + slot.height / 2 - box.top - box.height / 2;
  const scale = slot.height / box.height;
  const angle = liftedSpine && !liftedSpine.turned ? 73 : 90;
  const upright = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ') rotateY(' + angle + 'deg)';
  const front = 'translate3d(' + (-(d + t) / 2) + 'px,0,0) scale(1) rotateY(-4deg)';
  const flat = 'translate3d(0,0,0) scale(1) rotateY(0deg)';
  // The lid is attached to the free edge of the hinge. Its rotation is
  // relative to that edge, keeping the two pieces joined throughout.
  const closedLid = 'rotateY(-90deg)';
  const openLid = 'rotateY(-171deg)';
  const duration = reverse ? 545 : 880;
  function motion(part, from, middle, to, pivot) {
    const animation = object.querySelector(part).animate([
      {transform: from, easing: 'cubic-bezier(.22,.62,.25,1)'},
      {transform: middle, offset: pivot, easing: 'cubic-bezier(.45,0,.18,1)'},
      {transform: to}
    ], {duration, direction: reverse ? 'reverse' : 'normal', fill: 'both'});
    if (reverse) animation.currentTime = duration * (1 - progress);
    return animation;
  }
  return [
    motion('.volume', upright, front, flat, .43),
    motion('.lid', closedLid, closedLid, openLid, .47),
    motion('.hinge', 'rotateY(90deg)', 'rotateY(90deg)', 'rotateY(0deg)', .47)
  ];
}
function cancelMotion() {
  for (const animation of object.getAnimations({subtree: true})) animation.cancel();
}

function showCase(film) {
  if (returning) finishReturn();
  const changing = reader.open;
  let liftedSpine = null;
  if (lifted === film && !reduced.matches) {
    const rect = film.slot.querySelector('.spine').getBoundingClientRect();
    liftedSpine = {left: rect.left, top: rect.top, height: rect.height, turned: film.slot.classList.contains('turned')};
  }
  if (selected) selected.slot.classList.remove('away');
  selected = film;
  lift(null);
  if (!visible.includes(film)) {
    query.value = '';
    filterShelf();
  }
  moveTo(shelf.scrollLeft, false);
  reveal(film);
  setTabStop(visible.indexOf(film));
  describe(film);
  buildCase(film);
  film.slot.classList.add('away');
  document.title = film.title + ' · ' + pageTitle;
  if (!changing) reader.showModal();
  reader.scrollTop = 0;
  if (!changing) handleCase(film, false, 1, liftedSpine);
}

function finishReturn() {
  if (!returning) return;
  cancelMotion();
  returning.slot.classList.remove('away');
  returning = null;
  object.replaceChildren();
  object.removeAttribute('style');
  $('zoom').before(object);
}

function putBack() {
  if (!selected) return;
  const film = selected;
  selected = null;
  document.title = pageTitle;
  enlargeCover(false);
  const rect = object.getBoundingClientRect();
  const flying = object.querySelector('.volume').getAnimations()[0];
  const progress = flying?.effect.getComputedTiming().progress ?? 1;
  cancelMotion();
  returning = film;
  reader.close();
  // The address and the accessible page change together. Only the returning
  // 3D object survives briefly, with no input capture or stale dialog controls.
  document.body.append(object);
  Object.assign(object.style, {position: 'fixed', left: rect.left + 'px', top: rect.top + 'px',
    width: rect.width + 'px', height: rect.height + 'px', margin: '0', pointerEvents: 'none', zIndex: 8});
  focusCase(visible.indexOf(film));
  lift(null);
  if (rect.bottom < 0 || progress <= .02) return finishReturn();
  const animations = handleCase(film, true, progress);
  if (animations.length) animations[0].onfinish = () => {
    if (returning === film && animations[0].playState === 'finished') finishReturn();
  };
  else finishReturn();
}

// Exactly one history entry per visit to a case, no matter how many arrows
// are used. Never change a URL in an animation callback.
function address(key) {
  const url = new URL(location.href);
  url.hash = '';
  if (key) url.searchParams.set('film', key);
  else url.searchParams.delete('film');
  return url;
}
function route() {
  closing = false;
  // The original shelf shared case links as /shelf/#<id>.
  const key = new URL(location.href).searchParams.get('film') ?? (location.hash.slice(1) || null);
  const film = films.find(f => f.key === key);
  if (film) {
    if (history.state?.shelfCase !== key) {
      history.replaceState(null, '', address());
      history.pushState({shelfCase: key}, '', address(key));
    }
    showCase(film);
  } else {
    if (key !== null) history.replaceState(null, '', address());
    putBack();
  }
}
function openFilm(film) {
  if (!film || closing || film === selected) return;
  const state = {shelfCase: film.key};
  if (selected) history.replaceState(state, '', address(film.key));
  else history.pushState(state, '', address(film.key));
  showCase(film);
}
function closeFilm() {
  if (closing || !selected) return;
  closing = true;
  history.back();
}
function step(delta) { openFilm(visible[visible.indexOf(selected) + delta]); }
$('close').onclick = closeFilm;
$('previous').onclick = () => step(-1);
$('next').onclick = () => step(1);
reader.oncancel = event => {
  event.preventDefault();
  closeFilm();
};
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  const key = event.key;
  if (reader.open) {
    if (key === 'Escape') closeFilm();
    else if (key === 'ArrowLeft') step(-1);
    else if (key === 'ArrowRight') step(1);
    else return;
  } else if (key === 'Escape' && lifted) {
    lift(null);
  } else if (key === '/' && event.target !== query && !query.disabled) {
    query.focus();
    query.select();
  } else if (shelf.contains(event.target)) {
    const directions = {ArrowLeft: focusIndex - 1, ArrowRight: focusIndex + 1, Home: 0, End: visible.length - 1};
    if (!Object.hasOwn(directions, key)) return;
    focusCase(directions[key]);
  } else return;
  event.preventDefault();
});
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    finishReturn();
    cancelMotion();
  }
});

async function loadCollection() {
  $('reset').hidden = true;
  $('messageText').textContent = 'Loading films…';
  try {
    const response = await fetch('collection.csv');
    if (!response.ok) throw new Error('Collection unavailable');
    // Preserve the original row index for spine artwork and existing deep links.
    films = parseCSV(await response.text()).map(makeFilm).sort((a, b) =>
      byTitle.compare(a.sortTitle, b.sortTitle) || Number(a.year) - Number(b.year));
    if (!films.length) throw new Error('Empty collection');
    query.disabled = false;
    $('reset').textContent = 'Clear search';
    $('reset').onclick = clearSearch;
    filterShelf();
    films.forEach(Spines.init);
    window.addEventListener('popstate', route);
    route();
  } catch (error) {
    console.error(error);
    $('message').hidden = false;
    $('messageText').textContent = 'Couldn’t load the film collection.';
    $('reset').textContent = 'Try again';
    $('reset').hidden = false;
    $('reset').onclick = loadCollection;
  }
}
loadCollection();
