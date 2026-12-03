# Прогрес

> Claude Code оновлює цей файл наприкінці кожної задачі: що зроблено, що далі, що блокує.
> Тримати коротким (до ~60 рядків). Історія — у git і CHANGELOG.

**Поточний етап:** M0 — Підготовка (завершено)
**Останнє оновлення:** 2026-12-03 (M0 перевірено на iPhone)

## Зараз у роботі
- PR M0: `chore/m0-ios-setup` (чекає на перегляд)

## Зроблено (M0)
- [x] M0-1 Інструменти: Xcode 27.2 (iOS SDK 27.2), xcodegen 2.49, gh (hatehisoka), jq, Node 26, Swift 6.4. Apple ID у Xcode є. ⚠️ `xcode-select` вказує на Command Line Tools — скрипти обходять через `DEVELOPER_DIR`, але треба перемкнути (див. нижче)
- [x] M0-2 `git init`; проєкт скопійовано з `~/Downloads/hateplate` у `backend/` разом із `.vercel/` (не в git). Оригінал у Downloads залишено як резервну копію. `npx vercel --prod` не запускали (за домовленістю)
- [x] M0-3 origin = github.com/hatehisoka/hateplate (публічний), перший коміт у `main`, push
- [x] M0-4 `ios/project.yml` (XcodeGen, `com.hatehisoka.hateplate`, iOS 26.0, Swift 6) + заглушка-екран uk/en. Перший запуск на iPhone з Xcode (Personal Team); Team ID — у `ios/Config/Local.xcconfig` (не в git) через `scripts/setup-signing.sh`
- [x] M0-5 `install-device.sh`: збирає й встановлює по Wi-Fi
- [x] M0-6 launchd кожні 6 днів увімкнено (`scripts/launchd/setup.sh`), перший запуск успішний; лог у `~/Library/Logs/hateplate-reinstall.log`
- [x] M0-7 Спайк (ADR-0005): App Groups не беремо; Foundation Models без entitlement, на iPhone зараз `modelNotReady`; Wi-Fi-встановлення працює. Сповіщення — чекаємо результат
- [x] M0-8 GitHub Actions `.github/workflows/ci.yml`: `swift test` для кожного пакета (macos-26, безкоштовно) і `node --test` бекенду на кожен PR

## Наступне
- M1: пакети `HPCore` і `HPDesign` з тестами й превʼю (гілка поверх M0)

## Потрібно від Артура
1. Debug-екран (стетоскоп): чи прийшло тестове сповіщення на заблокований iPhone
2. `backend/.env.example` не потрапив у git (правила доступу не дають його прочитати й перевірити). Якщо там лише шаблон без ключів — `git add -f backend/.env.example`

## Блокери
- Фізичні дії (кабель, «Довіряти цьому комп'ютеру», пароль Mac для Homebrew) — просити явно й коротко.

## Нотатки
- Пристрій: iPhone 15 Pro Max, iOS 27. Mac: MacBook Air M1 8/256 — не запускати симулятори без потреби.
- Бекенд живий: https://hateplate.vercel.app (регіон iad1, `GEMINI_MODEL=gemini-3.6-flash,gemini-3.5-flash-lite`, `APP_PASSCODE` задано).
