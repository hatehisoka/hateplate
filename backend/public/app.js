/* hatePlate 1.1 — клієнтська частина.
   Дані зберігаються лише в цьому браузері (localStorage). Фото надсилаються на /api/analyze,
   звідти — в Gemini; фото тіла ніде не зберігаються. */

import { plateSVG } from './plate.js';

const STORE_KEY = 'hateplate.v1';
const LEGACY_KEY = 'hatemeal.v1'; // стара назва — дані підхоплюються автоматично
const VERSION = '1.2';
const MEAL_TYPES = [
  { id: 'breakfast', label: 'Сніданок' },
  { id: 'lunch', label: 'Обід' },
  { id: 'dinner', label: 'Вечеря' },
  { id: 'snack', label: 'Перекус' },
];
const ACTIVITY = [
  { id: 1.2, label: 'Мінімальна', sub: 'Сидяча робота, без тренувань' },
  { id: 1.375, label: 'Легка', sub: '1–3 тренування на тиждень' },
  { id: 1.55, label: 'Середня', sub: '3–5 тренувань на тиждень' },
  { id: 1.725, label: 'Висока', sub: '6–7 тренувань на тиждень' },
  { id: 1.9, label: 'Дуже висока', sub: 'Фізична робота й тренування' },
];
const GOALS = { lose: 'Схуднути', maintain: 'Тримати', gain: 'Набрати' };
const CONF_LABEL = { high: 'Впевнено', medium: 'Приблизно', low: 'Сумнівно' };
const TAB_ORDER = ['today', 'stats', 'body', 'profile'];

// Затверджені іронічні фрази
const Q = {
  nightEmpty: 'Холодильник теж хоче спати.',
  nightAdded: 'Нічна зміна прийнята.',
  dayEmpty: 'Почнемо з чогось їстівного?',
  almost: 'Ще трохи — і ідеально. Або ні.',
  exact: 'Ідеально. Навіть підозріло.',
  over: 'Кільце намагалось вас зупинити.',
  wayOver: 'Сьогодні святкуємо. Завтра рахуємо.',
  streak14: 'Два тижні дисципліни. Тарілка під враженням.',
  notFood: 'Гарно, але не їстівно.',
  shattered: 'На щастя. Мабуть.',
};

/* ---------------- Стан ---------------- */
const defaults = () => ({
  version: 2,
  profile: { sex: 'm', age: 22, height: 178, weight: 72, activity: 1.375, goal: 'maintain', customNorm: false, norm: 2200, protein: null },
  days: {},
  favorites: [],
  bodyChecks: [],
  settings: { theme: 'auto', passcode: '', bodyConsent: false },
});
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || localStorage.getItem(LEGACY_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return defaults();
    const d = defaults();
    return {
      ...d, ...raw,
      profile: { ...d.profile, ...(raw.profile || {}) },
      settings: { ...d.settings, ...(raw.settings || {}) },
      days: raw.days || {}, favorites: raw.favorites || [], bodyChecks: raw.bodyChecks || [],
    };
  } catch {
    return defaults();
  }
}
const state = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch { toast('Пам\'ять браузера заповнена. Видаліть старі записи або експортуйте дані.', { kind: 'warn' }); }
}

let currentTab = 'today';
let viewDate = dayKey(new Date());
let statsRange = 7;
const appEl = document.getElementById('app');

/* ---------------- Утиліти ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });
const fmt = (n) => nf.format(Math.round(n || 0));
const fmt1 = (n) => nf1.format(n || 0);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const roundTo = (n, d) => Math.round(n * 10 ** d) / 10 ** d;
const plain = (n, d = 0) => (d ? String(roundTo(n, d)).replace('.', ',') : String(Math.round(n)));
const isNight = (d = new Date()) => d.getHours() >= 23 || d.getHours() < 5;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function dayKey(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
function parseDay(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); }
function shiftDay(key, n) { const d = parseDay(key); d.setDate(d.getDate() + n); return dayKey(d); }
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function dayTitle(key) {
  const today = dayKey(new Date());
  if (key === today) return 'Сьогодні';
  if (key === shiftDay(today, -1)) return 'Вчора';
  return cap(parseDay(key).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }));
}
const daySubtitle = (key) => cap(parseDay(key).toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }));
function defaultMealType(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 11) return 'breakfast';
  if (h >= 11 && h < 16) return 'lunch';
  if (h >= 16 && h < 21) return 'dinner';
  return 'snack';
}
function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/* ---------------- Гліфи (у стилі SF Symbols) ---------------- */
const sv = (inner, w = 1.7) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const I = {
  chevL: sv('<path d="M14.5 5 8 12l6.5 7"/>', 2.3),
  chevR: sv('<path d="m9.5 5 6.5 7-6.5 7"/>', 2.3),
  chev: '<svg class="row-chev" viewBox="0 0 8 13" aria-hidden="true"><path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow: sv('<path d="M5 12h14m0 0-5-5m5 5-5 5"/>', 2),
  plus: sv('<path d="M12 5v14M5 12h14"/>', 2),
  minus: sv('<path d="M5 12h14"/>', 2),
  minusCircle: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="M7.8 12h8.4" stroke="var(--surface)" stroke-width="2" stroke-linecap="round"/></svg>',
  camera: sv('<path d="M3.5 8.6a2 2 0 0 1 2-2h2.2l1.3-2h6l1.3 2h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>'),
  photo: sv('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="9.6" r="1.6"/><path d="m4 17.5 4.6-4.6a1.2 1.2 0 0 1 1.7 0l3.6 3.6 2.1-2.1a1.2 1.2 0 0 1 1.7 0l2.7 2.7"/>'),
  pencil: sv('<path d="M11.5 4.5h-5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5"/><path d="M17.7 3.8a1.9 1.9 0 0 1 2.6 2.6L12.2 14.5l-3.3.8.8-3.3z"/>'),
  star: sv('<path d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>'),
  sparkles: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 3.5c.6 4.2 2.4 6 6.5 6.5-4.1.5-5.9 2.3-6.5 6.5-.6-4.2-2.4-6-6.5-6.5 4.1-.5 5.9-2.3 6.5-6.5zM18 14c.3 2 1.1 2.8 3 3-1.9.2-2.7 1-3 3-.3-2-1.1-2.8-3-3 1.9-.2 2.7-1 3-3z"/></svg>',
  warn: sv('<path d="M10.3 4.4a2 2 0 0 1 3.4 0l7.1 12.2a2 2 0 0 1-1.7 3H4.9a2 2 0 0 1-1.7-3z"/><path d="M12 9.5v4"/><path d="M12 16.8h.01" stroke-width="2.4"/>'),
  check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m7.6 12.2 3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock: sv('<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>'),
  bulb: sv('<path d="M9.3 17.5h5.4M10.2 20.5h3.6M12 3.5a5.8 5.8 0 0 0-3.6 10.3c.7.6 1 1.3 1 2.1v.1h5.2v-.1c0-.8.4-1.5 1-2.1A5.8 5.8 0 0 0 12 3.5z"/>'),
  frame: sv('<path d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5"/><circle cx="12" cy="9.6" r="2.2"/><path d="M8.2 16.4c.7-1.7 2.1-2.7 3.8-2.7s3.1 1 3.8 2.7"/>'),
  figure: sv('<circle cx="12" cy="4.7" r="1.9"/><path d="M6.5 8.9c1.8.6 3.6.9 5.5.9s3.7-.3 5.5-.9M12 9.8v4.8m0 0-2.6 5.8m2.6-5.8 2.6 5.8"/>'),
  shirt: sv('<path d="M8.6 4 4 6.6l1.8 3.6 2.2-1V20h8V9.2l2.2 1L20 6.6 15.4 4c-.4 1.4-1.8 2.4-3.4 2.4S9 5.4 8.6 4z"/>'),
  download: sv('<path d="M12 4v10.5m0 0-4-4m4 4 4-4"/><path d="M5 15.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2.5"/>'),
  upload: sv('<path d="M12 15V4.5m0 0-4 4m4-4 4 4"/><path d="M5 15.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2.5"/>'),
  trash: sv('<path d="M4.5 6.5h15M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5M6.5 6.5l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12M10 10.5v6M14 10.5v6"/>'),
  heart: sv('<path d="M12 19.6s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.1a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z"/>'),
  spine: sv('<path d="M12 3.5c1.6 1.9 1.6 3.7 0 5.6s-1.6 3.7 0 5.6 1.6 3.4 0 5.8"/><path d="M9 6.3h6M9 12h6M9 17.6h6" opacity=".55"/>'),
  target: sv('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.7"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  dumbbell: sv('<rect x="5.3" y="7" width="2.8" height="10" rx="1.2"/><rect x="15.9" y="7" width="2.8" height="10" rx="1.2"/><path d="M3 10.2v3.6M21 10.2v3.6M8.1 12h7.8"/>'),
  leaf: sv('<path d="M5.5 18.5C5 10.5 10 5.5 19.5 5c.5 9.5-4.5 14.5-12.5 14"/><path d="M5 20c2.6-4.6 5.6-7.4 9.5-9.5"/>'),
  stetho: sv('<path d="M6 3.5V8a4 4 0 0 0 8 0V3.5"/><path d="M10 12v1.5a5 5 0 0 0 10 0V12"/><circle cx="20" cy="10" r="2"/>'),
  fork: sv('<path d="M6 3.5v5a2.5 2.5 0 0 0 5 0v-5M8.5 3.5v17M17.5 20.5v-17c-2.3 1.2-3.6 3.8-3.6 7 0 2 1 3 3.6 3"/>'),
  palette: sv('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.1 0 1.7-.8 1.7-1.6 0-1.2-1-1.6-1-2.7 0-1 .8-1.7 1.8-1.7h2.2a3.8 3.8 0 0 0 3.8-3.8c0-4-3.8-7.2-8.5-7.2z"/><circle cx="7.6" cy="11.5" r="1" fill="currentColor"/><circle cx="10.5" cy="7.6" r="1" fill="currentColor"/><circle cx="15" cy="7.8" r="1" fill="currentColor"/>'),
};

/* ---------------- Розрахунки ---------------- */
function itemTotals(it) {
  const k = (it.grams || 0) / 100;
  return { kcal: it.per100.kcal * k, protein: it.per100.protein * k, fat: it.per100.fat * k, carbs: it.per100.carbs * k };
}
function sumItems(items) {
  return items.reduce((a, it) => {
    const t = itemTotals(it);
    a.kcal += t.kcal; a.protein += t.protein; a.fat += t.fat; a.carbs += t.carbs;
    return a;
  }, { kcal: 0, protein: 0, fat: 0, carbs: 0 });
}
const dayTotals = (key) => sumItems((state.days[key] || []).flatMap((m) => m.items));
const bmr = (p) => 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'f' ? -161 : 5);
const safeFloor = (p) => (p.sex === 'f' ? 1200 : 1500);
function computedNorm(p) {
  const tdee = bmr(p) * Number(p.activity || 1.2);
  const factor = p.goal === 'lose' ? 0.85 : p.goal === 'gain' ? 1.1 : 1;
  return Math.round(Math.max(tdee * factor, safeFloor(p)) / 10) * 10;
}
const autoProtein = (p) => Math.round(p.weight * (p.goal === 'maintain' ? 1.6 : 2.0));
function macroTargets() {
  const p = state.profile;
  const kcal = p.customNorm ? Number(p.norm) || computedNorm(p) : computedNorm(p);
  const protein = p.customNorm && Number(p.protein) ? Number(p.protein) : autoProtein(p);
  const fat = Math.round(Math.max(p.weight * 0.9, (kcal * 0.25) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs };
}
function streakFrom(key) {
  let n = 0;
  for (let k = key; (state.days[k] || []).length; k = shiftDay(k, -1)) n++;
  return n;
}

/* ---------------- Toast ---------------- */
let toastTimer;
function toast(msg, { kind = 'ok', action, onAction, ms } = {}) {
  const el = $('#toast');
  el.className = `toast ${kind === 'quip' ? 'quip' : ''}`;
  el.innerHTML = (kind === 'ok' ? I.check : '') + `<span>${esc(msg)}</span>` + (action ? `<button type="button">${esc(action)}</button>` : '');
  if (action) $('button', el).onclick = () => { el.classList.remove('show'); onAction?.(); };
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms || (action ? 4500 : kind === 'ok' ? 1900 : 3200));
}

/* ---------------- Нормальний ввід чисел ---------------- */
// Виділяє все при фокусі (друк замінює значення), фільтрує символи, Enter — готово, при виході — межі.
function numField(el, { min, max, decimals = 0, onLive, onCommit }) {
  el.setAttribute('inputmode', decimals ? 'decimal' : 'numeric');
  el.setAttribute('autocomplete', 'off');
  el.setAttribute('enterkeyhint', 'done');
  el.dataset.last = el.value.replace(',', '.');
  const selectAll = () => setTimeout(() => { try { el.setSelectionRange(0, el.value.length); } catch { el.select(); } }, 0);
  el.addEventListener('focus', selectAll);
  el.addEventListener('mouseup', (e) => e.preventDefault());
  el.addEventListener('input', () => {
    let v = el.value.replace('.', ',').replace(decimals ? /[^\d,]/g : /\D/g, '');
    if (decimals) {
      const i = v.indexOf(',');
      if (i >= 0) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/,/g, '').slice(0, decimals);
    }
    v = v.replace(/^0+(?=\d)/, '').slice(0, 6);
    if (v !== el.value) el.value = v;
    const n = parseFloat(v.replace(',', '.'));
    if (Number.isFinite(n) && n >= min && n <= max) onLive?.(n);
  });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
  el.addEventListener('blur', () => {
    let n = parseFloat(el.value.replace(',', '.'));
    if (!Number.isFinite(n)) n = Number(el.dataset.last);
    n = clamp(roundTo(n, decimals), min, max);
    el.value = plain(n, decimals);
    el.dataset.last = n;
    onCommit?.(n);
  });
}

/* ---------------- Шит ---------------- */
const sheetStack = [];
function openSheet({ title = '', left = 'Скасувати', right = '', onRight, body = '', foot = '', small = false, onClose } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'layer';
  wrap.style.zIndex = 50 + sheetStack.length * 2;
  wrap.innerHTML = `
    <div class="scrim"></div>
    <section class="sheet ${small ? 'small' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title || 'Вікно')}">
      <div class="sheet-grabber"></div>
      <header class="sheet-head">
        <button class="btn-plain" data-act="close">${esc(left)}</button>
        <h3>${esc(title)}</h3>
        ${right ? `<button class="btn-plain" data-act="right">${esc(right)}</button>` : '<span></span>'}
      </header>
      <div class="sheet-body">${body}</div>
      ${foot ? `<footer class="sheet-foot">${foot}</footer>` : ''}
    </section>`;
  document.body.appendChild(wrap);
  if (!sheetStack.length) {
    appEl.style.transformOrigin = `50% ${appEl.scrollTop + innerHeight / 2}px`;
    document.body.classList.add('sheet-open');
  }
  void wrap.offsetWidth;
  requestAnimationFrame(() => wrap.classList.add('open'));
  const sheetEl = $('.sheet', wrap);

  const api = {
    el: wrap,
    body: $('.sheet-body', wrap),
    get foot() { return $('.sheet-foot', wrap); },
    setBody(html) { api.body.innerHTML = html; },
    setFoot(html) {
      let f = api.foot;
      if (!f) { f = document.createElement('footer'); f.className = 'sheet-foot'; sheetEl.appendChild(f); }
      f.innerHTML = html;
      f.hidden = !html;
    },
    setRight(label, handler) {
      const head = $('.sheet-head', wrap);
      const old = head.lastElementChild;
      if (!label) { old.replaceWith(document.createElement('span')); return; }
      const b = document.createElement('button');
      b.className = 'btn-plain'; b.dataset.act = 'right'; b.textContent = label;
      old.replaceWith(b);
      onRight = handler;
    },
    close() {
      if (api.closed) return;
      api.closed = true;
      wrap.classList.add('closing');
      wrap.classList.remove('open');
      sheetEl.style.transform = '';
      const idx = sheetStack.indexOf(api);
      if (idx >= 0) sheetStack.splice(idx, 1);
      if (!sheetStack.length) document.body.classList.remove('sheet-open');
      setTimeout(() => wrap.remove(), 420);
      onClose?.();
    },
  };
  wrap.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (e.target.classList.contains('scrim') || act === 'close') api.close();
    if (act === 'right' && onRight) onRight(api);
  });
  // Свайп вниз за ручку або заголовок закриває
  let startY = null, lastY = 0, lastT = 0, vel = 0;
  sheetEl.addEventListener('touchstart', (e) => {
    if (!e.target.closest('.sheet-grabber, .sheet-head') || e.target.closest('button')) return;
    startY = lastY = e.touches[0].clientY; lastT = performance.now(); vel = 0;
    sheetEl.style.transition = 'none';
  }, { passive: true });
  sheetEl.addEventListener('touchmove', (e) => {
    if (startY == null) return;
    const y = e.touches[0].clientY, now = performance.now();
    vel = (y - lastY) / Math.max(1, now - lastT); lastY = y; lastT = now;
    const dy = y - startY;
    sheetEl.style.transform = `translateY(${dy > 0 ? dy : dy / 6}px)`;
  }, { passive: true });
  sheetEl.addEventListener('touchend', () => {
    if (startY == null) return;
    const dy = lastY - startY;
    startY = null;
    sheetEl.style.transition = '';
    if (dy > 120 || vel > 0.6) api.close();
    else sheetEl.style.transform = '';
  });
  sheetStack.push(api);
  return api;
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetStack.length && !e.target.matches('input, textarea')) sheetStack[sheetStack.length - 1].close();
});

/* ---------------- Фото ---------------- */
async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* fallback */ }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не вдалося відкрити фото.')); };
    img.src = url;
  });
}
function drawScaled(src, max, quality, square = false) {
  const w = src.width, h = src.height;
  let sx = 0, sy = 0, sw = w, sh = h;
  if (square) { const s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2; sw = sh = s; }
  const scale = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.round(sw * scale); c.height = Math.round(sh * scale);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}
async function prepareImage(file) {
  const bmp = await loadBitmap(file);
  return { full: drawScaled(bmp, 1280, 0.82), thumb: drawScaled(bmp, 168, 0.72, true) };
}

/* ---------------- API ---------------- */
async function analyze(payload) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.settings.passcode) headers['x-app-code'] = state.settings.passcode;
  let res;
  try { res = await fetch('/api/analyze', { method: 'POST', headers, body: JSON.stringify(payload) }); }
  catch { throw new Error('Немає з\'єднання з інтернетом.'); }
  let data = null;
  try { data = await res.json(); } catch { /* ignore */ }
  if (!res.ok) throw new Error(data?.error || `Сервер повернув помилку ${res.status}.`);
  return data.result;
}

/* ---------------- Навігація ---------------- */
function moveIndicator(animate) {
  const tab = $(`.tab[data-tab="${currentTab}"]`);
  const ind = $('.tab-ind');
  const x = tab.offsetLeft, w = tab.offsetWidth;
  const x0 = Number(ind.dataset.x), w0 = Number(ind.dataset.w);
  ind.style.transform = `translateX(${x}px)`;
  ind.style.width = `${w}px`;
  if (animate && Number.isFinite(x0) && ind.dataset.x && !reduceMotion()) {
    const left = Math.min(x0, x), span = Math.max(x0 + w0, x + w) - left;
    ind.animate([
      { transform: `translateX(${x0}px) scaleY(1)`, width: `${w0}px` },
      { transform: `translateX(${left}px) scaleY(.9)`, width: `${span}px`, offset: 0.42 },
      { transform: `translateX(${x}px) scaleY(1)`, width: `${w}px` },
    ], { duration: 520, easing: 'cubic-bezier(.3,.8,.25,1)' });
  }
  ind.dataset.x = x; ind.dataset.w = w;
}
function setTab(tab) {
  if (tab === currentTab) { appEl.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const dir = Math.sign(TAB_ORDER.indexOf(tab) - TAB_ORDER.indexOf(currentTab));
  currentTab = tab;
  $$('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
  moveIndicator(true);
  appEl.scrollTop = 0;
  render(dir);
}
function render(dir = 0) {
  const view = $('#view');
  const fn = { today: viewToday, stats: viewStats, body: viewBody, profile: viewProfile }[currentTab];
  view.innerHTML = fn();
  if (dir && !reduceMotion()) {
    view.animate([{ opacity: 0, transform: `translateX(${dir * 22}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  afterRender[currentTab]?.(view);
  $$('.segmented', view).forEach(initSegmented);
}
const afterRender = {};
const brand = () => `<span class="brand">${plateSVG({ size: 28, egg: true })}<span class="wordmark">hate<b>Plate</b></span></span>`;

/* Сегментований контрол з «повзунком» */
function segmented(field, opts, val, extra = '') {
  return `<div class="segmented" data-seg="${field}" ${extra}><span class="seg-thumb"></span>${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${String(val) === String(v)}">${l}</button>`).join('')}</div>`;
}
function initSegmented(seg) {
  const place = (animate) => {
    const on = $('[aria-pressed="true"]', seg);
    const thumb = $('.seg-thumb', seg);
    if (!on || !thumb) return;
    if (!animate) thumb.style.transition = 'none';
    thumb.style.width = `${on.offsetWidth}px`;
    thumb.style.transform = `translateX(${on.offsetLeft - 2}px)`;
    if (!animate) { void thumb.offsetWidth; thumb.style.transition = ''; }
  };
  place(false);
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    $$('[data-v]', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    place(true);
  });
}

/* ================= СЬОГОДНІ ================= */
function ring(eaten, goal) {
  const r = 70, c = 2 * Math.PI * r;
  const p = goal ? eaten / goal : 0;
  const over = p > 1;
  const main = Math.min(p, 1);
  return `
  <div class="ring ${over ? 'over' : ''}" role="img" aria-label="З'їдено ${fmt(eaten)} з ${fmt(goal)} ккал">
    <svg viewBox="0 0 164 164">
      <circle class="track" cx="82" cy="82" r="${r}" fill="none" stroke-width="16"/>
      <circle class="bar" cx="82" cy="82" r="${r}" fill="none" stroke-width="16" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - main)}" ${main === 0 ? 'opacity="0"' : ''}/>
    </svg>
    <div class="ring-center">
      <div class="ring-num">${fmt(Math.abs(goal - eaten))}</div>
      <div class="ring-cap">${over ? 'понад норму' : 'залишилось'}</div>
    </div>
  </div>`;
}
function macroCard(label, color, val, target) {
  const pct = target ? clamp((val / target) * 100, 0, 100) : 0;
  return `<div class="macro" style="--c:var(${color})">
    <div class="macro-k"><i class="dot"></i>${label}</div>
    <div class="macro-v">${fmt(val)}<small> / ${fmt(target)} г</small></div>
    <div class="meter"><span style="width:${pct}%"></span></div>
  </div>`;
}
function dayQuip(eaten, goal) {
  const p = goal ? eaten / goal : 0;
  if (p > 1.25) return { text: Q.wayOver, warn: true };
  if (p > 1.03) return { text: Q.over, warn: true };
  if (p >= 0.97) return { text: Q.exact };
  if (p >= 0.9) return { text: Q.almost };
  return null;
}
function viewToday() {
  const meals = state.days[viewDate] || [];
  const tot = dayTotals(viewDate);
  const t = macroTargets();
  const isToday = viewDate === dayKey(new Date());
  const quip = isToday && meals.length ? dayQuip(tot.kcal, t.kcal) : null;

  const groups = MEAL_TYPES.map((mt) => {
    const list = meals.filter((m) => m.type === mt.id);
    if (!list.length) return '';
    const sum = sumItems(list.flatMap((m) => m.items)).kcal;
    return `
      <div class="section-head"><h2>${mt.label}</h2><span class="aside">${fmt(sum)} ккал</span></div>
      <div class="list meal-list">
        ${list.map((m) => {
          const k = sumItems(m.items);
          const time = new Date(m.time).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
          return `<div class="swipe" data-id="${m.id}">
            <div class="swipe-bg"><button class="swipe-del" data-del-meal="${m.id}" aria-label="Видалити ${esc(m.title)}">${I.trash}<span>Видалити</span></button></div>
            <button class="row swipe-row" data-meal="${m.id}">
              ${m.thumb ? `<img class="meal-thumb" src="${m.thumb}" alt="">` : `<span class="meal-thumb">${I.fork}</span>`}
              <span class="row-main">
                <span class="row-title">${esc(m.title)}</span>
                <span class="row-sub">${time} · Б ${fmt(k.protein)} · Ж ${fmt(k.fat)} · В ${fmt(k.carbs)}</span>
              </span>
              <span class="meal-kcal">${fmt(k.kcal)}<small>ккал</small></span>
              ${I.chev}
            </button>
          </div>`;
        }).join('')}
      </div>`;
  }).join('');

  const emptyTitle = !isToday ? 'У цей день записів немає' : isNight() ? Q.nightEmpty : Q.dayEmpty;
  const empty = `
    <div class="empty">
      ${plateSVG({ size: 124, egg: true })}
      <h3>${emptyTitle}</h3>
      <p>Сфотографуйте тарілку — hatePlate розпізнає продукти й порахує калорії. Потім можна підправити грами.</p>
      <button class="btn btn-primary" data-act="add">${I.camera}<span>Додати їжу</span></button>
    </div>`;

  return `
    <div class="nav-top">
      ${brand()}
      <div class="date-nav">
        <button class="icon-btn" data-act="prev" aria-label="Попередній день">${I.chevL}</button>
        <button class="icon-btn" data-act="next" aria-label="Наступний день" ${isToday ? 'disabled' : ''}>${I.chevR}</button>
      </div>
    </div>
    <h1 class="large-title">${dayTitle(viewDate)}</h1>
    <p class="subtitle">${daySubtitle(viewDate)}</p>

    <section class="hero" aria-label="Калорії за день">
      ${ring(tot.kcal, t.kcal)}
      <div class="hero-stats">
        <div><div class="stat-k">З'їдено</div><div class="stat-v">${fmt(tot.kcal)}<small>ккал</small></div></div>
        <div><div class="stat-k">Норма</div><div class="stat-v">${fmt(t.kcal)}<small>ккал</small></div></div>
        <div><div class="stat-k">Прийомів</div><div class="stat-v">${meals.length}</div></div>
      </div>
      ${quip ? `<p class="quip ${quip.warn ? 'warn' : ''}">${quip.text}</p>` : ''}
    </section>
    <div class="macros">
      ${macroCard('Білки', '--m1', tot.protein, t.protein)}
      ${macroCard('Жири', '--m2', tot.fat, t.fat)}
      ${macroCard('Вуглеводи', '--m3', tot.carbs, t.carbs)}
    </div>
    ${meals.length ? groups : empty}
  `;
}
afterRender.today = (view) => {
  bindSwipes(view);
  view.onclick = (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'prev') { viewDate = shiftDay(viewDate, -1); render(-1); return; }
    if (act === 'next') { viewDate = shiftDay(viewDate, 1); render(1); return; }
    if (act === 'add') { openAddMenu(); return; }
    const del = e.target.closest('[data-del-meal]');
    if (del) { deleteMeal(del.closest('.swipe')); return; }
    const row = e.target.closest('[data-meal]');
    if (row) {
      const w = row.closest('.swipe');
      if (swipeState.suppress) return;
      if (w?.classList.contains('open')) { closeSwipe(w); return; }
      const meal = (state.days[viewDate] || []).find((m) => m.id === row.dataset.meal);
      if (meal) openEditor({ meal, day: viewDate });
    }
  };
};

/* Свайп для видалення */
const DEL_W = 92;
const swipeState = { suppress: false };
function closeSwipe(w) {
  if (!w) return;
  w.classList.remove('open', 'active');
  $('.swipe-row', w).style.transform = '';
}
function bindSwipes(view) {
  $$('.swipe', view).forEach((w) => {
    const row = $('.swipe-row', w);
    let sx = null, sy = 0, dx = 0, mode = null, base = 0;
    row.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      sx = e.clientX; sy = e.clientY; mode = null; dx = 0;
      base = w.classList.contains('open') ? -DEL_W : 0;
      $$('.swipe.open', view).forEach((o) => o !== w && closeSwipe(o));
    });
    row.addEventListener('pointermove', (e) => {
      if (sx == null) return;
      const mx = e.clientX - sx, my = e.clientY - sy;
      if (!mode) {
        if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my) * 1.2) {
          mode = 'x';
          try { row.setPointerCapture(e.pointerId); } catch { /* ignore */ }
          row.style.transition = 'none';
          w.classList.add('active');
        } else if (Math.abs(my) > 8) { mode = 'y'; }
      }
      if (mode === 'x') {
        dx = base + mx;
        if (dx > 0) dx = dx / 5;
        const lim = -w.offsetWidth;
        row.style.transform = `translateX(${Math.max(lim, dx)}px)`;
      }
    });
    const end = () => {
      if (mode === 'x') {
        row.style.transition = '';
        swipeState.suppress = true;
        setTimeout(() => (swipeState.suppress = false), 60);
        if (dx < -w.offsetWidth * 0.55) deleteMeal(w);
        else if (dx < -DEL_W / 2) { w.classList.add('open'); row.style.transform = `translateX(${-DEL_W}px)`; }
        else closeSwipe(w);
      }
      sx = null; mode = null;
    };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
  });
}
function deleteMeal(w) {
  const id = w.dataset.id;
  const list = state.days[viewDate] || [];
  const idx = list.findIndex((m) => m.id === id);
  if (idx < 0) return;
  const [removed] = list.splice(idx, 1);
  const day = viewDate;
  save();
  const row = $('.swipe-row', w);
  w.classList.add('active');
  row.style.transform = 'translateX(-100%)';
  const h = w.offsetHeight;
  w.animate([{ height: `${h}px` }, { height: '0px' }], { duration: 300, delay: 160, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' })
    .finished.then(() => render()).catch(() => render());
  toast('Прийом видалено', {
    kind: 'plain', action: 'Повернути',
    onAction: () => {
      const l = state.days[day] || (state.days[day] = []);
      l.push(removed);
      l.sort((a, b) => new Date(a.time) - new Date(b.time));
      save();
      viewDate = day;
      render();
    },
  });
}

/* ================= ДОДАВАННЯ ================= */
function openAddMenu() {
  const favCount = state.favorites.length;
  const s = openSheet({
    title: 'Додати їжу',
    small: true,
    body: `
      <div class="add-grid">
        <button class="add-tile" data-pick="camera">${I.camera}<b>Камера<span>Сфотографувати тарілку</span></b></button>
        <button class="add-tile" data-pick="gallery">${I.photo}<b>Галерея<span>Вибрати готове фото</span></b></button>
        <button class="add-tile" data-pick="text">${I.pencil}<b>Описати<span>Текстом, без фото</span></b></button>
        <button class="add-tile" data-pick="fav" ${favCount ? '' : 'disabled'}>${I.star}<b>Улюблені<span>${favCount ? `${favCount} збережено` : 'Поки порожньо'}</span></b></button>
      </div>
      <p class="group-foot" style="margin:14px 4px 0">Порада: знімайте зверху або під кутом ~45°, і щоб у кадр потрапила виделка чи ложка — так вага оцінюється точніше.</p>`,
  });
  s.body.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-pick]')?.dataset.pick;
    if (!pick) return;
    if (pick === 'camera') { $('#pick-camera').click(); s.close(); }
    if (pick === 'gallery') { $('#pick-gallery').click(); s.close(); }
    if (pick === 'text') { s.close(); setTimeout(openTextSheet, 160); }
    if (pick === 'fav') { s.close(); setTimeout(openFavorites, 160); }
  });
}
async function handleMealPhoto(file) {
  if (!file) return;
  let img;
  try { img = await prepareImage(file); }
  catch (e) { toast(e.message || 'Не вдалося відкрити фото.', { kind: 'warn' }); return; }
  openEditor({ photo: img.full, thumb: img.thumb, request: { mode: 'meal', image: img.full } });
}
function openTextSheet() {
  const examples = ['Два варені яйця і тост з маслом', 'Капучино 300 мл з цукром', 'Борщ зі сметаною і шматок хліба', 'Банан і жменя мигдалю'];
  const s = openSheet({
    title: 'Описати їжу', right: 'Далі', small: true, onRight: () => go(),
    body: `
      <textarea class="text-area mt-s" id="meal-text" placeholder="Наприклад: тарілка гречки з куркою, салат з огірків і помідорів з олією" maxlength="600" enterkeyhint="done"></textarea>
      <div class="examples">${examples.map((x) => `<button class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <p class="group-foot" style="margin:14px 4px 0">Вказуйте кількість, якщо знаєте: «200 г», «2 шт.», «склянка». Так результат точніший.</p>`,
  });
  const ta = $('#meal-text', s.el);
  setTimeout(() => ta.focus(), 380);
  s.body.addEventListener('click', (e) => {
    const ex = e.target.closest('[data-ex]')?.dataset.ex;
    if (ex) { ta.value = ex; ta.focus(); }
  });
  function go() {
    const text = ta.value.trim();
    if (!text) { ta.focus(); return; }
    s.close();
    setTimeout(() => openEditor({ request: { mode: 'text', text }, textSource: text }), 160);
  }
}
function openFavorites() {
  const s = openSheet({ title: 'Улюблені', left: 'Закрити' });
  const draw = () => {
    s.setBody(state.favorites.length ? `
      <div class="list meal-list mt-s">
        ${state.favorites.map((f) => {
          const k = sumItems(f.items);
          return `<div class="row">
            ${f.thumb ? `<img class="meal-thumb" src="${f.thumb}" alt="">` : `<span class="meal-thumb">${I.fork}</span>`}
            <button class="row-main" data-use="${f.id}" style="text-align:left">
              <span class="row-title">${esc(f.title)}</span>
              <span class="row-sub">${fmt(k.kcal)} ккал · Б ${fmt(k.protein)} · Ж ${fmt(k.fat)} · В ${fmt(k.carbs)}</span>
            </button>
            <button class="item-del" data-del="${f.id}" aria-label="Видалити з улюблених">${I.minusCircle}</button>
          </div>`;
        }).join('')}
      </div>
      <p class="group-foot">Натисніть на страву, щоб додати її. Перед збереженням можна змінити грами.</p>` : '<p class="center muted mt-l">Улюблених страв поки немає.</p>');
  };
  draw();
  s.body.addEventListener('click', (e) => {
    const use = e.target.closest('[data-use]')?.dataset.use;
    const del = e.target.closest('[data-del]')?.dataset.del;
    if (use) {
      const f = state.favorites.find((x) => x.id === use);
      s.close();
      setTimeout(() => openEditor({ fromFavorite: f }), 160);
    }
    if (del) { state.favorites = state.favorites.filter((x) => x.id !== del); save(); draw(); }
  });
}

/* ================= РЕДАКТОР СТРАВИ ================= */
function autosize(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}
function openEditor({ photo, thumb, request, meal, day, fromFavorite, textSource } = {}) {
  const editing = Boolean(meal);
  const ed = {
    title: meal?.title || fromFavorite?.title || '',
    items: (meal?.items || fromFavorite?.items || []).map((it) => ({ ...structuredClone(it), uid: uid() })),
    type: meal?.type || defaultMealType(),
    questions: [],
    answers: {},
    fav: editing ? state.favorites.some((f) => f.sourceId === meal.id) : false,
    thumb: meal?.thumb || fromFavorite?.thumb || thumb || null,
    photo: photo || meal?.thumb || fromFavorite?.thumb || null,
    day: day || viewDate,
  };

  const s = openSheet({ title: editing ? 'Прийом їжі' : 'Новий прийом', right: request ? '' : 'Зберегти', onRight: () => commit() });

  const photoHead = (scan) => ed.photo
    ? `<div class="photo-head ${editing || fromFavorite ? 'compact' : ''}"><img src="${ed.photo}" alt="Фото страви">${scan ? '<div class="scan"></div>' : ''}</div>`
    : '';

  function showLoading() {
    s.setBody(`
      ${photoHead(true)}
      ${textSource ? `<div class="banner mt-s">${I.pencil}<span>${esc(textSource)}</span></div>` : ''}
      <div class="skeleton"><div class="sk lg"></div><div class="sk" style="width:40%"></div><div class="sk row"></div><div class="sk row"></div><div class="sk row"></div></div>
      <div class="loading-cap"><span class="spinner"></span>${request.mode === 'text' ? 'Розбираю опис…' : 'Розпізнаю продукти…'}</div>`);
    s.setFoot('');
  }
  function showError(msg, title) {
    s.setBody(`
      ${photoHead(false)}
      <div class="banner ${title ? 'warn' : 'error'} mt-m">${I.warn}<span>${title ? `<b>${esc(title)}</b>` : ''}${esc(msg)}</span></div>
      <div class="row-actions mt-m">
        <button class="btn btn-gray" data-act="manual">Ввести вручну</button>
        <button class="btn btn-primary" data-act="retry">Ще раз</button>
      </div>`);
  }
  async function run() {
    showLoading();
    try {
      const r = await analyze(request);
      if (s.closed) return;
      if (!r.is_food) {
        showError(r.message || 'Спробуйте зняти ближче й при кращому освітленні.', Q.notFood);
        return;
      }
      ed.title = r.title;
      ed.items = r.items.map((it) => ({ ...it, uid: uid() }));
      ed.questions = r.questions || [];
      s.setRight('Зберегти', () => commit());
      draw();
    } catch (e) {
      if (!s.closed) showError(e.message);
    }
  }

  const questionHtml = (q, qi) => `<div class="question" data-q="${qi}">
      <p>${I.sparkles}<span>${esc(q.text)}</span></p>
      <div class="chips">${q.options.map((o, oi) => `<button class="chip" data-qi="${qi}" data-oi="${oi}" aria-pressed="${ed.answers[qi] === oi}">${esc(o.label)}</button>`).join('')}</div>
    </div>`;

  function itemHtml(it) {
    const t = itemTotals(it);
    const c = it.confidence || 'high';
    return `<div class="row item" data-uid="${it.uid}">
      <div class="item-top">
        <input class="item-name" value="${esc(it.name)}" aria-label="Назва продукту" data-f="name" enterkeyhint="done">
        <span class="item-kcal" data-kcal>${fmt(t.kcal)} ккал</span>
        <button class="item-del" data-act="del" aria-label="Видалити ${esc(it.name)}">${I.minusCircle}</button>
      </div>
      <div class="item-meta">
        <span class="conf ${c}"><i class="dot"></i>${CONF_LABEL[c]}</span>
        <span class="item-macros" data-macros>Б <b>${fmt1(t.protein)}</b> Ж <b>${fmt1(t.fat)}</b> В <b>${fmt1(t.carbs)}</b></span>
        <div class="qty">
          <input class="grams-in" type="text" value="${it.grams}" data-f="grams" aria-label="Вага в грамах" maxlength="4">
          <span class="u">г</span>
          <div class="stepper"><button data-act="dec" aria-label="Менше">${I.minus}</button><button data-act="inc" aria-label="Більше">${I.plus}</button></div>
        </div>
        ${it.note ? `<span class="note">${esc(it.note)}</span>` : ''}
      </div>
    </div>`;
  }
  const totalsHtml = () => {
    const t = sumItems(ed.items);
    return `<span class="big">${fmt(t.kcal)}<small>ккал</small></span>
      <span class="pmc">
        <span><i class="dot" style="--c:var(--m1)"></i>Б <b>${fmt(t.protein)}</b></span>
        <span><i class="dot" style="--c:var(--m2)"></i>Ж <b>${fmt(t.fat)}</b></span>
        <span><i class="dot" style="--c:var(--m3)"></i>В <b>${fmt(t.carbs)}</b></span>
      </span>`;
  };
  function bindItems(root = s.el) {
    $$('[data-f="grams"]:not([data-bound])', root).forEach((inp) => {
      inp.dataset.bound = '1';
      const row = inp.closest('[data-uid]');
      const it = () => ed.items.find((i) => i.uid === row.dataset.uid);
      numField(inp, {
        min: 1, max: 3000,
        onLive: (n) => { const x = it(); if (x) { x.grams = Math.round(n); refreshTotals(row, x); } },
        onCommit: (n) => { const x = it(); if (x) { x.grams = Math.round(n); refreshTotals(row, x); } },
      });
    });
  }

  function draw() {
    const lowCount = ed.items.filter((i) => i.confidence === 'low').length;
    s.setBody(`
      ${photoHead(false)}
      <textarea class="title-input" id="ed-title" rows="1" placeholder="Назва" aria-label="Назва прийому їжі" maxlength="80" enterkeyhint="done">${esc(ed.title)}</textarea>
      <div class="totals" id="ed-totals">${totalsHtml()}</div>

      ${ed.questions.length ? `<div class="group-label">Уточніть, щоб було точніше</div>${ed.questions.map(questionHtml).join('')}` : ''}
      ${lowCount ? `<div class="banner warn mt-m">${I.warn}<span>Деякі продукти розпізнано з сумнівом. Перевірте назви й вагу — їх можна виправити прямо в списку.</span></div>` : ''}

      <div class="group-label">Продукти</div>
      <div class="list" id="ed-items">${ed.items.map(itemHtml).join('')}</div>
      <div class="list mt-s">
        <form class="quick-add" id="ed-quick">
          <input id="ed-quick-in" placeholder="Додати: 1 ст. л. сметани" aria-label="Додати продукт текстом" maxlength="200" enterkeyhint="send">
          <button class="btn btn-tinted" type="submit">Додати</button>
        </form>
      </div>
      <p class="group-foot">Напишіть, що ще було на тарілці, — hatePlate порахує і додасть до списку.</p>

      <div class="group-label">Прийом їжі</div>
      ${segmented('type', MEAL_TYPES.map((m) => [m.id, m.label]), ed.type, 'id="ed-type"')}

      <div class="list mt-m">
        <label class="row">
          <span class="row-glyph">${I.star}</span>
          <span class="row-main">В улюблені</span>
          <span class="switch"><input type="checkbox" id="ed-fav" ${ed.fav ? 'checked' : ''}><span></span></span>
        </label>
      </div>
      ${editing ? '<div class="list mt-m"><button class="row danger" data-act="delete-meal">Видалити прийом</button></div>' : ''}
    `);
    s.setFoot(`<button class="btn btn-primary btn-block" data-act="save">${editing ? 'Зберегти зміни' : 'Додати в щоденник'}</button>`);
    autosize($('#ed-title', s.el));
    initSegmented($('#ed-type', s.el));
    bindItems();
  }
  function refreshTotals(itemEl, it) {
    if (itemEl && it) {
      const t = itemTotals(it);
      $('[data-kcal]', itemEl).textContent = `${fmt(t.kcal)} ккал`;
      $('[data-macros]', itemEl).innerHTML = `Б <b>${fmt1(t.protein)}</b> Ж <b>${fmt1(t.fat)}</b> В <b>${fmt1(t.carbs)}</b>`;
    }
    const tot = $('#ed-totals', s.el);
    if (tot) tot.innerHTML = totalsHtml();
  }
  const findItem = (el) => {
    const row = el.closest('[data-uid]');
    return row ? [row, ed.items.find((i) => i.uid === row.dataset.uid)] : [null, null];
  };

  s.el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'retry') return run();
    if (a === 'manual') {
      ed.items = [];
      s.setRight('Зберегти', () => commit());
      draw();
      setTimeout(() => $('#ed-quick-in', s.el)?.focus(), 60);
      return;
    }
    if (a === 'save') return commit();
    if (a === 'delete-meal') {
      if (!confirm('Видалити цей прийом їжі?')) return;
      state.days[ed.day] = (state.days[ed.day] || []).filter((m) => m.id !== meal.id);
      save(); s.close(); render(); toast('Видалено');
      return;
    }
    if (a === 'inc' || a === 'dec') {
      const [row, it] = findItem(e.target);
      if (!it) return;
      const step = it.grams < 30 ? 5 : 10;
      it.grams = clamp(Math.round((it.grams + (a === 'inc' ? step : -step)) / step) * step, 1, 3000);
      const inp = $('[data-f="grams"]', row);
      inp.value = it.grams; inp.dataset.last = it.grams;
      refreshTotals(row, it);
      return;
    }
    if (a === 'del') {
      const [row, it] = findItem(e.target);
      if (!it) return;
      ed.items = ed.items.filter((x) => x !== it);
      if (it.fromQ != null) delete ed.answers[it.fromQ];
      const h = row.offsetHeight;
      row.animate([{ opacity: 1, height: `${h}px` }, { opacity: 0, height: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 260, easing: 'ease-out' }).finished.then(() => row.remove());
      $$('.chip[data-qi]', s.el).forEach((c) => c.setAttribute('aria-pressed', String(ed.answers[c.dataset.qi] === Number(c.dataset.oi))));
      refreshTotals();
      return;
    }
    const chip = e.target.closest('[data-qi]');
    if (chip) {
      const qi = Number(chip.dataset.qi), oi = Number(chip.dataset.oi);
      ed.items = ed.items.filter((i) => i.fromQ !== qi);
      if (ed.answers[qi] === oi) delete ed.answers[qi];
      else {
        ed.answers[qi] = oi;
        const add = ed.questions[qi].options[oi].add;
        if (add) ed.items.push({ ...structuredClone(add), uid: uid(), fromQ: qi, confidence: 'medium' });
      }
      $$(`.chip[data-qi="${qi}"]`, s.el).forEach((c) => c.setAttribute('aria-pressed', String(ed.answers[qi] === Number(c.dataset.oi))));
      $('#ed-items', s.el).innerHTML = ed.items.map(itemHtml).join('');
      bindItems();
      refreshTotals();
      return;
    }
    const type = e.target.closest('#ed-type [data-v]')?.dataset.v;
    if (type) ed.type = type;
  });
  s.el.addEventListener('input', (e) => {
    if (e.target.id === 'ed-title') { ed.title = e.target.value.replace(/\n/g, ' '); autosize(e.target); return; }
    if (e.target.dataset.f === 'name') { const [, it] = findItem(e.target); if (it) it.name = e.target.value; }
  });
  s.el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.target.id === 'ed-title' || e.target.dataset.f === 'name')) { e.preventDefault(); e.target.blur(); }
  });
  s.el.addEventListener('change', (e) => { if (e.target.id === 'ed-fav') ed.fav = e.target.checked; });
  s.el.addEventListener('submit', async (e) => {
    if (e.target.id !== 'ed-quick') return;
    e.preventDefault();
    const input = $('#ed-quick-in', s.el);
    const btn = $('button', e.target);
    const text = input.value.trim();
    if (!text) return;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';
    try {
      const r = await analyze({ mode: 'text', text });
      if (!r.items.length) throw new Error(r.message || 'Не вдалося розпізнати продукт.');
      const added = r.items.map((it) => ({ ...it, uid: uid() }));
      ed.items.push(...added);
      if (!ed.title) { ed.title = r.title; const ti = $('#ed-title', s.el); ti.value = r.title; autosize(ti); }
      $('#ed-items', s.el).insertAdjacentHTML('beforeend', added.map(itemHtml).join(''));
      bindItems();
      refreshTotals();
      input.value = '';
    } catch (err) {
      toast(err.message, { kind: 'warn' });
    } finally {
      btn.disabled = false;
      btn.textContent = 'Додати';
    }
  });

  function commit() {
    document.activeElement?.blur?.();
    if (!ed.items.length) { toast('Додайте хоча б один продукт.', { kind: 'warn' }); return; }
    const clean = ed.items.map(({ uid: _u, fromQ: _q, ...rest }) => rest);
    const title = (ed.title || '').trim() || clean[0].name;
    const list = state.days[ed.day] || (state.days[ed.day] = []);
    const streakBefore = streakFrom(dayKey(new Date()));
    let id;
    if (editing) {
      const m = list.find((x) => x.id === meal.id);
      Object.assign(m, { title, items: clean, type: ed.type });
      id = m.id;
    } else {
      id = uid();
      const now = new Date();
      const time = ed.day === dayKey(now) ? now : new Date(parseDay(ed.day).setHours(now.getHours(), now.getMinutes()));
      list.push({ id, type: ed.type, time: time.toISOString(), title, items: clean, thumb: ed.thumb });
      list.sort((a, b) => new Date(a.time) - new Date(b.time));
    }
    const existing = state.favorites.find((f) => f.sourceId === id || (fromFavorite && f.id === fromFavorite.id));
    if (ed.fav && !existing) state.favorites.unshift({ id: uid(), sourceId: id, title, items: clean, thumb: ed.thumb });
    else if (ed.fav && existing) Object.assign(existing, { title, items: clean });
    else if (!ed.fav && existing && existing.sourceId === id) state.favorites = state.favorites.filter((f) => f !== existing);
    save();
    s.close();
    viewDate = ed.day;
    if (currentTab !== 'today') setTab('today'); else render();

    const streakAfter = streakFrom(dayKey(new Date()));
    if (!editing && streakBefore < 14 && streakAfter === 14) toast(Q.streak14, { kind: 'quip', ms: 3600 });
    else if (!editing && isNight()) toast(Q.nightAdded, { kind: 'quip' });
    else toast(editing ? 'Зміни збережено' : 'Додано в щоденник');
  }

  if (request) run(); else draw();
}

/* ================= СТАТИСТИКА ================= */
function viewStats() {
  const today = dayKey(new Date());
  const keys = Array.from({ length: statsRange }, (_, i) => shiftDay(today, i - statsRange + 1));
  const goal = macroTargets().kcal;
  const vals = keys.map((k) => ({ k, v: dayTotals(k).kcal, n: (state.days[k] || []).length }));
  const logged = vals.filter((d) => d.n > 0);
  const avg = logged.length ? logged.reduce((a, d) => a + d.v, 0) / logged.length : 0;
  const inRange = logged.filter((d) => Math.abs(d.v - goal) <= goal * 0.1).length;
  const streak = streakFrom(today);

  const macro = logged.reduce((a, d) => {
    const t = dayTotals(d.k);
    a.p += t.protein * 4; a.f += t.fat * 9; a.c += t.carbs * 4;
    return a;
  }, { p: 0, f: 0, c: 0 });
  const mSum = macro.p + macro.f + macro.c || 1;
  const pct = (x) => Math.round((x / mSum) * 100);

  const W = 340, H = 170, top = 14, bottom = 22, left = 2, right = 36;
  const maxV = Math.max(goal * 1.25, ...vals.map((d) => d.v), 100);
  const y = (v) => top + (H - top - bottom) * (1 - v / maxV);
  const slot = (W - left - right) / vals.length;
  const bw = Math.max(3, Math.min(24, slot * 0.6));
  const bars = vals.map((d, i) => {
    const x = left + i * slot + (slot - bw) / 2;
    const h = d.v > 0 ? Math.max(3, H - bottom - y(d.v)) : 3;
    const cls = ['b', d.v === 0 ? 'empty' : '', d.k === today ? 'today' : '', d.v > goal * 1.1 ? 'over' : ''].join(' ');
    const label = statsRange === 7
      ? parseDay(d.k).toLocaleDateString('uk-UA', { weekday: 'short' }).replace('.', '')
      : (i % 5 === 4 || i === vals.length - 1 ? String(parseDay(d.k).getDate()) : '');
    return `<rect class="${cls}" x="${x.toFixed(1)}" y="${(H - bottom - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(bw / 2, 5).toFixed(1)}"><title>${dayTitle(d.k)}: ${fmt(d.v)} ккал</title></rect>
      ${label ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle">${label}</text>` : ''}`;
  }).join('');
  const gy = y(goal).toFixed(1);

  return `
    <div class="nav-top">${brand()}</div>
    <h1 class="large-title">Статистика</h1>
    <div class="mt-s">${segmented('range', [[7, '7 днів'], [30, '30 днів']], statsRange)}</div>

    <section class="card chart" aria-label="Калорії по днях">
      <div class="chart-top">
        <div><div class="chart-k">В середньому за день</div><div class="chart-v">${fmt(avg)}<small>ккал</small></div></div>
        <div style="text-align:right"><div class="chart-k">Норма</div><div class="stat-v">${fmt(goal)}</div></div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Стовпчики калорій за ${statsRange} днів, пунктир — норма">
        <line class="base" x1="0" x2="${W - right + 4}" y1="${H - bottom}" y2="${H - bottom}"/>
        <line class="goal" x1="0" x2="${W - right + 4}" y1="${gy}" y2="${gy}"/>
        <text x="${W}" y="${Number(gy) + 4}" text-anchor="end" style="fill:var(--accent);font-weight:600">${fmt(goal)}</text>
        ${bars}
      </svg>
    </section>

    <div class="tiles">
      <div class="tile"><div class="stat-k">Днів у нормі</div><div class="stat-v">${inRange}<small>з ${logged.length}</small></div></div>
      <div class="tile"><div class="stat-k">Серія записів</div><div class="stat-v">${streak}<small>${plural(streak, 'день', 'дні', 'днів')}</small></div></div>
    </div>
    ${streak >= 14 ? `<p class="quip-line">${Q.streak14}</p>` : ''}

    <section class="card">
      <div class="chart-k">Звідки калорії</div>
      ${logged.length ? `
      <div class="split" aria-hidden="true">
        <span style="--c:var(--m1);width:${pct(macro.p)}%"></span>
        <span style="--c:var(--m2);width:${pct(macro.f)}%"></span>
        <span style="--c:var(--m3);width:${pct(macro.c)}%"></span>
      </div>
      <div class="legend">
        <span><i class="dot" style="--c:var(--m1)"></i>Білки <b>${pct(macro.p)}%</b></span>
        <span><i class="dot" style="--c:var(--m2)"></i>Жири <b>${pct(macro.f)}%</b></span>
        <span><i class="dot" style="--c:var(--m3)"></i>Вуглеводи <b>${pct(macro.c)}%</b></span>
      </div>` : '<p class="muted" style="margin:10px 0 4px;font-size:15px">Додайте кілька прийомів їжі, і тут з\'явиться розподіл білків, жирів і вуглеводів.</p>'}
    </section>

    ${logged.length ? `
    <div class="group-label">По днях</div>
    <div class="list">
      ${[...logged].reverse().slice(0, 14).map((d) => `
        <button class="row" data-day="${d.k}">
          <span class="row-main"><span class="row-title">${dayTitle(d.k)}</span>
          <span class="row-sub">${d.n} ${plural(d.n, 'прийом', 'прийоми', 'прийомів')}</span></span>
          <span class="row-value" style="${d.v > goal * 1.1 ? 'color:var(--orange)' : ''}">${fmt(d.v)} ккал</span>
          ${I.chev}
        </button>`).join('')}
    </div>` : ''}
  `;
}
afterRender.stats = (view) => {
  view.onclick = (e) => {
    const r = e.target.closest('[data-seg="range"] [data-v]')?.dataset.v;
    if (r && Number(r) !== statsRange) { statsRange = Number(r); setTimeout(() => render(), 200); return; }
    const d = e.target.closest('[data-day]')?.dataset.day;
    if (d) { viewDate = d; setTab('today'); }
  };
};

/* ================= ТІЛО ================= */
function viewBody() {
  const consent = state.settings.bodyConsent;
  return `
    <div class="nav-top">${brand()}</div>
    <h1 class="large-title">Тіло</h1>
    <p class="subtitle">Поради щодо постави, тренувань і харчування</p>

    <section class="body-hero">
      <h2>Фото — і план на тиждень</h2>
      <p>hatePlate подивиться на поставу й загальну форму, підкаже, на чому зосередитись, і запропонує оновити ваші цілі.</p>
      <div class="body-actions">
        <button class="btn btn-primary" data-act="body-camera" ${consent ? '' : 'disabled'}>${I.camera}<span>Камера</span></button>
        <button class="btn btn-tinted" data-act="body-gallery" ${consent ? '' : 'disabled'}>${I.photo}<span>Галерея</span></button>
      </div>
    </section>

    <div class="list mt-s">
      <label class="consent">
        <input type="checkbox" id="body-consent" ${consent ? 'checked' : ''}>
        <span>Я розумію, що фото надсилається в Google Gemini для аналізу. hatePlate його не зберігає. На безкоштовному тарифі Google може використовувати запити для покращення своїх сервісів.</span>
      </label>
    </div>
    <p class="group-foot">Це загальні рекомендації, а не медичний висновок. Якщо є біль, травми чи хронічні захворювання — порадьтесь із лікарем або тренером.</p>

    <div class="group-label">Як зробити хороше фото</div>
    <div class="list">
      <ul class="tips">
        <li><span class="row-glyph gray">${I.bulb}</span><span>Рівне денне світло спереду, без різких тіней</span></li>
        <li><span class="row-glyph gray">${I.frame}</span><span>Повний зріст, камера на рівні грудей, 2–3 метри від вас</span></li>
        <li><span class="row-glyph gray">${I.figure}</span><span>Розслаблена природна стійка, руки вздовж тіла</span></li>
        <li><span class="row-glyph gray">${I.shirt}</span><span>Облягаючий спортивний одяг — так краще видно поставу</span></li>
      </ul>
    </div>

    ${state.bodyChecks.length ? `
      <div class="group-label">Попередні аналізи</div>
      <div class="list icons">
        ${state.bodyChecks.map((c) => `
          <button class="row" data-check="${c.id}">
            <span class="row-glyph">${I.figure}</span>
            <span class="row-main"><span class="row-title">${new Date(c.date).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span class="row-sub">${esc(c.result.summary)}</span></span>
            ${I.chev}
          </button>`).join('')}
      </div>
      <p class="group-foot">Зберігаються лише текстові поради, без фото.</p>` : ''}
  `;
}
afterRender.body = (view) => {
  view.onclick = (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'body-camera') $('#pick-body-camera').click();
    if (a === 'body-gallery') $('#pick-body-gallery').click();
    const id = e.target.closest('[data-check]')?.dataset.check;
    if (id) { const c = state.bodyChecks.find((x) => x.id === id); if (c) openBodyReport({ result: c.result, saved: c }); }
  };
  view.onchange = (e) => {
    if (e.target.id === 'body-consent') {
      state.settings.bodyConsent = e.target.checked;
      save();
      $$('[data-act^="body-"]', view).forEach((b) => (b.disabled = !e.target.checked));
    }
  };
};
async function handleBodyPhoto(file) {
  if (!file) return;
  let img;
  try { img = await prepareImage(file); } catch (e) { toast(e.message, { kind: 'warn' }); return; }
  openBodyReport({ photo: img.full });
}
const reportSection = (icon, title, list) => (list?.length
  ? `<div class="report-card"><h4>${icon}${title}</h4><ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '');

function goalsDiff(sg) {
  if (!sg) return null;
  const p = state.profile;
  const cur = macroTargets();
  const rows = [];
  if (sg.goal && sg.goal !== p.goal) rows.push({ k: 'Мета', from: GOALS[p.goal], to: GOALS[sg.goal] });
  // Нова норма: або запропонована, або перерахована з новою метою
  const nextKcal = sg.kcal ? Math.max(sg.kcal, safeFloor(p)) : (sg.goal && !p.customNorm ? computedNorm({ ...p, goal: sg.goal }) : null);
  if (nextKcal && Math.abs(nextKcal - cur.kcal) >= 20) rows.push({ k: 'Калорії', from: `${fmt(cur.kcal)}`, to: `${fmt(nextKcal)} ккал` });
  if (sg.protein && Math.abs(sg.protein - cur.protein) >= 3) rows.push({ k: 'Білок', from: `${fmt(cur.protein)}`, to: `${fmt(sg.protein)} г` });
  return rows;
}
function applyGoals(sg) {
  const p = state.profile;
  if (sg.goal) p.goal = sg.goal;
  if (sg.kcal || sg.protein) {
    const t = macroTargets();
    p.norm = sg.kcal ? Math.max(sg.kcal, safeFloor(p)) : (p.customNorm ? t.kcal : computedNorm(p));
    p.protein = sg.protein || (p.customNorm && p.protein) || null;
    p.customNorm = true;
  }
  save();
}
function goalsCard(r, applied) {
  const sg = r.suggested_goals;
  const rows = goalsDiff(sg);
  if (!rows) return '';
  if (!rows.length) {
    return `<div class="goals-card mt-m"><h4>Цілі</h4><p class="why">${esc(sg?.reason || 'Поточні цілі вже підходять — нічого міняти не треба.')}</p><div style="height:6px"></div></div>`;
  }
  return `<div class="goals-card mt-m" id="goals-card">
    <h4>Пропоновані цілі</h4>
    ${sg.reason ? `<p class="why">${esc(sg.reason)}</p>` : ''}
    ${rows.map((x) => `<div class="goal-row"><span class="row-main">${x.k}</span><span class="from">${esc(x.from)}</span>${I.arrow}<span class="to">${esc(x.to)}</span></div>`).join('')}
    <button class="btn ${applied ? 'btn-gray' : 'btn-primary'}" data-act="apply-goals" ${applied ? 'disabled' : ''}>${applied ? 'Цілі оновлено' : 'Оновити цілі'}</button>
  </div>`;
}

function openBodyReport({ photo, result, saved }) {
  const s = openSheet({ title: 'Аналіз тіла', left: 'Закрити' });
  let current = result;
  const draw = (r) => {
    if (!r.ok) {
      const msg = r.reason === 'minor'
        ? 'Цей аналіз доступний лише для дорослих. Для порад щодо фізичного розвитку краще звернутися до тренера чи лікаря.'
        : r.message || 'Не вдалося розгледіти тіло на фото. Спробуйте знімок у повний зріст при хорошому освітленні.';
      s.setBody(`<div class="banner warn mt-m">${I.warn}<span>${esc(msg)}</span></div>`);
      return;
    }
    const bf = r.body_fat_range;
    s.setBody(`
      <div class="list mt-s" style="padding:16px">
        <p class="summary">${esc(r.summary)}</p>
        ${bf ? `
          <div class="group-label" style="margin:18px 0 4px">Приблизний відсоток жиру</div>
          <div class="stat-v" style="font-size:30px">${fmt(bf.min)}–${fmt(bf.max)}<small>%</small></div>
          <div class="bf-scale"><span style="left:${clamp((bf.min - 5) / 40, 0, 0.96) * 100}%;width:${Math.max(4, ((bf.max - bf.min) / 40) * 100)}%"></span></div>
          <div class="bf-ticks"><span>5%</span><span>15%</span><span>25%</span><span>35%</span><span>45%</span></div>
          <p class="group-foot" style="margin:8px 0 0">Оцінка по фото дуже приблизна. Для точнішого результату — біоімпедансні ваги або вимірювання в спортзалі.</p>` : ''}
      </div>
      ${goalsCard(r, saved?.applied)}
      <div class="mt-m">
        ${reportSection(I.heart, 'Що вже добре', r.strengths)}
        ${reportSection(I.spine, 'Постава', r.posture)}
        ${reportSection(I.target, 'На що звернути увагу', r.focus)}
        ${reportSection(I.dumbbell, 'Тренування', r.training)}
        ${reportSection(I.leaf, 'Харчування', r.nutrition)}
      </div>
      ${r.see_specialist ? `<div class="banner mt-m">${I.stetho}<span>${esc(r.see_specialist)}</span></div>` : ''}
      <p class="group-foot" style="margin-top:14px">Рекомендації загальні й не замінюють консультацію лікаря чи тренера.</p>
      ${saved ? '<div class="list mt-m"><button class="row danger" data-act="del-check">Видалити аналіз</button></div>' : ''}
    `);
  };

  if (result) draw(result);
  else {
    s.setBody(`
      <div class="photo-head"><img src="${photo}" alt="Ваше фото" style="object-position:center 20%"><div class="scan"></div></div>
      <div class="skeleton"><div class="sk lg"></div><div class="sk"></div><div class="sk" style="width:80%"></div><div class="sk row"></div></div>
      <div class="loading-cap"><span class="spinner"></span>Аналізую поставу…</div>`);
    const p = state.profile;
    const t = macroTargets();
    analyze({ mode: 'body', image: photo, profile: { sex: p.sex, age: p.age, height: p.height, weight: p.weight, goal: p.goal, activity: p.activity, kcal: t.kcal, protein: t.protein } })
      .then((r) => {
        if (s.closed) return;
        current = r;
        if (r.ok) {
          saved = { id: uid(), date: new Date().toISOString(), result: r, applied: false };
          state.bodyChecks.unshift(saved);
          state.bodyChecks = state.bodyChecks.slice(0, 20);
          save();
          if (currentTab === 'body') render();
        }
        draw(r);
      })
      .catch((e) => { if (!s.closed) s.setBody(`<div class="banner error mt-m">${I.warn}<span>${esc(e.message)}</span></div>`); });
  }
  s.el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'apply-goals' && current?.suggested_goals) {
      applyGoals(current.suggested_goals);
      if (saved) { saved.applied = true; save(); }
      const btn = e.target.closest('[data-act]');
      btn.className = 'btn btn-gray'; btn.textContent = 'Цілі оновлено'; btn.disabled = true;
      toast('Цілі оновлено');
    }
    if (a === 'del-check' && confirm('Видалити цей аналіз?')) {
      state.bodyChecks = state.bodyChecks.filter((c) => c.id !== saved.id);
      save(); s.close(); render();
    }
  });
}

/* ================= ПРОФІЛЬ ================= */
const RULERS = {
  age: { title: 'Вік', min: 14, max: 100, step: 1, decimals: 0, unit: 'р.', mid: 0, major: 5, label: 5, spacing: 14 },
  height: { title: 'Зріст', min: 120, max: 230, step: 1, decimals: 0, unit: 'см', mid: 5, major: 10, label: 10, spacing: 11 },
  weight: { title: 'Вага', min: 30, max: 250, step: 0.1, decimals: 1, unit: 'кг', mid: 5, major: 10, label: 10, spacing: 9 },
};
const showVal = (k) => `${plain(state.profile[k], RULERS[k].decimals)} ${RULERS[k].unit}`;

function normCardHtml() {
  const t = macroTargets();
  const p = state.profile;
  const low = p.customNorm && Number(p.norm) < safeFloor(p);
  return `
    <div class="k">Денна норма${p.customNorm ? ' · власна' : ''}</div>
    <div class="v">${fmt(t.kcal)}<small>ккал</small></div>
    <div class="m">
      <span><i class="dot" style="--c:var(--m1)"></i>Білки <b>${t.protein} г</b></span>
      <span><i class="dot" style="--c:var(--m2)"></i>Жири <b>${t.fat} г</b></span>
      <span><i class="dot" style="--c:var(--m3)"></i>Вуглеводи <b>${t.carbs} г</b></span>
    </div>
    ${low ? `<div class="warn">Це нижче безпечного мінімуму (${safeFloor(p)} ккал). Тривалий сильний дефіцит шкодить здоров'ю.</div>` : ''}`;
}
function viewProfile() {
  const p = state.profile;
  const st = state.settings;
  const t = macroTargets();
  return `
    <div class="nav-top">${brand()}</div>
    <h1 class="large-title">Профіль</h1>

    <section class="norm-card" id="norm-card">${normCardHtml()}</section>

    <div class="group-label">Про вас</div>
    <div class="list">
      <div class="row"><span class="row-main">Стать</span><div class="segmented compact" data-seg="sex"><span class="seg-thumb"></span><button data-v="m" aria-pressed="${p.sex === 'm'}">Чоловіча</button><button data-v="f" aria-pressed="${p.sex === 'f'}">Жіноча</button></div></div>
      <button class="row" data-ruler="age"><span class="row-main">Вік</span><span class="row-value" data-show="age">${showVal('age')}</span>${I.chev}</button>
      <button class="row" data-ruler="height"><span class="row-main">Зріст</span><span class="row-value" data-show="height">${showVal('height')}</span>${I.chev}</button>
      <button class="row" data-ruler="weight"><span class="row-main">Вага</span><span class="row-value" data-show="weight">${showVal('weight')}</span>${I.chev}</button>
      <label class="row"><span class="row-main">Активність</span>
        <select data-p="activity">${ACTIVITY.map((a) => `<option value="${a.id}" ${Number(p.activity) === a.id ? 'selected' : ''}>${a.label}</option>`).join('')}</select>
        ${I.chev}
      </label>
    </div>
    <p class="group-foot" id="act-sub">${esc(ACTIVITY.find((a) => a.id === Number(p.activity))?.sub || '')}</p>

    <div class="group-label">Мета</div>
    ${segmented('goal', Object.entries(GOALS), p.goal)}
    <p class="group-foot">Норма рахується за формулою Міффліна — Сан-Жеора. Для схуднення — помірний дефіцит 15%, для набору — профіцит 10%.</p>

    <div class="list mt-m">
      <label class="row"><span class="row-main">Власні цілі</span><span class="switch"><input type="checkbox" data-p="customNorm" ${p.customNorm ? 'checked' : ''}><span></span></span></label>
      <label class="row" data-custom ${p.customNorm ? '' : 'hidden'}><span class="row-main">Калорії на день</span><input class="field" type="text" data-num="norm" value="${p.customNorm ? p.norm : t.kcal}"><span class="unit">ккал</span></label>
      <label class="row" data-custom ${p.customNorm ? '' : 'hidden'}><span class="row-main">Білок на день</span><input class="field" type="text" data-num="protein" value="${p.protein || t.protein}"><span class="unit">г</span></label>
    </div>
    <p class="group-foot">Вимкніть, щоб hatePlate знову рахував норму автоматично.</p>

    <div class="group-label">Вигляд</div>
    ${segmented('theme', [['auto', 'Авто'], ['light', 'Світла'], ['dark', 'Темна']], st.theme)}

    <div class="group-label">Доступ</div>
    <div class="list">
      <label class="row"><span class="row-glyph gray">${I.lock}</span><span class="row-main">Код доступу</span><input class="field" type="text" data-s="passcode" value="${esc(st.passcode)}" placeholder="не задано" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" style="width:130px"></label>
    </div>
    <p class="group-foot">Потрібен, лише якщо ви задали APP_PASSCODE у Vercel. Він не дає стороннім витрачати ваш ліміт Gemini.</p>

    <div class="group-label">Дані</div>
    <div class="list icons">
      <button class="row" data-act="export"><span class="row-glyph">${I.download}</span><span class="row-main">Експортувати</span>${I.chev}</button>
      <button class="row" data-act="import"><span class="row-glyph">${I.upload}</span><span class="row-main">Імпортувати</span>${I.chev}</button>
      <button class="row" data-act="wipe"><span class="row-glyph red">${I.trash}</span><span class="row-main" style="color:var(--red)">Видалити всі дані</span></button>
    </div>
    <p class="group-foot">Щоденник зберігається лише в цьому браузері. Експорт допоможе перенести його на інший пристрій.</p>

    <div class="about">${plateSVG({ size: 72, egg: true })}<b>hatePlate ${VERSION}</b>Калорії по фото — це оцінка, а не точне вимірювання.</div>
  `;
}
afterRender.profile = (view) => {
  const refreshNorm = () => { $('#norm-card', view).innerHTML = normCardHtml(); };
  $$('[data-num]', view).forEach((inp) => {
    const key = inp.dataset.num;
    const lim = key === 'norm' ? [800, 6000] : [20, 400];
    numField(inp, {
      min: lim[0], max: lim[1],
      onLive: (n) => { state.profile[key] = Math.round(n); save(); refreshNorm(); },
      onCommit: (n) => { state.profile[key] = Math.round(n); save(); refreshNorm(); },
    });
  });
  const pass = $('[data-s="passcode"]', view);
  pass.addEventListener('input', () => { state.settings.passcode = pass.value.trim(); save(); });
  pass.addEventListener('keydown', (e) => { if (e.key === 'Enter') pass.blur(); });

  view.onchange = (e) => {
    const f = e.target.dataset.p;
    if (f === 'activity') {
      state.profile.activity = Number(e.target.value);
      $('#act-sub', view).textContent = ACTIVITY.find((a) => a.id === state.profile.activity)?.sub || '';
    }
    if (f === 'customNorm') {
      const p = state.profile;
      const t = macroTargets();
      p.customNorm = e.target.checked;
      if (p.customNorm) {
        p.norm = t.kcal; p.protein = t.protein;
        $('[data-num="norm"]', view).value = p.norm;
        $('[data-num="protein"]', view).value = p.protein;
      } else { p.protein = null; }
      $$('[data-custom]', view).forEach((r) => (r.hidden = !p.customNorm));
    }
    save(); refreshNorm();
  };
  view.onclick = (e) => {
    const segBtn = e.target.closest('[data-seg] [data-v]');
    if (segBtn) {
      const field = segBtn.parentElement.dataset.seg;
      const v = segBtn.dataset.v;
      if (field === 'theme') { state.settings.theme = v; applyTheme(); }
      else { state.profile[field] = v; refreshNorm(); }
      save();
      return;
    }
    const r = e.target.closest('[data-ruler]')?.dataset.ruler;
    if (r) {
      openRuler({ ...RULERS[r], value: state.profile[r], onDone: (v) => {
        state.profile[r] = v; save();
        $(`[data-show="${r}"]`, view).textContent = showVal(r);
        refreshNorm();
      } });
      return;
    }
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'export') exportData();
    if (a === 'import') $('#pick-import').click();
    if (a === 'wipe' && confirm('Видалити щоденник, улюблені страви й налаштування? Це не можна скасувати.')) {
      localStorage.removeItem(STORE_KEY);
      localStorage.removeItem(LEGACY_KEY);
      Object.assign(state, defaults());
      applyTheme(); render(); toast('Дані видалено');
    }
  };
};

/* ---------------- Лінійка (як у «Здоров'ї») ---------------- */
function openRuler({ title, value, min, max, step, decimals, unit, mid, major, label, spacing, onDone }) {
  const n = Math.round((max - min) / step);
  const base = Math.round(min / step);
  const off = (every) => (((-base % every) + every) % every) * spacing;
  let cur = clamp(roundTo(value, decimals), min, max);
  const labels = [];
  for (let i = 0; i <= n; i++) if ((base + i) % label === 0) labels.push(`<span style="left:${i * spacing}px">${plain((base + i) * step, 0)}</span>`);
  const layers = [
    [`linear-gradient(90deg, var(--label-2) 0 1.5px, transparent 1.5px)`, `${spacing * major}px 40px`, `${off(major)}px 0`],
    mid ? [`linear-gradient(90deg, var(--label-3) 0 1px, transparent 1px)`, `${spacing * mid}px 28px`, `${off(mid)}px 0`] : null,
    [`linear-gradient(90deg, var(--label-3) 0 1px, transparent 1px)`, `${spacing}px 18px`, '0 0'],
  ].filter(Boolean);
  const bg = `background-image:${layers.map((l) => l[0]).join(',')};background-size:${layers.map((l) => l[1]).join(',')};background-position:${layers.map((l) => l[2]).join(',')}`;

  const s = openSheet({
    title, small: true, right: 'Готово',
    onRight: () => { document.activeElement?.blur?.(); onDone(cur); s.close(); },
    body: `
      <div class="ruler-val"><input class="ruler-num" type="text" value="${plain(cur, decimals)}" aria-label="${esc(title)}"><span class="ruler-unit">${unit}</span></div>
      <div class="ruler"><div class="ruler-scroll" tabindex="-1"><div class="ruler-track"><div class="ruler-ticks" style="${bg}">${labels.join('')}</div></div></div><div class="ruler-needle"></div></div>
      <p class="group-foot center" style="margin-top:16px">Прокрутіть шкалу або торкніться числа, щоб ввести з клавіатури</p>`,
  });
  const scroll = $('.ruler-scroll', s.el);
  const track = $('.ruler-track', s.el);
  const ticks = $('.ruler-ticks', s.el);
  const num = $('.ruler-num', s.el);
  const toIdx = (v) => Math.round((v - min) / step);
  const layout = () => {
    const vw = scroll.clientWidth;
    track.style.width = `${n * spacing + vw}px`;
    ticks.style.left = `${vw / 2}px`;
    ticks.style.width = `${n * spacing + 2}px`;
    scroll.scrollLeft = toIdx(cur) * spacing;
  };
  requestAnimationFrame(layout);
  let snapT;
  scroll.addEventListener('scroll', () => {
    const i = clamp(Math.round(scroll.scrollLeft / spacing), 0, n);
    const v = roundTo(min + i * step, decimals);
    if (v !== cur) { cur = v; if (document.activeElement !== num) { num.value = plain(v, decimals); num.dataset.last = v; } }
    clearTimeout(snapT);
    snapT = setTimeout(() => {
      const target = i * spacing;
      if (Math.abs(scroll.scrollLeft - target) > 0.5) scroll.scrollTo({ left: target, behavior: 'smooth' });
    }, 120);
  }, { passive: true });
  // Перетягування мишею (на комп'ютері)
  let dragX = null, dragL = 0;
  scroll.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; dragX = e.clientX; dragL = scroll.scrollLeft; scroll.setPointerCapture(e.pointerId); });
  scroll.addEventListener('pointermove', (e) => { if (dragX != null) scroll.scrollLeft = dragL - (e.clientX - dragX); });
  scroll.addEventListener('pointerup', () => { dragX = null; });
  numField(num, {
    min, max, decimals,
    onLive: (v) => { cur = v; scroll.scrollLeft = toIdx(v) * spacing; },
    onCommit: (v) => { cur = v; scroll.scrollTo({ left: toIdx(v) * spacing, behavior: 'smooth' }); },
  });
}

function applyTheme() {
  const t = state.settings.theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}
function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `hateplate-${dayKey(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
async function importData(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || typeof data.days !== 'object') throw new Error();
    if (!confirm('Замінити поточні дані даними з файлу?')) return;
    const d = defaults();
    Object.assign(state, d, data, { profile: { ...d.profile, ...data.profile }, settings: { ...d.settings, ...data.settings } });
    save(); applyTheme(); render(); toast('Дані імпортовано');
  } catch {
    toast('Файл не схожий на експорт hatePlate.', { kind: 'warn' });
  }
}

/* ================= ПАСХАЛКА: ТАРІЛКА ================= */
function hitPlate(svg) {
  if (svg.dataset.busy) return;
  const lvl = Number(svg.dataset.level || 0) + 1;
  if (lvl < 5) {
    svg.dataset.level = lvl;
    $$('.cr', svg).forEach((g) => { if (Number(g.dataset.l) <= lvl) g.style.display = ''; });
    if (!reduceMotion()) {
      const a = lvl % 2 ? 1 : -1;
      svg.animate([
        { transform: 'rotate(0) scale(1)' },
        { transform: `rotate(${-3 * a}deg) scale(.97)` },
        { transform: `rotate(${2 * a}deg) scale(1.01)` },
        { transform: 'rotate(0) scale(1)' },
      ], { duration: 280, easing: 'ease-out' });
    }
    return;
  }
  svg.dataset.busy = '1';
  const intact = $('.intact', svg);
  const shards = $('.shards', svg);
  const done = () => {
    $$('.cr', svg).forEach((g) => { if (Number(g.dataset.l) > 0) g.style.display = 'none'; });
    intact.style.visibility = '';
    shards.style.display = 'none';
    svg.dataset.level = 0;
    delete svg.dataset.busy;
  };
  toast(Q.shattered, { kind: 'quip' });
  if (reduceMotion()) { done(); return; }
  intact.style.visibility = 'hidden';
  shards.style.display = '';
  const anims = $$('.shard', shards).map((g, i) => {
    const mid = (Number(g.dataset.mid) * Math.PI) / 180;
    const dist = 34 + (i % 3) * 10;
    const dx = Math.cos(mid) * dist, dy = Math.sin(mid) * dist + 10;
    const rot = (i % 2 ? 1 : -1) * (14 + i * 4);
    g.style.transformBox = 'view-box';
    g.style.transformOrigin = `${g.dataset.cx}px ${g.dataset.cy}px`;
    return g.animate([
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, offset: 0.38, easing: 'cubic-bezier(.1,.6,.3,1)' },
      { transform: `translate(${dx * 1.05}px, ${dy * 1.05}px) rotate(${rot * 1.05}deg)`, offset: 0.55, easing: 'cubic-bezier(.6,0,.2,1)' },
      { transform: 'translate(0,0) rotate(0deg)' },
    ], { duration: 1500, easing: 'linear' });
  });
  Promise.all(anims.map((a) => a.finished)).then(done, done);
}
document.addEventListener('click', (e) => {
  const svg = e.target.closest?.('.plate-egg');
  if (svg) { e.stopPropagation(); hitPlate(svg); }
}, true);
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('plate-egg')) { e.preventDefault(); hitPlate(e.target); }
});

/* ================= ЗАПУСК ================= */
function bindFile(id, handler) {
  const input = $(id);
  input.addEventListener('change', () => {
    const f = input.files?.[0];
    input.value = '';
    handler(f);
  });
}
bindFile('#pick-camera', handleMealPhoto);
bindFile('#pick-gallery', handleMealPhoto);
bindFile('#pick-body-camera', handleBodyPhoto);
bindFile('#pick-body-gallery', handleBodyPhoto);
bindFile('#pick-import', importData);

$$('.tab').forEach((t) => t.addEventListener('click', () => setTab(t.dataset.tab)));
$('#fab').addEventListener('click', openAddMenu);
addEventListener('resize', () => moveIndicator(false));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && currentTab === 'today') render();
});
// Тап поза відкритим свайпом закриває його
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.swipe')) $$('.swipe.open').forEach(closeSwipe);
});

applyTheme();
render();
moveIndicator(false);
document.fonts?.ready.then(() => moveIndicator(false));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
