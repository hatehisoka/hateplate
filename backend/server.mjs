// Локальний запуск без Vercel: npm run dev  (ключ береться з файлу .env)
// Режим демо без ключа: MOCK=1 node server.mjs — відповіді-заглушки, щоб подивитися інтерфейс.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const PORT = Number(process.env.PORT) || 3000;
const MOCK = process.env.MOCK === '1';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml' };

function shim(req, res) {
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };
  req.query = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

const mockMeal = {
  is_food: true,
  title: 'Гречка з куркою і салатом',
  items: [
    { name: 'Гречка варена', grams: 180, per100: { kcal: 110, protein: 4.2, fat: 1.1, carbs: 21.3 }, confidence: 'high', note: '' },
    { name: 'Куряче філе запечене', grams: 130, per100: { kcal: 165, protein: 31, fat: 3.6, carbs: 0 }, confidence: 'medium', note: 'Вага приблизна: шматок частково під салатом' },
    { name: 'Салат з огірків і помідорів', grams: 120, per100: { kcal: 18, protein: 0.9, fat: 0.2, carbs: 3.6 }, confidence: 'high', note: '' },
  ],
  questions: [
    { text: 'Чи заправлений салат олією?', options: [
      { label: 'Так, 1 ст. л.', add: { name: 'Олія соняшникова', grams: 14, per100: { kcal: 899, protein: 0, fat: 99.9, carbs: 0 }, confidence: 'medium', note: '' } },
      { label: 'Трохи, 1 ч. л.', add: { name: 'Олія соняшникова', grams: 5, per100: { kcal: 899, protein: 0, fat: 99.9, carbs: 0 }, confidence: 'medium', note: '' } },
      { label: 'Ні', add: null },
    ] },
    { text: 'Гречку готували з маслом?', options: [
      { label: 'Так', add: { name: 'Масло вершкове', grams: 10, per100: { kcal: 748, protein: 0.5, fat: 82.5, carbs: 0.8 }, confidence: 'medium', note: '' } },
      { label: 'Ні', add: null },
    ] },
  ],
  message: '',
};
const mockBody = {
  ok: true, reason: '', message: '',
  summary: 'Загалом збалансована статура з хорошою базою для силових тренувань. Є легкий нахил голови вперед і трохи опущені плечі — типово для роботи за ноутбуком.',
  body_fat_range: { min: 15, max: 20 },
  posture: ['Голова трохи висунута вперед відносно плечей.', 'Плечі злегка заведені всередину.'],
  strengths: ['Рівномірно розвинені ноги.', 'Таз стоїть рівно, без помітного перекосу.'],
  focus: ['Зміцнити верх спини й задні дельти.', 'Розтягувати грудні м\'язи після тренувань.'],
  training: ['Тяга гантелі в нахилі — 3×10–12, двічі на тиждень.', 'Face pull з гумою — 3×15 щодня.', 'Планка — 3 підходи по 40–60 с.'],
  nutrition: ['Білок 1,6–2 г на кг ваги — розподіліть на 3–4 прийоми.', 'Додайте овочі до кожного основного прийому.'],
  see_specialist: '',
  suggested_goals: { goal: 'gain', kcal: 2600, protein: 140, reason: 'Хороша база для набору м\'язів: невеликий профіцит і більше білка допоможуть прогресувати в силових.' },
};

http.createServer(async (req, res) => {
  shim(req, res);
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (path.startsWith('/api/')) {
      if (MOCK) {
        let body = '';
        for await (const c of req) body += c;
        const mode = JSON.parse(body || '{}').mode;
        await new Promise((r) => setTimeout(r, 900));
        if (mode === 'body') return res.json({ result: mockBody });
        if (mode === 'text') return res.json({ result: { is_food: true, title: 'Сметана', items: [{ name: 'Сметана 15%', grams: 20, per100: { kcal: 158, protein: 2.6, fat: 15, carbs: 3 }, confidence: 'high', note: '' }], questions: [], message: '' } });
        return res.json({ result: mockMeal });
      }
      const name = path.slice(5).replace(/[^a-z]/g, '');
      const mod = await import(`./api/${name}.js`);
      return await mod.default(req, res);
    }
    let file = normalize(join(root, decodeURIComponent(path)));
    if (!file.startsWith(root)) { res.statusCode = 403; return res.end(); }
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
    const data = await readFile(file);
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(data);
  } catch (e) {
    res.statusCode = e.code === 'ENOENT' || e.code === 'ERR_MODULE_NOT_FOUND' ? 404 : 500;
    res.end(String(e.message || e));
  }
}).listen(PORT, () => console.log(`hatePlate: http://localhost:${PORT}${MOCK ? '  (демо-режим)' : ''}`));
