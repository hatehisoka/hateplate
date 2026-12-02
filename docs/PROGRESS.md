# Прогрес

> Claude Code оновлює цей файл наприкінці кожної задачі: що зроблено, що далі, що блокує.
> Тримати коротким (до ~60 рядків). Історія — у git і CHANGELOG.

**Поточний етап:** M0 — Підготовка
**Останнє оновлення:** 2026-12-02 (M0-1…3: git, backend/, GitHub)

## Зараз у роботі
- M0-4 Порожній застосунок через XcodeGen

## Зроблено (M0)
- [x] M0-1 Інструменти: Xcode 27.2 (iOS SDK 27.2), xcodegen 2.49, gh (hatehisoka), jq, Node 26, Swift 6.4. Apple ID у Xcode є. ⚠️ `xcode-select` вказує на Command Line Tools — скрипти обходять через `DEVELOPER_DIR`, але треба перемкнути (див. нижче)
- [x] M0-2 `git init`; проєкт скопійовано з `~/Downloads/hateplate` у `backend/` разом із `.vercel/` (не в git). Оригінал у Downloads залишено як резервну копію. `npx vercel --prod` не запускали (за домовленістю)
- [x] M0-3 origin = github.com/hatehisoka/hateplate (публічний), перший коміт у `main`, push

## Наступне (M0, по порядку)
- [ ] M0-4 Порожній застосунок через XcodeGen (`ios/project.yml`, bundle id `com.hatehisoka.hateplate`, iOS 26.0, Personal Team) → запуск на iPhone по кабелю
- [ ] M0-5 Довести `scripts/build.sh` і `scripts/install-device.sh` до робочого стану, встановлення по Wi-Fi
- [ ] M0-6 launchd-завдання на перевстановлення кожні 6 днів (`scripts/launchd/`), перевірити ручним запуском
- [ ] M0-7 Спайк: App Groups, локальні сповіщення, Foundation Models на Personal Team → результат у `docs/adr/0005-free-personal-team-signing.md`
- [ ] M0-8 GitHub Actions: тести пакетів (поки порожні) і `node --test` бекенду на PR

## Потрібно від Артура
1. Перемкнути Xcode (пароль Mac): у Терміналі `sudo xcode-select -s /Applications/Xcode.app`
2. Перевірити бекенд: `cd ~/Developer/hateplate/backend && npx vercel --prod` → сайт працює як раніше. Після цього можна видалити `~/Downloads/hateplate`
3. `backend/.env.example` не потрапив у git (правила доступу не дають його прочитати й перевірити). Якщо там лише шаблон без ключів — `git add -f backend/.env.example`

## Блокери
- Фізичні дії (кабель, «Довіряти цьому комп'ютеру», пароль Mac для Homebrew) — просити явно й коротко.

## Нотатки
- Пристрій: iPhone 15 Pro Max, iOS 27. Mac: MacBook Air M1 8/256 — не запускати симулятори без потреби.
- Бекенд живий: https://hateplate.vercel.app (регіон iad1, `GEMINI_MODEL=gemini-3.6-flash,gemini-3.5-flash-lite`, `APP_PASSCODE` задано).
