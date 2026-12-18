'use strict';

// The usual address is the case ID without its year. These titles use a
// different spelling or need the year to distinguish two films.
const Letterboxd = (() => {
  const exceptions = {
    'saturday-night-live-a-very-gilly-christmas': 'snl-presents-a-very-gilly-christmas',
    'sinners-2025': 'sinners-2025',
    'wall-e-2008': 'walle',
    'oceans-11-1960': 'oceans-eleven',
    'oceans-eleven-2001': 'oceans-eleven-2001',
    'alice-in-wonderland-1951': 'alice-in-wonderland-1951',
    'a-christmas-story-1983': 'a-christmas-story-1983',
    'e-t-the-extra-terrestrial-1982': 'et-the-extra-terrestrial',
    'dr-seuss-the-grinch-2018': 'the-grinch',
    'halloween-1978': 'halloween-1978',
    'inside-out-2015': 'inside-out-2015',
    'frozen-2013': 'frozen-2013',
    'dr-seuss-how-the-grinch-stole-christmas-2000': 'how-the-grinch-stole-christmas-2000',
    'mission-impossible-dead-reckoning-part-one-2023': 'mission-impossible-dead-reckoning',
    'oceans-8-2018': 'oceans-eight',
    'wicked-2024': 'wicked-2024'
  };
  const sets = {
    'harry-potter-8-film-collection': [
      ['Sorcerer’s Stone', 'harry-potter-and-the-philosophers-stone'],
      ['Chamber of Secrets', 'harry-potter-and-the-chamber-of-secrets'],
      ['Prisoner of Azkaban', 'harry-potter-and-the-prisoner-of-azkaban'],
      ['Goblet of Fire', 'harry-potter-and-the-goblet-of-fire'],
      ['Order of the Phoenix', 'harry-potter-and-the-order-of-the-phoenix'],
      ['Half-Blood Prince', 'harry-potter-and-the-half-blood-prince'],
      ['Deathly Hallows, Part 1', 'harry-potter-and-the-deathly-hallows-part-1'],
      ['Deathly Hallows, Part 2', 'harry-potter-and-the-deathly-hallows-part-2']
    ],
    'pixar-short-films-collection-volume-1': [
      ['The Adventures of André and Wally B.', 'the-adventures-of-andre-and-wally-b'],
      ['Luxo Jr.', 'luxo-jr'],
      ['Red’s Dream', 'reds-dream'],
      ['Tin Toy', 'tin-toy'],
      ['Knick Knack', 'knick-knack'],
      ['Geri’s Game', 'geris-game'],
      ['For the Birds', 'for-the-birds'],
      ['Mike’s New Car', 'mikes-new-car'],
      ['Boundin’', 'boundin'],
      ['Jack-Jack Attack', 'jack-jack-attack'],
      ['One Man Band', 'one-man-band'],
      ['Mater and the Ghostlight', 'mater-and-the-ghostlight'],
      ['Lifted', 'lifted']
    ]
  };

  function link(label, slug, title) {
    const a = document.createElement('a');
    a.href = slug ? 'https://letterboxd.com/film/' + encodeURIComponent(slug) + '/'
      : 'https://letterboxd.com/search/films/' + encodeURIComponent(title) + '/';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = label;
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(icon.namespaceURI, 'use');
    use.setAttribute('href', '#external');
    icon.append(use);
    a.append(icon);
    return a;
  }

  function render(film) {
    if (!Object.hasOwn(sets, film.id)) {
      const slug = Object.hasOwn(exceptions, film.id) ? exceptions[film.id] : film.id.replace(/-\d{4}$/, '');
      return link(slug ? 'View on Letterboxd' : 'Find on Letterboxd', slug, film.title);
    }
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    const titles = sets[film.id];
    summary.textContent = titles.length + ' films on Letterboxd';
    details.append(summary);
    for (const [title, slug] of titles) details.append(link(title, slug));
    return details;
  }
  return { render };
})();
