# Старт (для Артура)

Робиш це один раз. Далі все — через Claude Code.

## 1. Інструменти (Термінал)

Коли Xcode встановиться, відкрий його один раз, погодься встановити компоненти й увійди Apple ID: **Xcode → Settings → Accounts → +**.

Потім у Терміналі по черзі:

```bash
# Homebrew (якщо ще немає; попросить пароль від Mac)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# інструменти проєкту
brew install xcodegen gh

# вхід у GitHub (обери GitHub.com → HTTPS → Login with a web browser)
gh auth login

# Claude Code
curl -fsSL https://claude.ai/install.sh | bash
```

Після встановлення Claude Code відкрий **нове** вікно Терміналу.

## 2. Папка проєкту

```bash
mkdir -p ~/Developer
cd ~/Developer
unzip ~/Downloads/hateplate-starter.zip
cd hateplate
claude
```

Під час першого запуску Claude Code попросить увійти і спитає, чи довіряєш ти цій папці. Відповідай **так**: це вмикає правила, агентів і хуки проєкту.

## 3. Перше повідомлення в Claude Code

```
Почни M0 з docs/PROGRESS.md. Мій поточний веб-проєкт hatePlate (з прихованою папкою .vercel) лежить у ~/Downloads/hateplate.
```

Далі Claude Code сам скаже, коли знадобляться твої руки: підключити кабель, натиснути «Довіряти» на iPhone тощо.

## Щоденна робота

- `/next` — що робимо далі.
- `/install` — поставити свіжу версію на iPhone.
- Після завершеної задачі — `/clear`, щоб почати наступну з чистого контексту.
