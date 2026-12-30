/* ── The sky ──
   Behind the plant, drawn with the same pen. The light theme is day: sun, clouds, birds. The dark theme is night:
   moon and stars. This file only builds the drawing; present.css shows the right one from data-sky. */
const SKY = (() => {
  const rand = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const n = v => v.toFixed(2);
  const svg = (cls, box, inner, style = '') => `<svg class="${cls}" ${box ? `viewBox="${box}"` : ''} style="${style}">${inner}</svg>`;

  const stars = Array.from({ length: 130 }, () =>
    `<circle cx="${n(rand() * 100)}%" cy="${n(rand() ** 1.6 * 82)}%" r="${n(0.5 + rand() ** 3 * 1.7)}" style="animation-duration:${n(2.2 + rand() * 3.5)}s;animation-delay:-${n(rand() * 5)}s"/>`).join('');
  const spark = 'M0 -7C1 -2 2 -1 7 0C2 1 1 2 0 7C-1 2 -2 1 -7 0C-2 -1 -1 -2 0 -7Z';
  const sparks = [[9, 30], [31, 12], [52, 24], [73, 9], [95, 33], [44, 55]].map(([x, y], i) =>
    `<svg x="${x}%" y="${y}%" overflow="visible"><path d="${spark}" style="animation-delay:-${n(i * 0.9)}s"/></svg>`).join('');

  // A cloud: two ruled wisps with curled ends.
  const cloud = w => `<path d="M8 20H${w}a6 6 0 1 0 -5 -10M${n(w * 0.24)} 31H${n(w * 0.82)}a4.5 4.5 0 1 1 -4 7M${n(w * 0.1)} 11H${n(w * 0.42)}"/>`;
  const clouds = [[9, 190, 150, 20], [21, 130, 110, 70], [15, 240, 190, 130], [37, 110, 135, 45], [58, 150, 170, 10]]
    .map(([top, w, secs, at]) => svg('cloud', `0 0 ${w + 16} 44`, cloud(w), `top:${top}%;width:${w + 16}px;animation-duration:${secs}s;animation-delay:-${at}s`)).join('');

  const bird = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0q6 -7 11 0q5 -7 11 0"/>`;
  const flock = [[0, 22, 1], [34, 8, 0.8], [62, 30, 0.9], [90, 14, 0.65]].map(b => bird(...b)).join('');

  const rays = Array.from({ length: 16 }, (_, i) => `<path d="M0 -${i % 2 ? 50 : 47}V-${i % 2 ? 58 : 66}" transform="rotate(${i * 22.5})"/>`).join('');
  const glow = (id, colour) => `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity=".75"/><stop offset=".38" stop-color="${colour}" stop-opacity=".28"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`;
  const sun = svg('orb sun', '-110 -110 220 220', `<defs>${glow('g-sun', '#ffc650')}</defs><circle r="108" fill="url(#g-sun)"/><g class="rays">${rays}</g><circle class="disc" r="36"/>`);
  const moon = svg('orb moon', '-110 -110 220 220', `<defs>${glow('g-moon', '#cfd8ff')}</defs><circle r="108" fill="url(#g-moon)"/>`
    + '<path class="disc" transform="translate(12 0)" d="M18 -26A32 32 0 1 0 18 26A26 26 0 0 1 18 -26Z"/>');

  const el = document.createElement('div');
  el.id = 'sky';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i class="dusk"></i>' + svg('stars', '', stars + sparks) + '<i class="falling"></i>' + sun + moon + `<div class="clouds">${clouds}</div>` + svg('birds', '0 0 120 40', flock);

  // Where the sun or the moon stands on this screen.
  const place = (x, y) => { el.style.setProperty('--sx', `${Math.round(x)}px`); el.style.setProperty('--sy', `${Math.round(y)}px`); };
  return { el, place };
})();
