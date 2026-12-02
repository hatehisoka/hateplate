// Спільний клієнт Gemini для серверних функцій.
// Ключ береться лише зі змінної середовища GEMINI_API_KEY і ніколи не потрапляє в браузер.

const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta/models';

// Якщо задано GEMINI_MODEL — використовується лише вона.
// Інакше пробуємо по черзі: якщо модель недоступна або вичерпано ліміт — беремо наступну.
const DEFAULT_MODELS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.7-flash',
  'gemini-3.8-flash',
];

export function modelChain() {
  const custom = (process.env.GEMINI_MODEL || '').trim();
  // Пропускаємо лише рядки, схожі на назви моделей, щоб випадково вставлений ключ нікуди не потрапив
  const valid = custom.split(',').map((s) => s.trim()).filter((s) => /^[a-z0-9][a-z0-9.\-]{2,60}$/.test(s));
  return valid.length ? valid : DEFAULT_MODELS;
}

export class GeminiError extends Error {
  constructor(message, status = 500, code = 'gemini_error') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function callOnce(model, key, body, useQueryKey, timeoutMs = 25000) {
  const url = `${API_ROOT}/${encodeURIComponent(model)}:generateContent` + (useQueryKey ? `?key=${encodeURIComponent(key)}` : '');
  const headers = { 'Content-Type': 'application/json' };
  if (!useQueryKey) headers['x-goog-api-key'] = key;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, json, text, ms: Date.now() - started };
  } catch (err) {
    // 0 — запит не завершився: тайм-аут або мережа
    return { status: 0, json: null, text: err?.name === 'AbortError' ? `тайм-аут ${Math.round(timeoutMs / 1000)} с` : String(err?.cause?.code || err?.message || err), ms: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Надсилає запит до Gemini і повертає розібраний JSON із відповіді моделі.
 * parts — масив частин запиту (текст і/або зображення).
 */
export async function generateJSON({ system, parts, temperature = 0.2 }) {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) {
    throw new GeminiError('На сервері не задано GEMINI_API_KEY. Додайте ключ у налаштуваннях Vercel → Environment Variables і зробіть повторне розгортання.', 500, 'no_key');
  }

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json', temperature },
  };

  let lastError = null;
  const deadline = Date.now() + 52000; // функція на Vercel живе до 60 с
  for (const model of modelChain()) {
    const left = deadline - Date.now();
    if (left < 4000) break;
    let r = await callOnce(model, key, body, false, Math.min(25000, left));
    if (r.status === 0) {
      lastError = new GeminiError(`Gemini не відповів (${model}: ${r.text}). Спробуйте ще раз.`, 504, 'timeout');
      continue;
    }
    // Деякі ключі нового формату (AQ.…) приймаються лише як параметр ?key=
    if (r.status === 401 || r.status === 403) {
      const retry = await callOnce(model, key, body, true, Math.min(20000, deadline - Date.now()));
      if (retry.status < 400 || retry.status === 404 || retry.status === 429) r = retry;
    }

    if (r.status >= 200 && r.status < 300) {
      const cand = r.json?.candidates?.[0];
      const textOut = (cand?.content?.parts || []).map((p) => p.text || '').join('').trim();
      if (!textOut) {
        if (r.json?.promptFeedback?.blockReason || cand?.finishReason === 'SAFETY') {
          throw new GeminiError('Модель відмовилась аналізувати це зображення. Спробуйте інше фото.', 422, 'blocked');
        }
        lastError = new GeminiError('Модель повернула порожню відповідь.', 502, 'empty');
        continue;
      }
      const parsed = parseLooseJSON(textOut);
      if (!parsed) {
        lastError = new GeminiError('Не вдалося розібрати відповідь моделі.', 502, 'bad_json');
        continue;
      }
      return { data: parsed, model };
    }

    const msg = r.json?.error?.message || r.text?.slice(0, 300) || `HTTP ${r.status}`;
    if (r.status === 401 || r.status === 403) {
      throw new GeminiError(`Google не прийняв API-ключ (${r.status}). Перевірте, що ключ скопійовано повністю, без пробілів. Деталі: ${msg}`, 401, 'bad_key');
    }
    if (r.status === 400 && /api key/i.test(msg)) {
      throw new GeminiError(`Google вважає ключ недійсним. Створіть новий ключ в AI Studio. Деталі: ${msg}`, 401, 'bad_key');
    }
    // 404 — модель недоступна для цього ключа, 429 — вичерпано ліміт, 5xx — тимчасова помилка: пробуємо наступну модель
    if ([404, 429, 500, 502, 503, 504].includes(r.status)) {
      lastError = new GeminiError(
        r.status === 429
          ? 'Вичерпано безкоштовний ліміт запитів. Зачекайте хвилину (або до завтра, якщо це денний ліміт).'
          : `Модель ${model} зараз недоступна: ${msg}`,
        r.status === 429 ? 429 : 502,
        r.status === 429 ? 'rate_limit' : 'unavailable',
      );
      continue;
    }
    throw new GeminiError(`Помилка Gemini (${r.status}): ${msg}`, 502, 'gemini_error');
  }
  throw lastError || new GeminiError('Жодна модель не відповіла.', 502, 'unavailable');
}

function parseLooseJSON(text) {
  try { return JSON.parse(text); } catch { /* fallthrough */ }
  const cleaned = text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(cleaned); } catch { /* fallthrough */ }
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { /* fallthrough */ }
  }
  return null;
}

/**
 * Діагностика для /api/health: перевіряє ключ і кожну модель окремо.
 */
export async function diagnose() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  const out = { region: process.env.VERCEL_REGION || 'local', list_models: null, models: [] };
  const started = Date.now();
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`${API_ROOT}?pageSize=200`, { headers: { 'x-goog-api-key': key }, signal: controller.signal });
    clearTimeout(t);
    const j = await res.json().catch(() => null);
    out.list_models = res.ok
      ? { status: res.status, ms: Date.now() - started, flash_models: (j?.models || []).map((m) => m.name.replace('models/', '')).filter((n) => /flash/.test(n) && !/tts|image|audio|live/.test(n)).slice(0, 15) }
      : { status: res.status, ms: Date.now() - started, error: j?.error?.message || 'помилка' };
  } catch (err) {
    out.list_models = { status: 0, ms: Date.now() - started, error: err?.name === 'AbortError' ? 'тайм-аут 10 с' : String(err?.cause?.code || err?.message) };
  }
  const body = { contents: [{ role: 'user', parts: [{ text: 'Скажи "ок".' }] }], generationConfig: { maxOutputTokens: 20 } };
  const results = await Promise.all(modelChain().map(async (model) => {
    let r = await callOnce(model, key, body, false, 15000);
    let via = 'header';
    if (r.status === 401 || r.status === 403) { r = await callOnce(model, key, body, true, 15000); via = 'query'; }
    return { model, status: r.status, ms: r.ms, via, ok: r.status === 200, error: r.status === 200 ? undefined : (r.json?.error?.message || r.text || '').slice(0, 200) };
  }));
  out.models = results;
  return out;
}

/** Перевірка коду доступу, якщо власник задав APP_PASSCODE. */
export function checkPasscode(req) {
  const expected = (process.env.APP_PASSCODE || '').trim();
  if (!expected) return true;
  const got = String(req.headers['x-app-code'] || '').trim();
  return got === expected;
}

export async function readJSONBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}
