# Прогрес

> Claude Code оновлює цей файл наприкінці кожної задачі: що зроблено, що далі, що блокує.
> Тримати коротким (до ~60 рядків). Історія — у git і CHANGELOG.

**Поточний етап:** M1 — Каркас і дизайн-система (M0 завершено)
**Останнє оновлення:** 2026-12-03 (M0 перевірено на iPhone; рішення: вік 18+, вібрація ваги на цілих кг)

## Зараз у роботі
- PR #1 M0 `chore/m0-ios-setup` → `main`
- PR #2 M1 `feat/m1-hpcore-hpdesign` — поверх PR #1 (спершу злити #1)

## Зроблено (M0)
- [x] M0-1 Інструменти: Xcode 27.2 (iOS SDK 27.2), xcodegen 2.49, gh (hatehisoka), jq, Node 26, Swift 6.4. `xcode-select` → Xcode
- [x] M0-2 `git init`; проєкт скопійовано з `~/Downloads/hateplate` у `backend/` разом із `.vercel/` (не в git). Бекенд перевірено `npx vercel --prod`
- [x] M0-3 origin = github.com/hatehisoka/hateplate (публічний), перший коміт у `main`, push
- [x] M0-4 `ios/project.yml` (XcodeGen, `com.hatehisoka.hateplate`, iOS 26.0, Swift 6) + заглушка-екран uk/en. Перший запуск на iPhone з Xcode (Personal Team); Team ID — у `ios/Config/Local.xcconfig` (не в git) через `scripts/setup-signing.sh`
- [x] M0-5 `install-device.sh`: збирає й встановлює по Wi-Fi
- [x] M0-6 launchd кожні 6 днів увімкнено (`scripts/launchd/setup.sh`), перший запуск успішний; лог у `~/Library/Logs/hateplate-reinstall.log`
- [x] M0-7 Спайк (ADR-0005): App Groups не беремо; Foundation Models без entitlement, на iPhone зараз `modelNotReady`; Wi-Fi-встановлення працює. Сповіщення — чекаємо результат
- [x] M0-8 GitHub Actions `.github/workflows/ci.yml`: `swift test` для кожного пакета (macos-26, Xcode 26.6) і `node --test` бекенду на кожен PR

## Зроблено (M1, частина без iPhone)
- [x] `HPCore`: профіль, межі, норма й БЖВ — 1:1 з PWA 1.2 (5 профілів звірено в Node), `Nutrients`/`FoodItem`, `GoalSafety` (мінімуми 1500/1200, дефіцит ≤ 20 %, надлишок ≤ 15 %, білок 1,4–2,2 г/кг). Вік 18–100 (рішення 2026-12-03; молодший вік з імпорту PWA підтягується до 18)
- [x] `HPDesign`: токени кольору, New York, вібровідгук, кільце, картка БЖВ, тост, лінійка (вага: крок 0,1 кг, вібрація лише на цілих кг), тарілка + пасхалка; свій String Catalog uk/en; превʼю dark/light/AX5
- [x] Пакети підключені до застосунку; заглушка показує тарілку-логотип. Рев'ю swift + design пройдено, зауваження виправлено

## Наступне (M1)
- `HPPersistence` (SwiftData v1), String Catalog застосунку, `TabView` iOS 26 + кнопка камери з Liquid Glass (UI-02), онбординг ONB-01…03

## Потрібно від Артура
1. Debug-екран (стетоскоп): чи прийшло тестове сповіщення на заблокований iPhone
2. `backend/.env.example` не потрапив у git (правила доступу не дають його прочитати й перевірити). Якщо там лише шаблон без ключів — `git add -f backend/.env.example`

## Блокери
- Фізичні дії (кабель, «Довіряти цьому комп'ютеру», пароль Mac) — просити явно й коротко.

## Нотатки
- CI (Xcode 26.6) лише копіює `.xcstrings` у пакет, не компілює; тест скомпільованого каталогу там пропускається, локально (Xcode 27) виконується
- «Conversion error! {{0, 932}, {430, 0}}» у консолі Xcode — системний лог UIKit (прямокутник нульової висоти біля нижнього краю екрана 430×932, як у прихованої клавіатури), не з нашого коду
- Пристрій: iPhone 15 Pro Max, iOS 27. Mac: MacBook Air M1 8/256 — не запускати симулятори без потреби.
- Бекенд живий: https://hateplate.vercel.app (регіон iad1, `GEMINI_MODEL=gemini-3.6-flash,gemini-3.5-flash-lite`, `APP_PASSCODE` задано).
