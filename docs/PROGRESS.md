# Прогрес

> Claude Code оновлює цей файл наприкінці кожної задачі: що зроблено, що далі, що блокує.
> Тримати коротким (до ~60 рядків). Історія — у git і CHANGELOG.

**Поточний етап:** M0 (чекає на iPhone) + M1 — Каркас і дизайн-система
**Останнє оновлення:** 2026-12-02 (M0 без iPhone; M1: пакети HPCore і HPDesign)

## Зараз у роботі
- PR #1 M0 `chore/m0-ios-setup` — чекає на перегляд
- PR #2 M1 `feat/m1-hpcore-hpdesign` — поверх PR #1 (спершу злити #1)

## Зроблено (M0)
- [x] M0-1 Інструменти: Xcode 27.2 (iOS SDK 27.2), xcodegen 2.49, gh (hatehisoka), jq, Node 26, Swift 6.4. Apple ID у Xcode є. ⚠️ `xcode-select` вказує на Command Line Tools — скрипти обходять через `DEVELOPER_DIR`, але треба перемкнути (див. нижче)
- [x] M0-2 `git init`; проєкт скопійовано з `~/Downloads/hateplate` у `backend/` разом із `.vercel/` (не в git). Оригінал у Downloads залишено як резервну копію. `npx vercel --prod` не запускали (за домовленістю)
- [x] M0-3 origin = github.com/hatehisoka/hateplate (публічний), перший коміт у `main`, push
- [~] M0-4 `ios/project.yml` (XcodeGen, `com.hatehisoka.hateplate`, iOS 26.0, Swift 6) + заглушка-екран uk/en; `scripts/build.sh` збирає без підпису (0 попереджень). Team ID — у `ios/Config/Local.xcconfig` (не в git) через `scripts/setup-signing.sh`. **Залишилось:** перший запуск на iPhone по кабелю (див. «Потрібно від Артура»)
- [~] M0-5 `install-device.sh`: обхід `xcode-select`, зупинка з поясненням без команди підпису. **Залишилось:** перевірити по Wi-Fi на iPhone
- [~] M0-6 `scripts/launchd/setup.sh` (+ `--run` для ручної перевірки, `--remove`), лог у `~/Library/Logs/hateplate-reinstall.log`. **Залишилось:** увімкнути після M0-5
- [~] M0-7 Спайк: дослідження записано в ADR-0005; App Groups не беремо (віджети — платний акаунт). Debug-екран «Перевірка можливостей» (іконка стетоскопа). **Залишилось:** глянути його на iPhone
- [~] M0-8 GitHub Actions `.github/workflows/ci.yml`: `swift test` для кожного пакета (macos-26, безкоштовно) і `node --test` бекенду на кожен PR. **Жодного запуску не відбулося** — див. «Потрібно від Артура»

## Зроблено (M1, частина без iPhone)
- [x] `HPCore`: профіль, межі, норма й БЖВ — 1:1 з PWA 1.2 (5 профілів звірено в Node), `Nutrients`/`FoodItem`, `GoalSafety` (мінімуми 1500/1200, дефіцит ≤ 20 %, надлишок ≤ 15 %, білок 1,4–2,2 г/кг). 26 тестів
- [x] `HPDesign`: токени кольору, New York, вібровідгук, кільце, картка БЖВ, тост, лінійка, тарілка + пасхалка; свій String Catalog uk/en; превʼю dark/light/AX5. 27 тестів
- [x] Пакети підключені до застосунку; заглушка показує тарілку-логотип. Рев'ю swift + design пройдено, зауваження виправлено

## Наступне (M1)
- `HPPersistence` (SwiftData v1), String Catalog застосунку, `TabView` iOS 26 + кнопка камери з Liquid Glass (UI-02), онбординг ONB-01…03
- Вимога «превʼю всіх компонентів» перевіряється очима в Xcode (симулятори не запускаємо)

## Потрібно від Артура
1. Перемкнути Xcode (пароль Mac): у Терміналі `sudo xcode-select -s /Applications/Xcode.app`
2. Перевірити бекенд: `cd ~/Developer/hateplate/backend && npx vercel --prod` → сайт працює як раніше. Після цього можна видалити `~/Downloads/hateplate`
3. Перший запуск на iPhone (M0-4): підключити iPhone кабелем → «Довіряти» на iPhone → у Терміналі `cd ~/Developer/hateplate/ios && xcodegen generate && open HatePlate.xcodeproj` → у Xcode: HatePlate → Signing & Capabilities → Team: ваш «(Personal Team)» → вгорі вибрати свій iPhone → ▶︎ Run. Якщо iPhone просить — Settings → Privacy & Security → Developer Mode → увімкнути (перезавантаження); Settings → General → VPN & Device Management → довіряти розробнику. Потім `scripts/setup-signing.sh`
4. Wi-Fi (M0-5/6), після п. 3: у Xcode → Window → Devices and Simulators → ваш iPhone → «Connect via network»; від'єднати кабель; `scripts/install-device.sh` → застосунок відкрився. Потім `scripts/launchd/setup.sh --run` (автоперевстановлення кожні 6 днів)
5. Глянути на iPhone «Перевірка можливостей» (стетоскоп угорі праворуч): що в «Доступність»; натиснути «Надіслати тестове сповіщення», заблокувати телефон — чи прийшло. Написати мені результат
6. **CI не запускається:** відкрити github.com/hatehisoka/hateplate/actions — якщо є кнопка «I understand my workflows… enable them» чи банер про вимкнені Actions, увімкнути. Також github.com/settings/billing — чи немає блокування Actions
7. Питання смаку (M1, поки зроблено як у PWA): (а) мінімальний вік у профілі 14+ як у PWA (аналіз тіла — лише 18+) чи 18+ скрізь? (б) лінійка ваги: крок 0,1 кг з вібрацією на кожному поділі (як зараз і як у «Здоров'ї») чи вібрація лише на цілих кг?
8. `backend/.env.example` не потрапив у git (правила доступу не дають його прочитати й перевірити). Якщо там лише шаблон без ключів — `git add -f backend/.env.example`

## Блокери
- Фізичні дії (кабель, «Довіряти цьому комп'ютеру», пароль Mac для Homebrew) — просити явно й коротко.

## Нотатки
- Тести пакетів: поки `xcode-select` дивиться на Command Line Tools, запускати з `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test --package-path …` (CLT не вміє компілювати `.xcstrings`). Після п. 1 — просто `swift test`
- Пристрій: iPhone 15 Pro Max, iOS 27. Mac: MacBook Air M1 8/256 — не запускати симулятори без потреби.
- Бекенд живий: https://hateplate.vercel.app (регіон iad1, `GEMINI_MODEL=gemini-3.6-flash,gemini-3.5-flash-lite`, `APP_PASSCODE` задано).
