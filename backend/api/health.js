import { checkPasscode, modelChain, diagnose } from './_gemini.js';

// Перевірка: чи доданий ключ і які моделі Gemini відповідають.
// Відкрийте в браузері: https://ваша-адреса.vercel.app/api/health
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const key = (process.env.GEMINI_API_KEY || '').trim();
  const base = {
    key_configured: Boolean(key),
    key_format: key ? (key.startsWith('AQ.') ? 'AQ (новий формат)' : 'AIza (старий формат)') : null,
    passcode_required: Boolean((process.env.APP_PASSCODE || '').trim()),
    models: modelChain(),
  };
  if (!key) {
    res.status(200).json({ ok: false, ...base, error: 'GEMINI_API_KEY не задано.' });
    return;
  }
  if (!checkPasscode(req) && req.query?.code !== process.env.APP_PASSCODE) {
    res.status(200).json({ ok: null, ...base, note: 'Додайте ?code=ВАШ_КОД, щоб перевірити з\'єднання з Gemini.' });
    return;
  }
  try {
    const d = await diagnose();
    const working = d.models.filter((m) => m.ok).map((m) => m.model);
    res.status(200).json({ ok: working.length > 0, working_models: working, ...base, ...d });
  } catch (err) {
    res.status(200).json({ ok: false, ...base, error: err.message });
  }
}
