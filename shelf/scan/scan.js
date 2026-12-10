// Scan — reads disc barcodes with the phone camera and builds rows for
// collection.csv. Nothing is sent anywhere unless a relay address is set, and
// the list lives only in this browser until it is handed off.
(function () {
  'use strict';

  const ZX = globalThis.ZXingWASM;
  const STORE = 'shelf.scan.v1';
  const RELAY = 'shelf.scan.relay';

  // The columns of collection.csv, so a saved file can go straight into it.
  const COLUMNS = ['id', 'title', 'year', 'format', 'discs', 'packaging', 'edition',
    'director', 'runtime', 'tags', 'status', 'spine_mm', 'notes', 'upc'];

  // The things a barcode cannot tell us. Tapping beats typing on a phone.
  const PICKERS = [
    { key: 'format', label: 'Disc', options: ['Blu-ray', '4K UHD', 'DVD'] },
    { key: 'packaging', label: 'Case', options: ['Standard', 'SteelBook', 'Digipak', 'Box set'] },
    { key: 'status', label: 'Status', options: ['Watched', 'Unwatched', 'Sealed', 'Loaned out'] },
  ];

  const el = (id) => document.getElementById(id);
  const ui = {
    frame: el('frame'), video: el('video'), cover: el('cover'), start: el('start'),
    stop: el('stop'), torch: el('torch'), photo: el('photo'), status: el('status'),
    count: el('count'), list: el('list'), empty: el('empty'), clear: el('clear'),
    exportBox: el('export'), share: el('share'), download: el('download'), copy: el('copy'),
    relay: el('relay'), relayNote: el('relay-note'), row: el('row'),
  };

  let items = [];
  let stream = null, track = null, wakeLock = null;
  let scanning = false, reading = false;
  let lastHit = { upc: '', at: 0 };
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  /* ------------------------------------------------------------------ *
   * The barcode reader
   * ------------------------------------------------------------------ */

  // The reader's engine is a file next to this one, not a download from
  // elsewhere, so the page keeps working whatever happens to a CDN.
  const base = (document.currentScript && document.currentScript.src) || location.href;
  let engine = null;
  function readerReady() {
    if (!engine) {
      engine = ZX.prepareZXingModule({
        overrides: {
          locateFile: (path, prefix) => path.endsWith('.wasm')
            ? new URL('reader/zxing_reader.wasm', base).href
            : prefix + path,
        },
        fireImmediately: true,
      });
    }
    return engine;
  }

  const READER = {
    formats: ['EAN-13', 'UPC-A', 'EAN-8', 'UPC-E'],
    tryHarder: true, tryRotate: true, tryInvert: false, maxNumberOfSymbols: 1,
  };

  // A product barcode ends in a check digit. Working it out ourselves throws
  // away the occasional misread before it reaches the list.
  function checks(digits) {
    if (!/^\d{8}$|^\d{12,13}$/.test(digits)) return false;
    const d = digits.split('').map(Number);
    const check = d.pop();
    let sum = 0;
    for (let i = d.length - 1, odd = true; i >= 0; i--, odd = !odd) sum += d[i] * (odd ? 3 : 1);
    return (10 - (sum % 10)) % 10 === check;
  }

  async function decode(source) {
    const results = await ZX.readBarcodes(source, READER);
    for (const r of results || []) {
      const text = String(r.text || '').replace(/\D/g, '');
      if (checks(text)) return text;
    }
    return null;
  }

  /* ------------------------------------------------------------------ *
   * The camera
   * ------------------------------------------------------------------ */

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return say('This browser has no camera to offer. Use "Read a photo" instead.', 'bad');
    }
    ui.start.disabled = true;
    say('Starting the camera.');
    try {
      await readerReady();
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 }, height: { ideal: 1080 },
        },
        audio: false,
      });
    } catch (err) {
      ui.start.disabled = false;
      const name = err && err.name;
      if (name === 'NotAllowedError') return say('The camera was blocked. Allow it for this page in the browser’s settings, then start again.', 'bad');
      if (name === 'NotFoundError') return say('No camera found on this device.', 'bad');
      return say('The camera would not start. Use "Read a photo" instead.', 'bad');
    }

    ui.video.srcObject = stream;
    try { await ui.video.play(); } catch (_) { /* some browsers start it themselves */ }
    track = stream.getVideoTracks()[0] || null;

    ui.cover.hidden = true;
    ui.frame.classList.remove('idle');
    ui.stop.hidden = false;
    ui.start.disabled = false;
    scanning = true;
    say('Looking for a barcode.');
    keepAwake();
    showTorch();
    tick();
  }

  function stopCamera() {
    scanning = false;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null; track = null;
    ui.video.srcObject = null;
    ui.cover.hidden = false;
    ui.frame.classList.add('idle');
    ui.stop.hidden = true;
    ui.torch.hidden = true;
    ui.start.textContent = 'Start camera';
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    say('Camera off.');
  }

  async function keepAwake() {
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch (_) { wakeLock = null; }
  }

  function showTorch() {
    const caps = track && track.getCapabilities ? track.getCapabilities() : {};
    if (!caps || !('torch' in caps)) return;
    ui.torch.hidden = false;
    ui.torch.textContent = 'Light on';
    ui.torch.onclick = async () => {
      const on = ui.torch.textContent === 'Light on';
      try {
        await track.applyConstraints({ advanced: [{ torch: on }] });
        ui.torch.textContent = on ? 'Light off' : 'Light on';
      } catch (_) { ui.torch.hidden = true; }
    };
  }

  // Read the band inside the guide, at the camera's own detail, about six
  // times a second. Reading the whole frame is slower and no more accurate.
  async function tick() {
    if (!scanning) return;
    const v = ui.video;
    if (!reading && v.readyState >= 2 && v.videoWidth) {
      reading = true;
      try {
        const w = Math.round(v.videoWidth * 0.84);
        const h = Math.round(v.videoHeight * 0.64);
        canvas.width = w; canvas.height = h;
        ctx.drawImage(v, Math.round((v.videoWidth - w) / 2), Math.round((v.videoHeight - h) / 2),
          w, h, 0, 0, w, h);
        const found = await decode(ctx.getImageData(0, 0, w, h));
        if (found) await collect(found);
      } catch (_) { /* a dropped frame is nothing to report */ }
      reading = false;
    }
    setTimeout(tick, 160);
  }

  async function fromPhoto(file) {
    if (!file) return;
    say('Reading the photo.');
    try {
      await readerReady();
      const found = await decode(file);
      if (found) await collect(found);
      else say('No barcode in that photo. Fill the frame with it and try again.', 'bad');
    } catch (_) {
      say('That photo could not be read.', 'bad');
    }
    ui.photo.value = '';
  }

  /* ------------------------------------------------------------------ *
   * Collecting
   * ------------------------------------------------------------------ */

  // A 12-digit code printed in the US and the same code read as 13 digits are
  // the same disc, so they are compared on the longer form.
  const sameAs = (upc) => (upc.length === 12 ? '0' + upc : upc);

  async function collect(upc) {
    // The camera sees the same barcode many times a second. Only the first
    // reading in a couple of seconds is worth a sound.
    const repeat = lastHit.upc === sameAs(upc) && Date.now() - lastHit.at < 2500;
    lastHit = { upc: sameAs(upc), at: Date.now() };
    const already = items.find((it) => sameAs(it.upc) === sameAs(upc));
    if (already) {
      if (!repeat) {
        beep(220);
        flash(already);
        say('Already on the list: ' + label(already));
      }
      return;
    }
    const item = { k: String(Date.now()) + Math.random().toString(36).slice(2, 6), upc, title: '', year: '', format: '', packaging: '', status: '', notes: '' };
    items.unshift(item);
    save();
    addRow(item, true);
    hit();
    beep(880);
    say('Added ' + upc, 'good');
    const found = await lookup(upc);
    if (found && !item.title) {
      item.title = found.title;
      if (found.year) item.year = found.year;
      if (found.format) item.format = found.format;
      if (found.packaging) item.packaging = found.packaging;
      save();
      refreshRow(item);
      say('Added ' + found.title, 'good');
    }
  }

  function hit() {
    ui.frame.classList.add('hit');
    setTimeout(() => ui.frame.classList.remove('hit'), 450);
    // Only after a tap: before one, a phone refuses and complains.
    const tapped = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    if (navigator.vibrate && tapped) navigator.vibrate(60);
  }

  let audio = null;
  function beep(hz) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = hz;
      gain.gain.value = 0.06;
      osc.connect(gain).connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + 0.09);
    } catch (_) { /* a silent phone is fine */ }
  }

  /* ------------------------------------------------------------------ *
   * Looking a barcode up
   * ------------------------------------------------------------------ */

  // The relay is a small service of Jonas's own that asks a product database
  // and answers with a title. Without one the page keeps the numbers alone.
  async function lookup(upc) {
    const url = (ui.relay.value || '').trim();
    if (!url) return null;
    try {
      const sep = url.includes('?') ? '&' : '?';
      const res = await fetch(url + sep + 'upc=' + encodeURIComponent(upc), {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      const row = (data && data.items && data.items[0]) || data || {};
      const title = String(row.title || row.name || '').trim();
      if (!title) return null;
      return { title, ...guess(title) };
    } catch (_) {
      ui.relayNote.textContent = 'That relay did not answer. The numbers are still being recorded.';
      return null;
    }
  }

  // A listing title often says what the disc is. A guess the wrong way round
  // is easy to fix with a tap, and most are right.
  function guess(title) {
    const t = title.toLowerCase();
    const out = {};
    const m = t.match(/\b(19\d\d|20\d\d)\b/);
    if (m) out.year = m[1];
    if (/4k|uhd|ultra hd/.test(t)) out.format = '4K UHD';
    else if (/blu-?ray/.test(t)) out.format = 'Blu-ray';
    else if (/\bdvd\b/.test(t)) out.format = 'DVD';
    if (/steel\s?book/.test(t)) out.packaging = 'SteelBook';
    else if (/digi\s?pak|digi\s?pack/.test(t)) out.packaging = 'Digipak';
    else if (/box ?set|collection set|complete series/.test(t)) out.packaging = 'Box set';
    return out;
  }

  /* ------------------------------------------------------------------ *
   * The list
   * ------------------------------------------------------------------ */

  const nodes = new Map();

  function label(item) { return item.title || item.upc; }

  function sub(item) {
    // The heading already shows the barcode when there is no title yet.
    const bits = item.title ? [item.upc] : [];
    [item.year, item.format, item.packaging, item.status].forEach((v) => { if (v) bits.push(v); });
    return bits.length ? bits.join(' · ') : 'Tap to add what the barcode cannot say';
  }

  function addRow(item, fresh) {
    const node = ui.row.content.firstElementChild.cloneNode(true);
    const title = node.querySelector('.item-title');
    const open = node.querySelector('.item-open');
    const body = node.querySelector('.item-body');
    const fTitle = node.querySelector('.f-title');
    const fYear = node.querySelector('.f-year');
    const fNotes = node.querySelector('.f-notes');

    open.addEventListener('click', () => {
      body.hidden = !body.hidden;
      open.setAttribute('aria-expanded', String(!body.hidden));
    });
    open.setAttribute('aria-expanded', 'false');

    node.querySelector('.item-drop').addEventListener('click', () => {
      items = items.filter((it) => it.k !== item.k);
      save();
      node.remove();
      nodes.delete(item.k);
      tally();
    });

    const bind = (input, key) => {
      input.value = item[key] || '';
      input.addEventListener('input', () => {
        item[key] = input.value.trim();
        save();
        paint();
      });
    };
    bind(fTitle, 'title');
    bind(fYear, 'year');
    bind(fNotes, 'notes');

    const pickers = node.querySelector('.pickers');
    PICKERS.forEach((p) => {
      const box = document.createElement('div');
      box.className = 'picker';
      const name = document.createElement('span');
      name.className = 'picker-label';
      name.textContent = p.label;
      const chips = document.createElement('div');
      chips.className = 'picker-chips';
      p.options.forEach((option) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chip';
        chip.textContent = option;
        chip.setAttribute('aria-pressed', String(item[p.key] === option));
        chip.addEventListener('click', () => {
          item[p.key] = item[p.key] === option ? '' : option;
          save();
          chips.querySelectorAll('.chip').forEach((c) => {
            c.setAttribute('aria-pressed', String(c.textContent === item[p.key]));
          });
          paint();
        });
        chips.append(chip);
      });
      box.append(name, chips);
      pickers.append(box);
    });

    function paint() {
      title.textContent = label(item);
      title.classList.toggle('unknown', !item.title);
      node.querySelector('.item-sub').textContent = sub(item);
      fTitle.value = item.title || '';
      fYear.value = item.year || '';
    }
    paint();
    nodes.set(item.k, { node, paint });

    ui.list.prepend(node);
    if (fresh) {
      node.classList.add('fresh');
      setTimeout(() => node.classList.remove('fresh'), 1200);
    }
    tally();
  }

  function refreshRow(item) {
    const entry = nodes.get(item.k);
    if (entry) entry.paint();
  }

  function tally() {
    const n = items.length;
    ui.count.textContent = n === 0 ? 'Nothing scanned yet'
      : n === 1 ? '1 disc scanned' : n + ' discs scanned';
    ui.empty.hidden = n > 0;
    ui.clear.hidden = n === 0;
    ui.exportBox.hidden = n === 0;
  }

  function say(text, kind) {
    ui.status.textContent = text;
    ui.status.className = 'status' + (kind ? ' ' + kind : '');
  }

  function flash(item) {
    const entry = nodes.get(item.k);
    if (!entry) return;
    entry.node.classList.add('fresh');
    setTimeout(() => entry.node.classList.remove('fresh'), 1200);
  }

  /* ------------------------------------------------------------------ *
   * Keeping and handing off
   * ------------------------------------------------------------------ */

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(items)); } catch (_) { /* full or private */ }
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || '[]');
      if (Array.isArray(raw)) {
        items = raw.filter((it) => it && typeof it.upc === 'string');
        items.forEach((it) => { if (!it.k) it.k = it.upc; });
      }
    } catch (_) { items = []; }
  }

  function cell(value) {
    const v = value == null ? '' : String(value);
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }

  function toCSV() {
    const lines = [COLUMNS.join(',')];
    // Oldest first, so the file reads in the order the shelf was walked.
    items.slice().reverse().forEach((it) => {
      lines.push(COLUMNS.map((c) => cell(it[c] || '')).join(','));
    });
    return lines.join('\n') + '\n';
  }

  function filename() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return 'shelf-scan-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.csv';
  }

  function download() {
    const blob = new Blob([toCSV()], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename();
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    say('Saved ' + filename() + '.');
  }

  async function shareFile() {
    const file = new File([toCSV()], filename(), { type: 'text/csv' });
    try {
      await navigator.share({ files: [file], title: filename() });
      say('Sent.');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      download();
    }
  }

  async function copyCSV() {
    try {
      await navigator.clipboard.writeText(toCSV());
      say('Copied ' + items.length + ' rows.', 'good');
    } catch (_) {
      say('This browser would not let the page copy. Use Save file instead.', 'bad');
    }
  }

  /* ------------------------------------------------------------------ *
   * Wiring
   * ------------------------------------------------------------------ */

  ui.frame.classList.add('idle');
  load();
  items.slice().reverse().forEach((it) => addRow(it, false));
  tally();

  try {
    const saved = localStorage.getItem(RELAY);
    if (saved) ui.relay.value = saved;
  } catch (_) { /* nothing saved */ }
  ui.relay.addEventListener('change', () => {
    ui.relayNote.textContent = '';
    try { localStorage.setItem(RELAY, ui.relay.value.trim()); } catch (_) { /* fine */ }
  });

  ui.start.addEventListener('click', startCamera);
  ui.stop.addEventListener('click', stopCamera);
  ui.photo.addEventListener('change', () => fromPhoto(ui.photo.files && ui.photo.files[0]));
  ui.download.addEventListener('click', download);
  ui.copy.addEventListener('click', copyCSV);
  ui.clear.addEventListener('click', () => {
    if (!window.confirm('Remove all ' + items.length + ' scanned discs from this list?')) return;
    items = [];
    save();
    ui.list.textContent = '';
    nodes.clear();
    tally();
    say('List cleared.');
  });

  if (navigator.canShare) {
    try {
      if (navigator.canShare({ files: [new File(['a'], 'a.csv', { type: 'text/csv' })] })) {
        ui.share.hidden = false;
        ui.share.addEventListener('click', shareFile);
      }
    } catch (_) { /* no file sharing here */ }
  }

  // A tab left scanning in the background wakes the camera for nothing.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && stream) stopCamera();
  });
})();
