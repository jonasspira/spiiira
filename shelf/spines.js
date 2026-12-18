/* All measurements inside paint() are millimetres. Only small, local
   images are used for the spines. Full covers load on demand. */
const Spines = (() => {
  const scans = new Set(['ratatouille-2007', 'toy-story-3-2010']);
  const type = {
    condensed: '900 40px Impact, Haettenschweiler, "Arial Narrow", sans-serif',
    bold: '900 40px "Arial Black", "Helvetica Neue", Arial, sans-serif',
    italic: 'italic 900 40px "Arial Black", Arial, sans-serif',
    serif: 'bold 40px Georgia, "Times New Roman", serif',
    roman: '40px "Times New Roman", serif',
    script: 'bold italic 40px "Brush Script MT", "Apple Chancery", Georgia, serif',
    round: 'bold 40px "Gill Sans", "Trebuchet MS", sans-serif',
    clean: '500 40px "Helvetica Neue", Arial, sans-serif',
    typewriter: 'bold 40px "Courier New", monospace'
  };
  // Art direction for this run of jackets. Only inks, lettering and layout
  // live here. Titles, formats and all other data come from the CSV.
  const inks = {
    'the-royal-tenenbaums': 'f2dfbb b32824 clean spaced',
    'rudolph-the-red-nosed-reindeer': 'b61721 fff3ce script',
    'saturday-night-live-a-very-gilly-christmas': 'f6ecd7 b41c22 bold',
    'the-shining': 'e9e7df 18181b condensed caps',
    'singin-in-the-rain': 'f7bd26 194a78 script',
    'sinners': '230f12 e6b570 roman spaced',
    'spider-man-into-the-spider-verse': '132033 f74241 italic caps',
    'this-is-spinal-tap': '151619 f1eddd bold caps',
    'that-thing-you-do': 'ebdeac bc2121 italic',
    'toy-story': '1589d0 ffe129 bold toy',
    'toy-story-2': '136cb9 ffe129 bold toy',
    'toy-story-3': '0074bd ffe129 bold toy',
    'toy-story-4': '28a5e1 ffe129 bold toy',
    'troll-2': '24231e e09653 serif caps',
    'the-trouble-with-harry': 'e3d7bb 992e21 serif',
    'national-lampoons-vacation': '1d65a4 f9e9cf italic',
    'vertigo': 'e94724 241b19 condensed spaced',
    'wall-e': 'd3dde0 233142 bold robot',
    'waynes-world': '242132 e9dfa1 bold caps',
    'white-christmas': 'a11720 fff4db script',
    'winnebago-man': 'e6b638 202225 condensed caps',
    'with-great-power-the-stan-lee-story': '22222b f1d34a italic caps',
    'la-la-land': '193770 f0d7a4 roman spaced',
    'the-martian': 'af4c2a f7e8d2 clean spaced',
    'mary-poppins-returns': '22659a f7cf6d script',
    'mighty-morphin-power-rangers-the-movie': '181921 ebd38c italic caps',
    'the-mitchells-vs-the-machines': 'ef5037 fff1de bold caps',
    'monsters-university': '104094 f4f2e9 serif caps',
    'the-nightmare-before-christmas': '252134 dab5e2 roman',
    'oceans-11': 'ce372a f7e2b3 bold caps',
    'oceans-eleven': 'e9e5d9 bc1a1d bold caps',
    'oceans-twelve': 'b31622 f5eede bold caps',
    'oceans-thirteen': '191a1c ed4230 bold caps',
    'paddington': 'eac645 96281d serif',
    'pee-wees-big-adventure': 'd71a26 f9ead7 round',
    'pirates-of-the-caribbean-the-curse-of-the-black-pearl': '24221e e5c995 serif',
    'pixar-short-films-collection-volume-1': 'f5e6bb 133f65 roman',
    'playtime': 'bcd7dc 202e47 clean',
    'poltergeist': '121627 c5e7fa serif spaced',
    '28-days-later': 'a5111c e9d9b7 condensed',
    '28-weeks-later': 'd6cdb6 a81a20 condensed',
    'alice-in-wonderland': '21467a f5d988 script',
    'all-that-jazz': '171721 e2b97d bold caps',
    'andre': '73c9de 17345b serif',
    'apollo-13': '121521 ecedec clean spaced',
    'away-we-go': 'efddae 63342b typewriter',
    'barbie': 'e84091 fcf0ef script',
    'barry-lyndon': 'eee9d9 16171a roman spaced',
    'best-in-show': '70508c f7eece bold',
    'blow-up': 'b02216 f1dfbd condensed caps',
    'a-bugs-life': '57a74c fff4bd round',
    'chitty-chitty-bang-bang': 'f4e4c5 ab2323 italic',
    'a-christmas-story': '832324 f9db90 serif',
    'national-lampoons-christmas-vacation': '17457c f6dd89 italic',
    'close-encounters-of-the-third-kind': '121d2d b4d9eb clean spaced',
    'clue': '1b2653 edcb6b serif caps',
    'the-darjeeling-limited': 'e9b04a 71331f round spaced',
    'dune-part-two': 'b54c27 f9d6ad clean spaced',
    'ed-wood': '1b1b1e e3ded3 script',
    'elf': '257343 f4dc78 round',
    'e-t-the-extra-terrestrial': '152d5b dde6f6 serif',
    'the-grand-budapest-hotel': 'eaa4a7 5c222d serif spaced',
    'ghost-world': '86c8bc 1d2524 bold caps',
    'goldeneye': '1c1924 dba85d serif',
    'dr-seuss-the-grinch': '96c54e a20c19 round',
    'harriet-the-spy': 'ecbf55 351e21 typewriter',
    'halloween': '17161a ef9b41 condensed caps',
    'harry-potter-8-film-collection': '172434 e2c18c serif',
    'hocus-pocus': '3e234e e1b068 serif',
    'the-holdovers': 'd8ba81 702718 serif',
    'home-alone': '92221c ffdf89 serif caps',
    'inside-out': '57237b f4e5cc round caps',
    'interstellar': 'd1d7dc 272c30 clean spaced',
    'jaws': 'e8e4d6 d5281c condensed caps',
    'jurassic-park': '1a191c eecc7a bold caps',
    'corpse-bride': '304257 bbe2ec roman',
    'coyote-vs-acme': 'f2c047 ac2311 bold caps',
    'ferris-buellers-day-off': 'd8d4cd a41b16 bold caps',
    'frozen': 'a8d5ea 18417a serif spaced',
    'dr-seuss-how-the-grinch-stole-christmas': '3a6926 f6dfaf round',
    'kikis-delivery-service': 'ae3034 f7e6bb serif',
    'labyrinth': '423347 e1bc80 serif',
    'the-legend-of-ochi': 'e08c39 27231e roman',
    'mission-impossible-dead-reckoning-part-one': '2c2929 f0e3cf italic caps',
    'oceans-8': 'ad131d f6e5d3 bold caps',
    'popstar-never-stop-never-stopping': '31253b f2cf94 bold caps',
    'project-hail-mary': '163f4d efaa65 clean spaced',
    'the-rocky-horror-picture-show': '241c23 f74a45 script',
    'toy-story-5': '227eb8 ffe129 bold toy',
    'wicked': '255444 e0bc74 serif caps',
    'willow': '26252b d6b56a serif caps',
    'the-princess-bride': '8f3035 ebd794 roman'
  };

  // These particular DVD files show other films. Check the actual bytes
  // (FNV-1a for thumb and front) so a replacement works at the same path.
  // Poster substitutes in posters/ come from IMDb (Gilly and Stan Lee),
  // Prime Video (Away We Go and Winnebago Man) and TMDB (the other six).
  const mismatches = {
    'saturday-night-live-a-very-gilly-christmas': [0x2181e32a, 0x3b10d781],
    'the-trouble-with-harry-1955': [0xd79eef8a, 0xc79e8f34],
    'winnebago-man-2009': [0xd34147d9, 0xc565e9b0],
    'with-great-power-the-stan-lee-story-2010': [0xdd834bce, 0xa4814285],
    'mighty-morphin-power-rangers-the-movie-1995': [0x8a9f9258, 0x790c93e5],
    'away-we-go-2009': [0xf0b9fe0c, 0xab3ee2c5],
    'the-darjeeling-limited-2007': [0x9ede96f4, 0xe971b404],
    'ed-wood-1994': [0x7a7323a1, 0xf2c9e539],
    'the-grand-budapest-hotel-2014': [0xfd0eabde, 0x12bfec17],
    'harriet-the-spy-1996': [0x59ecf9f4, 0xb2decc33]
  };

  async function loadArt(film, kind) {
    const file = encodeURIComponent(film.id) + '-' + kind + '.jpg';
    const path = 'images/' + file;
    let poster = false;
    if (kind !== 'spine' && Object.hasOwn(mismatches, film.id)) {
      try {
        const response = await fetch(path);
        if (!response.ok) throw new Error('Missing artwork');
        const bytes = new Uint8Array(await response.arrayBuffer());
        let hash = 0x811c9dc5;
        for (const b of bytes) hash = Math.imul(hash ^ b, 16777619);
        poster = (hash >>> 0) === mismatches[film.id][kind === 'thumb' ? 0 : 1];
      } catch {
        poster = true;
      }
    }
    return new Promise(resolve => {
      const image = new Image();
      image.alt = '';
      image.decoding = 'async';
      if (poster) image.dataset.poster = 'true';
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = poster ? 'posters/' + file : path;
    });
  }

  // Share in-flight requests with the opening animation. Leave completed
  // covers to the browser cache so we don't retain every decoded image.
  function front(film) {
    if (!film.id) return Promise.resolve(null);
    return film.loadingFront ??= loadArt(film, 'front').finally(() => { film.loadingFront = null; });
  }

  // Pick a saturated patch from the middle of the artwork, away from
  // banners and barcodes. New additions work without a jacket entry.
  function swatch(image) {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.drawImage(image, 0, 0, 6, 9);
    const data = ctx.getImageData(0, 2, 6, 5).data;
    let score = -1, rgb = [37, 62, 97];
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const value = Math.max(r, g, b) - Math.min(r, g, b) + g * .08;
      if (value > score) {
        score = value;
        rgb = [r, g, b];
      }
    }
    return rgb;
  }

  function palette(film, art) {
    const slug = film.id.replace(/-\d{4}$/, '');
    const direction = Object.hasOwn(inks, slug) && inks[slug];
    const [base, text, family, style] = (direction || '273550 f2e7d1 serif').split(' ');
    let background = '#' + base;
    if (art) {
      const rgb = swatch(art);
      const tint = direction ? .11 : .35;
      const mix = rgb.map((v, i) => Math.round(v * tint + (1 - tint) * parseInt(base.slice(i * 2, i * 2 + 2), 16)));
      background = 'rgb(' + mix.join(',') + ')';
    }
    return { background, color: '#' + text, family, style };
  }

  // Use real ink bounds and compress only as much as the available space requires.
  function letter(c, text, x, y, inkHeight, maxWidth, font, color, tracking = 0, outline = '') {
    c.save();
    c.font = type[font];
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    if ('letterSpacing' in c) c.letterSpacing = tracking + 'px';
    const m = c.measureText(text);
    const top = m.actualBoundingBoxAscent, bottom = m.actualBoundingBoxDescent;
    const sy = inkHeight / (top + bottom || 32);
    c.translate(x, y);
    c.scale(Math.min(sy, maxWidth / (m.width + 3)), sy);
    const baseline = (top - bottom) / 2;
    if (outline) {
      c.lineJoin = 'round';
      c.lineWidth = 4;
      c.strokeStyle = outline;
      c.strokeText(text, 0, baseline);
    }
    c.fillStyle = color;
    c.fillText(text, 0, baseline);
    c.restore();
  }

  function mark(c, film, w, y, ink) {
    c.save();
    c.translate(w / 2, y);
    const s = Math.min(w / 13, 1.35);
    c.scale(s, s);
    c.fillStyle = c.strokeStyle = ink;
    if (film.edition.includes('Criterion')) {
      c.lineWidth = 1.35;
      c.beginPath();
      c.arc(0, 0, 3.5, .53, 5.75);
      c.stroke();
    } else if (film.format === '4K UHD') {
      letter(c, '4K', 0, -1.45, 3.8, 8.6, 'italic', ink);
      letter(c, 'ULTRA HD', 0, 1.95, 1.55, 10.6, 'bold', ink);
      c.fillRect(-5.15, 3.3, 10.3, .33);
    } else if (film.format === 'DVD') {
      letter(c, 'DVD', 0, -1.25, 3.3, 11, 'italic', ink);
      c.beginPath();
      c.ellipse(0, 1.2, 5, .75, 0, 0, Math.PI * 2);
      c.ellipse(0, 1.2, 1.6, .24, 0, 0, Math.PI * 2);
      c.fill('evenodd');
      letter(c, 'VIDEO', 0, 3.1, 1.3, 8, 'bold', ink, 7);
    } else if (film.format === 'Blu-ray') {
      c.lineWidth = 1.15;
      c.beginPath();
      c.ellipse(-.3, -1, 2.1, 1.05, -.2, 0, Math.PI * 2);
      c.moveTo(-2.4, -.7);
      c.lineTo(.2, -4.4);
      c.stroke();
      c.lineWidth = .57;
      c.beginPath();
      c.ellipse(0, -1, 4.7, 2.18, -.16, 4.7, 8.7);
      c.stroke();
      letter(c, 'Blu-ray Disc', 0, 3, 1.9, 10.7, 'italic', ink);
    }
    c.restore();
  }

  function title(c, film, w, start, end, ink) {
    const {color, family, style} = ink;
    const len = end - start, size = Math.min(w, 22);
    c.save();
    c.translate(w / 2, style === 'toy' ? film.height * .55 : start + len / 2);
    c.rotate(Math.PI / 2);
    const name = ['spaced', 'caps'].includes(style) ? film.title.toUpperCase() : film.title;
    const track = style === 'spaced' ? 6 : 0;
    const parts = name.includes(' – ') ? name.split(' – ') : name.split(/(?<=:) /);
    if (style === 'toy') {
      c.scale(1.46, 1);
      const n = name.match(/\d+$/)?.[0];
      const center = n ? -4.5 : 0;
      letter(c, 'Disney · PIXAR', -33, 0, 3.5, 24, 'serif', '#f1ecde');
      c.fillStyle = '#d01e21';
      c.fillRect(center - 10, .3, 20, 5.1);
      letter(c, 'TOY', center, -2.7, 5.8, 23, 'bold', color, -2, '#173170');
      letter(c, 'STORY', center, 2.8, 3.8, 18.5, 'bold', color);
      if (n) letter(c, n, 12.2, 0, 10.1, 9, 'bold', color, 0, '#182c64');
    } else if (style === 'robot') {
      letter(c, 'WALL•', -5, 0, 8, 39, 'bold', color, 3);
      letter(c, 'E', 19, 0, 8, 9, 'bold', '#aa3220');
    } else if (name.startsWith('Saturday Night Live Presents:')) {
      letter(c, parts[0], 0, -size * .26, size * .23, len, 'condensed', color, 1);
      letter(c, parts[1], 0, size * .16, size * .5, len, 'script', color);
    } else if (parts.length > 1) {
      const first = parts.shift();
      letter(c, first, 0, -size * .17, size * .47, len, family, color, track);
      letter(c, parts.join(' '), 0, size * .262, size * .26, len * .96, 'bold', color, 2);
    } else {
      const height = size * (name.length < 11 ? .73 : name.length < 21 ? .62 : .52);
      letter(c, name, 0, 0, height, len, family, color, track);
    }
    c.restore();
  }

  // Centre the small illustration on a subject rather than reproducing
  // the title block of the cover. Coordinates are relative to the artwork.
  const portraits = {
    'saturday-night-live-a-very-gilly-christmas': [.68,.55], 'the-trouble-with-harry': [.46,.31],
    'winnebago-man': [.29,.32], 'with-great-power-the-stan-lee-story': [.51,.38],
    'mighty-morphin-power-rangers-the-movie': [.49,.39], 'away-we-go': [.3,.25],
    'the-darjeeling-limited': [.5,.4], 'ed-wood': [.78,.43],
    'the-grand-budapest-hotel': [.5,.59], 'harriet-the-spy': [.35,.41],
    'rudolph-the-red-nosed-reindeer': [.5,.69], 'the-shining': [.29,.55],
    'singin-in-the-rain': [.42,.43], 'sinners': [.48,.63],
    'spider-man-into-the-spider-verse': [.5,.6], 'this-is-spinal-tap': [.58,.68],
    'that-thing-you-do': [.69,.63], 'toy-story': [.28,.5], 'toy-story-2': [.75,.48],
    'toy-story-4': [.62,.63], 'troll-2': [.18,.54], 'national-lampoons-vacation': [.49,.62],
    'vertigo': [.72,.55], 'waynes-world': [.43,.37], 'white-christmas': [.45,.63],
    'la-la-land': [.46,.64], 'the-martian': [.49,.61], 'mary-poppins-returns': [.75,.42],
    'the-mitchells-vs-the-machines': [.47,.62], 'monsters-university': [.44,.66],
    'the-nightmare-before-christmas': [.51,.53], 'oceans-11': [.56,.72],
    'oceans-eleven': [.59,.63], 'oceans-twelve': [.62,.62], 'oceans-thirteen': [.53,.64],
    'paddington': [.49,.54], 'pee-wees-big-adventure': [.75,.68],
    'pirates-of-the-caribbean-the-curse-of-the-black-pearl': [.43,.42],
    'pixar-short-films-collection-volume-1': [.64,.39], 'playtime': [.62,.32],
    'poltergeist': [.34,.69], '28-days-later': [.49,.72], '28-weeks-later': [.53,.3],
    'alice-in-wonderland': [.59,.52], 'andre': [.69,.56], 'apollo-13': [.48,.68],
    'best-in-show': [.4,.66], 'a-bugs-life': [.35,.63], 'chitty-chitty-bang-bang': [.52,.38],
    'a-christmas-story': [.23,.72], 'national-lampoons-christmas-vacation': [.6,.58],
    'the-holdovers': [.56,.71], 'dune-part-two': [.64,.4], 'e-t-the-extra-terrestrial': [.5,.55],
    'ghost-world': [.27,.37], 'goldeneye': [.47,.49], 'dr-seuss-the-grinch': [.67,.48],
    'halloween': [.45,.56], 'harry-potter-8-film-collection': [.62,.7],
    'hocus-pocus': [.54,.39], 'home-alone': [.27,.52], 'jaws': [.5,.71],
    'jurassic-park': [.5,.43], 'ferris-buellers-day-off': [.71,.56], 'frozen': [.32,.34],
    'dr-seuss-how-the-grinch-stole-christmas': [.48,.71], 'kikis-delivery-service': [.51,.62],
    'labyrinth': [.46,.51], 'the-legend-of-ochi': [.49,.48], 'oceans-8': [.44,.75],
    'popstar-never-stop-never-stopping': [.36,.49], 'project-hail-mary': [.5,.29],
    'toy-story-5': [.42,.56], 'wicked': [.55,.61], 'willow': [.5,.43]
  };

  function paint(film, art, scan) {
    const { mm: w, height: h, canvas } = film;
    const c = canvas.getContext('2d', {alpha: false});
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    c.imageSmoothingQuality = 'high';
    const ink = palette(film, art || scan);
    film.ink = ink;
    film.tick.style.backgroundColor = ink.background;
    if (scan) {
      c.drawImage(scan, 0, 0, w, h);
      return;
    }
    c.fillStyle = ink.background;
    c.fillRect(0, 0, w, h);
    const metal = film.packaging === 'SteelBook';
    // Alternate portrait position, with a feathered bleed into the title field.
    const high = ink.style !== 'toy' && (film.index % 5 === 2 || film.index % 5 === 4);
    const artHeight = 22 + (film.index % 4) * 2;
    const top = high ? 14 : h - 12 - artHeight;
    if (art) {
      const slug = film.id.replace(/-\d{4}$/, '');
      const [x, y] = Object.hasOwn(portraits, slug) ? portraits[slug] : [.5, .54];
      const scale = Math.max(w / art.width, artHeight / (art.height * .45));
      const sw = w / scale, sh = artHeight / scale;
      const sx = Math.max(0, Math.min(art.width - sw, art.width * x - sw / 2));
      const sy = Math.max(0, Math.min(art.height - sh, art.height * y - sh / 2));
      c.drawImage(art, sx, sy, sw, sh, 0, top, w, artHeight);
      const bleed = c.createLinearGradient(0, top, 0, top + artHeight);
      const fades = [[0, 1], [.21, .14], [.53, 0], [.8, .13], [1, 1]];
      for (const [stop, alpha] of fades) {
        const color = ink.background.replace('rgb(', 'rgba(').replace(')', ', ' + alpha + ')');
        bleed.addColorStop(stop, color);
      }
      c.fillStyle = bleed;
      c.fillRect(0, top - .3, w, artHeight + .6);
    } else {
      c.save();
      c.translate(w / 2, top + artHeight / 2);
      c.strokeStyle = ink.color;
      c.lineWidth = .52;
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.ellipse(0, i - 2.5, w * .34, w * .34, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }
    mark(c, film, w, 9, ink.color);
    title(c, film, w, high ? top + artHeight : 21, high ? h - 21 : top, ink);
    const serial = film.upc.slice(-6);
    const center = w / 2;
    if (film.year) {
      letter(c, film.year, center, h - 10, 2.25, w * .78, 'bold', ink.color, 2);
    }
    if (serial) letter(c, serial, center, h - 5.9, 1.45, w * .78, 'clean', ink.color);
    if (metal) {
      // Fine horizontal brushing in the lacquer, stable across repaints.
      for (let i = 0; i < canvas.height; i++) {
        c.fillStyle = 'rgba(221,233,242,' + (.05 + .04 * Math.sin(i * 94.3)) + ')';
        c.fillRect(0, i * h / canvas.height, w, h / canvas.height);
      }
    }
  }

  async function init(film) {
    const resolution = matchMedia('(max-width: 650px)').matches ? 4 : 5;
    film.canvas.width = Math.ceil(film.mm * resolution);
    film.canvas.height = film.height * resolution;
    paint(film);
    if (!film.id) return;
    // The image preparer emits a thumbnail only for a missing scan. Try
    // the complementary asset once on failure, including for future scans.
    const kinds = scans.has(film.id) ? ['spine', 'thumb'] : ['thumb', 'spine'];
    for (const kind of kinds) {
      const image = await loadArt(film, kind);
      if (!image) continue;
      if (kind === 'thumb') paint(film, image);
      else paint(film, null, image);
      break;
    }
  }
  return { init, front };
})();
