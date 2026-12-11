// Reads collection.csv. Used by the page (shelf.js) and by art.mjs.
(function (global) {
  'use strict';
  // A row's id names its image files. Left blank, it comes from the title and year.
  global.shelfId = (row) => row.id || `${row.title} ${row.year || ''}`.toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // keep() decides which rows survive. The shelf and art.mjs want rows with a
  // title; lookup.mjs reads scan files, whose rows have only a barcode.
  global.parseShelfCSV = function (text, keep) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    text = text.replace(/^\uFEFF/, ''); // Excel adds an invisible mark at the start
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }

    const header = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    return rows
      .map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] || '').trim()])))
      .filter(keep || ((r) => r.title));
  };
})(globalThis);
