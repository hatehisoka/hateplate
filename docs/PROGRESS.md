# Прогрес

> Claude Code оновлює цей файл наприкінці кожної задачі: що зроблено, що далі, що блокує.
> Тримати коротким (до ~60 рядків). Історія — у git і CHANGELOG.

**Поточний етап:** M0 — Підготовка
**Останнє оновлення:** 2026-12-02 (M0-4: каркас застосунку)

## Зараз у роботі
- M0-5…8 на гілці `chore/m0-ios-setup`

## Зроблено (M0)
- [x] M0-1 Інструменти: Xcode 27.2 (iOS SDK 27.2), xcodegen 2.49, gh (hatehisoka), jq, Node 26, Swift 6.4. Apple ID у Xcode є. ⚠️ `xcode-select` вказує на Command Line Tools — скрипти обходять через `DEVELOPER_DIR`, але треба перемкнути (див. нижче)
- [x] M0-2 `git init`; проєкт скопійовано з `~/Downloads/hateplate` у `backend/` разом із `.vercel/` (не в git). Оригінал у Downloads залишено як резервну копію. `npx vercel --prod` не запускали (за домовленістю)
- [x] M0-3 origin = github.com/hatehisoka/hateplate (публічний), перший коміт у `main`, push
- [~] M0-4 `ios/project.yml` (XcodeGen, `com.hatehisoka.hateplate`, iOS 26.0, Swift 6) + заглушка-екран uk/en; `scripts/build.sh` збирає без підпису (0 попереджень). Team ID — у `ios/Config/Local.xcconfig` (не в git) через `scripts/setup-signing.sh`. **Залишилось:** перший запуск на iPhone по кабелю (див. «Потрібно від Артура»)
- [~] M0-5 `install-device.sh`: обхід `xcode-select`, зупинка з поясненням без команди підпису. **Залишилось:** перевірити по Wi-Fi на iPhone
- [~] M0-6 `scripts/launchd/setup.sh` (+ `--run` для ручної перевірки, `--remove`), лог у `~/Library/Logs/hateplate-reinstall.log`. **Залишилось:** увімкнути після M0-5

## Наступне (M0, по порядку)
- [ ] M0-7 Спайк: App Groups, локальні сповіщення, Foundation Models на Personal Team → результат у `docs/adr/0005-free-personal-team-signing.md`
- [ ] M0-8 GitHub Actions: тести пакетів (поки порожні) і `node --test` бекенду на PR

## Потрібно від Артура
1. Перемкнути Xcode (пароль Mac): у Терміналі `sudo xcode-select -s /Applications/Xcode.app`
2. Перевірити бекенд: `cd ~/Developer/hateplate/backend && npx vercel --prod` → сайт працює як раніше. Після цього можна видалити `~/Downloads/hateplate`
3. Перший запуск на iPhone (M0-4): підключити iPhone кабелем → «Довіряти» на iPhone → у Терміналі `cd ~/Developer/hateplate/ios && xcodegen generate && open HatePlate.xcodeproj` → у Xcode: HatePlate → Signing & Capabilities → Team: ваш «(Personal Team)» → вгорі вибрати свій iPhone → ▶︎ Run. Якщо iPhone просить — Settings → Privacy & Security → Developer Mode → увімкнути (перезавантаження); Settings → General → VPN & Device Management → довіряти розробнику. Потім `scripts/setup-signing.sh`
4. Wi-Fi (M0-5/6), після п. 3: у Xcode → Window → Devices and Simulators → ваш iPhone → «Connect via network»; від'єднати кабель; `scripts/install-device.sh` → застосунок відкрився. Потім `scripts/launchd/setup.sh --run` (автоперевстановлення кожні 6 днів)
5. `backend/.env.example` не потрапив у git (правила доступу не дають його прочитати й перевірити). Якщо там лише шаблон без ключів — `git add -f backend/.env.example`

## Блокери
- Фізичні дії (кабель, «Довіряти цьому комп'ютеру», пароль Mac для Homebrew) — просити явно й коротко.

## Нотатки
- Пристрій: iPhone 15 Pro Max, iOS 27. Mac: MacBook Air M1 8/256 — не запускати симулятори без потреби.
- Бекенд живий: https://hateplate.vercel.app (регіон iad1, `GEMINI_MODEL=gemini-3.6-flash,gemini-3.5-flash-lite`, `APP_PASSCODE` задано).
