// Тарілка hatePlate: логотип, порожній стан і пасхалка.
// Біла порцеляна, хвилястий край, приглушений фіолетовий орнамент, відколотий край.

const PURPLE = '#8A63A8';
const PURPLE_LIGHT = '#B9A3CC';
const C = 100;
const R = 90;

const rad = (d) => (d * Math.PI) / 180;
const pt = (k, deg) => [C + R * k * Math.cos(rad(deg)), C + R * k * Math.sin(rad(deg))];
const f = (n) => n.toFixed(1);
const line = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)},${f(y)}`).join('');

function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Відкол угорі праворуч: від -58° до -24°
const CHIP_FROM = -58;
const CHIP_TO = -24;
const CHIP = [[0.935, -56], [0.88, -53.8], [0.905, -50.6], [0.835, -47.4], [0.86, -42.5], [0.8, -38.6], [0.85, -33.2], [0.875, -30.4], [0.935, -26.2]];

const rimK = (deg) => 1 + (1.25 / R) * Math.cos(rad(deg) * 36);
const RIM = (() => {
  const pts = [];
  const span = 360 - (CHIP_TO - CHIP_FROM);
  for (let i = 0; i <= 260; i++) {
    const d = CHIP_TO + (span * i) / 260;
    pts.push(pt(rimK(d), d));
  }
  return pts;
})();
const CHIP_PTS = CHIP.map(([k, d]) => pt(k, d));
const OUTLINE = line([...RIM, ...CHIP_PTS]) + 'Z';
const CHIP_EDGE = line([RIM[RIM.length - 1], ...CHIP_PTS, RIM[0]]);
const RIM_EDGE = line(RIM);

const BRUSH = (() => {
  const r = rng(11);
  let s = '';
  for (let i = 0; i < 150; i++) {
    const d = i * 2.4 + (r() - 0.5) * 0.9;
    const a = pt(0.865 + r() * 0.04, d);
    const b = pt(0.93 + r() * 0.035, d);
    s += `<path d="M${f(a[0])},${f(a[1])}L${f(b[0])},${f(b[1])}" stroke-width="${(0.7 + r() * 0.6).toFixed(2)}" opacity="${(0.45 + r() * 0.4).toFixed(2)}"/>`;
  }
  return `<g stroke="${PURPLE_LIGHT}" stroke-linecap="round" fill="none">${s}</g>`;
})();

function sprig(deg) {
  const [x, y] = pt(0.775, deg);
  let s = `<g transform="translate(${f(x)},${f(y)}) rotate(${f(deg + 90)}) scale(.68)">`;
  s += `<path d="M-14 0C-6-3 6-3 14 0" stroke="${PURPLE}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  for (const [dx, sg] of [[-9, 1], [-3, -1], [4, 1], [10, -1]]) {
    const cy = -3 * sg - 1;
    s += `<ellipse cx="${dx}" cy="${cy}" rx="3.4" ry="1.6" transform="rotate(${-30 * sg} ${dx} ${cy})" fill="${PURPLE}" opacity=".85"/>`;
  }
  s += `<circle cx="0" cy="-1" r="2.6" fill="none" stroke="${PURPLE}" stroke-width="1.3"/><circle cx="0" cy="-1" r=".9" fill="${PURPLE}"/></g>`;
  return s;
}
const SPRIGS = [-120, 0, 60, 120, 180].map(sprig).join('');

function crack(polar, w = 1.1) {
  const d = line(polar.map(([k, deg]) => pt(k, deg)));
  return `<path d="${d}" stroke="rgba(255,255,255,.95)" stroke-width="${w + 1}" transform="translate(.5,.7)"/><path d="${d}" stroke="#4A4252" stroke-width="${w}"/>`;
}

// Рівні тріщин: 0 — завжди, 1–4 — пасхалка
const CRACKS = [
  [[[0.8, -38.6], [0.62, -40], [0.5, -46], [0.36, -40], [0.21, -41]]],
  [[[0.99, 150], [0.82, 155], [0.67, 148], [0.5, 153], [0.35, 146]]],
  [[[0.99, 96], [0.83, 101], [0.7, 93], [0.53, 98], [0.31, 91]], [[0.7, 93], [0.6, 80], [0.5, 85]]],
  [[[0.21, -41], [0.07, -20], [0.1, 120], [0.22, 135], [0.35, 146]], [[0.1, 120], [0.2, 100], [0.31, 91]]],
  [[[0.99, 214], [0.85, 219], [0.69, 211], [0.55, 217], [0.4, 205], [0.22, 135]], [[0.99, 30], [0.85, 34], [0.73, 26], [0.6, 33], [0.45, 27], [0.07, -20]]],
];

// Уламки для пасхалки: клини між «розломами»
const RAYS = [-38, 28, 95, 150, 214, 268];
function ray(deg) {
  return [[0, deg], [0.25, deg + 6], [0.45, deg - 5], [0.65, deg + 4], [0.85, deg - 3], [1.3, deg]];
}
const SHARDS = RAYS.map((d0, i) => {
  let d1 = RAYS[(i + 1) % RAYS.length];
  if (d1 <= d0) d1 += 360;
  const pts = [...ray(d0)];
  for (let a = d0; a <= d1; a += 6) pts.push([1.3, a]);
  pts.push(...ray(d1).reverse());
  const xy = pts.map(([k, d]) => pt(k, d));
  const mid = (d0 + d1) / 2;
  const [cx, cy] = pt(0.5, mid);
  return { d: line(xy) + 'Z', mid, cx, cy };
});

let seq = 0;

/**
 * Повертає SVG-розмітку тарілки.
 * size — розмір у px; egg — чи реагує на дотики (пасхалка).
 */
export function plateSVG({ size = 120, egg = false, label = 'Тарілка hatePlate', bare = false } = {}) {
  const id = `pl${++seq}${Math.random().toString(36).slice(2, 6)}`;
  const art = `
    <g id="${id}-art">
      <path d="${OUTLINE}" fill="#FBFAF8"/>
      <g clip-path="url(#${id}-clip)">
        ${BRUSH}
        ${SPRIGS}
        <circle cx="${C}" cy="${C}" r="${R * 0.615}" fill="#F3F1ED"/>
        <circle cx="${C}" cy="${C}" r="${R * 0.615}" fill="none" stroke="rgba(80,60,100,.12)" stroke-width="1"/>
      </g>
      <path d="${RIM_EDGE}" fill="none" stroke="${PURPLE}" stroke-width="1.1"/>
      <path d="${CHIP_EDGE}" fill="none" stroke="rgba(70,55,85,.32)" stroke-width=".8" stroke-linejoin="round"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${CRACKS.map((group, l) => `<g class="cr" data-l="${l}"${l > 0 ? ' style="display:none"' : ''}>${group.map((p) => crack(p, l ? 0.95 : 1.1)).join('')}</g>`).join('')}
      </g>
    </g>`;
  const shards = egg
    ? `<g class="shards" style="display:none">${SHARDS.map((s, i) => `<g class="shard" data-mid="${f(s.mid)}" data-cx="${f(s.cx)}" data-cy="${f(s.cy)}" clip-path="url(#${id}-s${i})"><use href="#${id}-art"/></g>`).join('')}</g>`
    : '';
  const attrs = egg ? `class="plate plate-egg" role="button" tabindex="0" aria-label="${label}"` : `class="plate${bare ? ' bare' : ''}" aria-hidden="true"`;
  return `<svg ${attrs} viewBox="0 0 200 200" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="${id}-clip"><path d="${OUTLINE}"/></clipPath>
      ${egg ? SHARDS.map((s, i) => `<clipPath id="${id}-s${i}"><path d="${s.d}"/></clipPath>`).join('') : ''}
    </defs>
    <g class="intact">${art}</g>
    ${shards}
  </svg>`;
}

/** Окремий SVG-файл для іконки застосунку (чорний фон). */
export function iconSVG({ scale = 0.8 } = {}) {
  const inner = plateSVG({ size: 200, bare: true }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const s = scale;
  const o = 100 * (1 - s);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="1024" height="1024"><rect width="200" height="200" fill="#000"/><g transform="translate(${o} ${o + 3}) scale(${s})"><ellipse cx="100" cy="106" rx="92" ry="90" fill="rgba(255,255,255,.06)"/></g><g transform="translate(${o} ${o}) scale(${s})">${inner}</g></svg>`;
}
