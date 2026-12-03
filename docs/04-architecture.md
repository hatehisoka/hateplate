# 04. Архітектура

## Загальна схема

```
┌──────────────────────── iPhone (iOS 26+) ─────────────────────────┐
│  SwiftUI-екрани (Features)                                        │
│  ViewModels (@Observable, @MainActor)                             │
│     │                         │                                   │
│  HPCore (розрахунки,          HPAI (FoodAnalyzer / BodyAnalyzer)  │
│  валідація, домен)              ├─ RemoteAnalyzer ──── HTTPS ─────┼──► Vercel /api/v2/*
│  HPPersistence (SwiftData)      ├─ OnDeviceAnalyzer (P2, iOS 27)  │       │ ключ Gemini тут
│  Keychain (код доступу)         └─ MockAnalyzer (тести, превʼю)   │       ▼
└───────────────────────────────────────────────────────────────────┘    Gemini API
```

**Правила:**
1. Ключ ШІ лише на сервері ([ADR-0003](adr/0003-backend-proxy-and-ai-providers.md)).
2. Дані користувача на пристрої ([ADR-0002](adr/0002-swiftdata-local-first.md)).
3. Відповідь ШІ — недовірені дані: валідація на сервері **і** в застосунку.
4. Логіка без UI живе в `HPCore` і не імпортує SwiftUI.

## Репозиторій (монорепо)

```
hateplate/
├─ CLAUDE.md, .claude/       налаштування Claude Code
├─ docs/                     ці документи + PROGRESS.md
├─ ios/
│  ├─ project.yml            XcodeGen (ADR-0008); .xcodeproj генерується, не комітиться
│  ├─ App/                   точка входу, навігація, залежності
│  ├─ Features/              Today/ Logging/ Body/ Stats/ Profile/ Onboarding/
│  ├─ Packages/
│  │  ├─ HPCore/             домен, норми, валідація, статистика (лише Foundation)
│  │  ├─ HPAI/               протоколи аналізаторів, клієнт API, DTO
│  │  ├─ HPPersistence/      SwiftData-моделі, міграції, імпорт/експорт
│  │  └─ HPDesign/           токени, шрифти, компоненти, тарілка, вібровідгук
│  ├─ Resources/             Localizable.xcstrings, Assets
│  └─ UITests/               3–5 критичних сценаріїв
├─ backend/                  Vercel-проєкт (той самий, що вже розгорнутий)
│  ├─ api/                   v1 (для PWA) + v2 (для iOS)
│  ├─ schema/                JSON Schema контрактів + приклади
│  ├─ public/                заморожена PWA 1.2 (публічне демо)
│  └─ vercel.json, package.json, .vercel/ (не комітиться)
├─ eval/                     набір даних і скрипти точності (07-accuracy-eval.md)
└─ scripts/                  build, install на iPhone, launchd
```

## Модулі

| Пакет | Відповідальність | Залежить від |
|---|---|---|
| `HPCore` | `Meal`, `MealDraft`, `FoodItem`, `Per100`, `Confidence`, `ItemOrigin`, `Product`, `Profile`, `DailyTargets`, `GoalSafety`; BMR/TDEE/норма й БЖВ (Міффлін — Сан-Жеор, як у PWA); валідація; **злиття результатів повторного аналізу з ручними правками**; розбір штрихкодів і GS1 Digital Link; статистика | Foundation |
| `HPAI` | `FoodAnalyzer`, `LabelReader`, `BodyAnalyzer`; `RemoteAnalyzer` (URLSession, async/await, тайм-аути, повтори); `ProductLookup` (локальні «Мої продукти» → Open Food Facts); DTO v2; `Mock*`; пізніше `OnDeviceAnalyzer` | HPCore |
| `HPPersistence` | `@Model`, `VersionedSchema`, `SchemaMigrationPlan`, імпорт PWA, експорт | HPCore |
| `HPDesign` | кольори, типографіка, кільце, лінійка, картки, тост, тарілка, вібровідгук | — |
| `Features/*` | екрани й ViewModel; залежності лише через протоколи. `Logging/` містить екран камери (один `AVCaptureSession`: фото + розпізнавання кодів) і чернетку прийому | усі |

## Дані (SwiftData)

```
ProfileRecord   sex, age, heightCm, weightKg, activity, goal,
                customGoals, customKcal?, customProteinG?, languageOverride?
MealRecord      id, day, time, type, title, isDraft, photos (до 4 мініатюр JPEG ~20 КБ), aiCorrection?, items → [FoodItemRecord]
FoodItemRecord  name, grams, kcal100, protein100, fat100, carbs100, confidence, note,
                origin (ai|question|user|barcode|label|manual), barcode?, userEdited
ProductRecord   barcode (unique у застосунку), name, brand?, kcal100, protein100, fat100, carbs100,
                packageGrams?, servingGrams?, source (openFoodFacts|label|manual), thumbnail?, updatedAt
FavoriteRecord  title, items (копія), thumbnail
WeightEntry     date, kg
BodyCheckRecord date, summary, bodyFatMin?, bodyFatMax?, sections (JSON), suggestedGoals (JSON), applied, photo? (лише за згодою)
```

- Зберігаємо **на 100 г + грами**; підсумки рахуються, не зберігаються.
- Кожна зміна схеми → нова `VersionedSchema` + план міграції з тестом.
- Моделі одразу сумісні з CloudKit (зв'язки опціональні, без `unique`), щоб пізніше ввімкнути iCloud.
- Повні фото їжі не зберігаються, лише мініатюри.

## ШІ-конвеєр

**Їжа:** фото/текст → `RemoteAnalyzer` → `POST /api/v2/meal` → Gemini (JSON) → `normalizeMeal()` на сервері → `HPCore.validate()` у застосунку → редактор. Фото стискається до 1280 px JPEG ~0.8.

**Чернетка й повторний аналіз:** кожна зміна фото або виправлення ШІ надсилає **всі** фото чернетки + текст виправлення. Сервер повертає свіжий аналіз, а `HPCore` зливає його з чернеткою: продукти з `origin` `user`/`barcode`/`label`/`manual` і ті, що мають `userEdited = true`, лишаються незмінними; замінюються лише продукти `ai`/`question`. Злиття покрите тестами.

**Упаковані продукти:** код із камери → `HPCore` нормалізує (EAN-8/13, UPC, GTIN-14 з GS1 Digital Link `…/01/<GTIN>`) → `ProductLookup`: спершу `ProductRecord` локально, потім Open Food Facts напряму з застосунку (`GET /api/v2/product/{code}?fields=product_name,brands,nutriments,quantity,serving_quantity,image_front_small_url`, свій `User-Agent: hatePlate/<версія> (<github url>)`, без ключа) → валідація → збереження в «Мої продукти». Не знайдено → режим «Етикетка» → `POST /api/v2/label` ([ADR-0010](adr/0010-packaged-products-off-and-labels.md)).

**Тіло:** фото → `POST /api/v2/body` (+ профіль і цілі) → Gemini → `normalizeBody()` → звіт + `suggestedGoals` → підтвердження користувачем → оновлення цілей. **Жорстка перевірка в коді:** цілі нижче мінімумів відкидаються навіть якщо ШІ їх запропонував.

**На пристрої (P2):** Foundation Models на iPhone 15 Pro Max підтримує українську й зображення (iOS 27), контекст 4K токенів. Порядок: текст офлайн → передкласифікація фото → повний аналіз лише якщо eval не гірший. Доступність перевіряється в рантаймі з тихим переходом на сервер ([ADR-0004](adr/0004-on-device-foundation-models.md)).

## API v2 (контракт)

Помилки: `{ "error": "людський текст", "code": "machine_code" }`.
Заголовки: `x-app-code`, `x-app-version`, `Accept-Language: uk|en`.

| Метод | Шлях | Тіло | Відповідь |
|---|---|---|---|
| POST | `/api/v2/meal` | `{ images?: [base64 JPEG] (≤ 4), text?: string, correction?: string, keep?: [назви продуктів, які користувач уже додав] }` | `MealResult` |
| POST | `/api/v2/label` | `{ image: base64 JPEG }` | `{ name?, per100: {kcal, protein, fat, carbs}, packageGrams?, servingGrams?, confidence }` |
| POST | `/api/v2/body` | `{ images: [base64], profile, goals }` | `BodyResult` + `suggestedGoals` |
| GET | `/api/v2/health` | — | стан ключа, моделей, регіон |

- `backend/schema/*.json` — джерело правди; застосунок має тест, що декодує приклади звідти.
- `/api/*` v1 лишається для PWA.
- Open Food Facts викликається напряму з застосунку (не через бекенд): без ключа, вказуємо свій User-Agent, кешуємо результат у «Мої продукти», дані під ліцензією ODbL — атрибуція в «Про застосунок».
- Бекенд уже має: ланцюжок моделей (`GEMINI_MODEL`), регіон `iad1`, `APP_PASSCODE`, фільтр ключа в `/health`.

## Безпека й приватність

| Ризик | Захист |
|---|---|
| Витік ключа | Лише Vercel env; `.env`, `.vercel/` у `.gitignore`; хук Claude Code блокує їх читання/редагування |
| Чужі витрачають ліміт | `APP_PASSCODE` у Keychain; 2.1 — ліміт запитів на IP |
| Фото тіла | Не зберігаються ні на сервері, ні за замовчуванням на пристрої; явна згода |
| Шкідливі поради | Обмеження в промпті + жорстка перевірка в коді |
| Ін'єкції через фото | Лише схема; поля обрізаються; нічого не виконується |

## Тестування

| Рівень | Що | Інструмент |
|---|---|---|
| Модульні | норми, валідація, мапінг DTO, злиття повторного аналізу, розбір штрихкодів і GS1 Digital Link, мапінг Open Food Facts, статистика, імпорт PWA | Swift Testing у пакетах |
| Контрактні | приклади з `backend/schema/examples` | Swift Testing |
| Бекенд | normalize, помилки, ланцюжок моделей з фейковим fetch | `node --test` |
| UI | онбординг, додати їжу (mock), видалити й повернути | XCUITest + `MockAnalyzer` |
| Візуальні | превʼю в обох темах, Dynamic Type XS і AX5 | Xcode Previews |
| Якість ШІ | похибка калорій і ваги | `eval/` |

## Збірка, встановлення, CI

- XcodeGen з `ios/project.yml` ([ADR-0008](adr/0008-xcodegen.md)).
- `scripts/build.sh` — збірка з коротким звітом помилок (повний лог у `build/logs/`).
- `scripts/install-device.sh` — збірка + `xcrun devicectl device install app` по Wi-Fi; launchd кожні 6 днів ([ADR-0005](adr/0005-free-personal-team-signing.md)).
- CI: GitHub Actions на macOS (безкоштовно для публічних репо) — тести пакетів і бекенду на кожен PR.
- SemVer, теги, `CHANGELOG.md`.

## Обмеження безкоштовного акаунта

Немає Apple Health, iCloud, push із сервера; 7 днів між перевстановленнями; до 3 застосунків. **Перевірити на M0:** App Groups, локальні сповіщення, Foundation Models.
