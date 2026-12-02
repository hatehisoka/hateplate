# ADR-0008: Проєкт Xcode генерується з project.yml (XcodeGen)

- **Статус:** Прийнято · **Дата:** 2026-10-26

## Контекст
Код пише переважно Claude Code. `project.pbxproj` — машинний формат, у якому ШІ легко помиляється і який дає конфлікти в git.

## Рішення
`ios/project.yml` → `xcodegen generate`; `.xcodeproj` не комітиться. Більшість коду в локальних Swift-пакетах (`Package.swift` — текст). Хук Claude Code забороняє ручне редагування `.xcodeproj` і перегенеровує проєкт після зміни `project.yml`.

## Наслідки
Після зміни `project.yml` — `xcodegen generate` (автоматично через хук і скрипт збірки).
