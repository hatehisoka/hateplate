import { generateJSON, checkPasscode, readJSONBody, GeminiError } from './_gemini.js';
import { MEAL_SYSTEM, TEXT_MEAL_HINT, BODY_SYSTEM } from './_prompts.js';

const MAX_IMAGE_CHARS = 4_000_000; // ~3 МБ зображення в base64

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Використовуйте POST.' });
    return;
  }
  if (!checkPasscode(req)) {
    res.status(401).json({ error: 'Невірний код доступу. Вкажіть його в Профілі → Код доступу.', code: 'passcode' });
    return;
  }

  let body;
  try {
    body = await readJSONBody(req);
  } catch {
    res.status(400).json({ error: 'Некоректний запит.' });
    return;
  }

  const mode = body.mode;
  try {
    if (mode === 'meal' || mode === 'text') {
      const parts = [];
      if (mode === 'meal') {
        const img = validateImage(body.image);
        parts.push({ inline_data: { mime_type: img.mime, data: img.data } });
        parts.push({ text: 'Проаналізуй їжу на фото.' + (body.text ? ` Коментар користувача: ${String(body.text).slice(0, 300)}` : '') });
      } else {
        const text = String(body.text || '').trim().slice(0, 600);
        if (!text) throw new GeminiError('Опишіть, що ви з\'їли.', 400, 'empty_text');
        parts.push({ text: `${TEXT_MEAL_HINT}\n\nОпис: ${text}` });
      }
      const { data, model } = await generateJSON({ system: MEAL_SYSTEM, parts });
      res.status(200).json({ result: normalizeMeal(data), model });
      return;
    }

    if (mode === 'body') {
      const img = validateImage(body.image);
      const profile = body.profile && typeof body.profile === 'object' ? body.profile : null;
      const context = profile
        ? `Дані профілю: стать ${profile.sex === 'f' ? 'жіноча' : 'чоловіча'}, вік ${num(profile.age)}, зріст ${num(profile.height)} см, вага ${num(profile.weight)} кг, коефіцієнт активності ${num(profile.activity)}, мета: ${goalText(profile.goal)}, поточна норма ${num(profile.kcal)} ккал і ${num(profile.protein)} г білка на день.`
        : 'Дані профілю не вказані.';
      const { data, model } = await generateJSON({
        system: BODY_SYSTEM,
        parts: [{ inline_data: { mime_type: img.mime, data: img.data } }, { text: context }],
        temperature: 0.3,
      });
      res.status(200).json({ result: normalizeBody(data), model });
      return;
    }

    res.status(400).json({ error: 'Невідомий режим.' });
  } catch (err) {
    const status = err instanceof GeminiError ? err.status : 500;
    const message = err?.name === 'AbortError'
      ? 'Модель відповідала надто довго. Спробуйте ще раз.'
      : err?.message === 'fetch failed'
        ? 'Сервер не зміг з\'єднатися з Google Gemini. Спробуйте ще раз за хвилину.'
        : err.message || 'Невідома помилка.';
    res.status(status).json({ error: message, code: err.code || 'error' });
  }
}

function validateImage(image) {
  if (typeof image !== 'string') throw new GeminiError('Не отримано фото.', 400, 'no_image');
  const m = image.match(/^data:(image\/(?:jpeg|png|webp|heic|heif));base64,(.+)$/);
  if (!m) throw new GeminiError('Непідтримуваний формат фото.', 400, 'bad_image');
  if (m[2].length > MAX_IMAGE_CHARS) throw new GeminiError('Фото завелике.', 413, 'too_big');
  return { mime: m[1], data: m[2] };
}

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 'невідомо');
const goalText = (g) => ({ lose: 'зменшити вагу', gain: 'набрати м\'язову масу', maintain: 'підтримувати форму' }[g] || 'не вказана');

const clamp = (v, lo, hi, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const str = (v, max = 120) => String(v ?? '').trim().slice(0, max);
const conf = (v) => (['high', 'medium', 'low'].includes(v) ? v : 'medium');

function per100(p) {
  return {
    kcal: clamp(p?.kcal, 0, 950),
    protein: clamp(p?.protein, 0, 100),
    fat: clamp(p?.fat, 0, 100),
    carbs: clamp(p?.carbs, 0, 100),
  };
}

function item(it) {
  return {
    name: str(it?.name, 60) || 'Продукт',
    grams: Math.round(clamp(it?.grams, 1, 3000, 100)),
    per100: per100(it?.per100),
    confidence: conf(it?.confidence),
    note: str(it?.note, 90),
  };
}

function normalizeMeal(d) {
  const items = Array.isArray(d?.items) ? d.items.slice(0, 12).map(item) : [];
  const questions = Array.isArray(d?.questions)
    ? d.questions.slice(0, 3).map((q) => ({
        text: str(q?.text, 120),
        options: Array.isArray(q?.options)
          ? q.options.slice(0, 4).map((o) => ({
              label: str(o?.label, 40) || '—',
              add: o?.add && typeof o.add === 'object' ? { ...item(o.add), confidence: 'medium', note: '' } : null,
            }))
          : [],
      })).filter((q) => q.text && q.options.length >= 2)
    : [];
  return {
    is_food: d?.is_food !== false && items.length > 0,
    title: str(d?.title, 60) || (items[0]?.name ?? 'Прийом їжі'),
    items,
    questions,
    message: str(d?.message, 240),
  };
}

function goals(g) {
  if (!g || typeof g !== 'object') return null;
  const goal = ['lose', 'maintain', 'gain'].includes(g.goal) ? g.goal : null;
  const k = Number(g.kcal);
  const p = Number(g.protein_g ?? g.protein);
  return {
    goal,
    kcal: Number.isFinite(k) && k >= 1200 && k <= 5000 ? Math.round(k / 10) * 10 : null,
    protein: Number.isFinite(p) && p >= 30 && p <= 300 ? Math.round(p) : null,
    reason: str(g.reason, 220),
  };
}

function list(v) {
  return Array.isArray(v) ? v.map((s) => str(s, 220)).filter(Boolean).slice(0, 6) : [];
}

function normalizeBody(d) {
  const ok = d?.ok !== false;
  const range = d?.body_fat_range && Number.isFinite(Number(d.body_fat_range.min)) && Number.isFinite(Number(d.body_fat_range.max))
    ? { min: clamp(d.body_fat_range.min, 3, 60), max: clamp(d.body_fat_range.max, 3, 60) }
    : null;
  return {
    ok,
    reason: str(d?.reason, 20),
    message: str(d?.message, 300),
    summary: str(d?.summary, 500),
    body_fat_range: ok ? range : null,
    posture: list(d?.posture),
    strengths: list(d?.strengths),
    focus: list(d?.focus),
    training: list(d?.training),
    nutrition: list(d?.nutrition),
    see_specialist: str(d?.see_specialist, 300),
    suggested_goals: ok ? goals(d?.suggested_goals) : null,
  };
}
