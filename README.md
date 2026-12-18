# WE МОЛОДЬ

Молодіжна платформа можливостей: навчання, перша робота, гранти, хакатони, волонтерство й підтримка для молоді 14–30 років. Інтерфейс українською.

**Перший етап — база:** каталог перевірених можливостей, 12 напрямів з чесними статусами («Працює» / «Скоро»), збережене без реєстрації, контакти допомоги на кожній сторінці. Немає реєстрації, повідомлень, платежів і збору персональних даних.

## Запуск

Потрібен Node.js 20.9 або новіший.

```bash
npm install
npm run dev        # розробка: http://localhost:3000
```

Продакшн-версія:

```bash
npm run build
npm start          # http://localhost:3000
```

Перевірка коду: `npm run lint`.

Під час публікації задай адресу сайту для SEO (sitemap, Open Graph):

```bash
NEXT_PUBLIC_SITE_URL=https://твій-домен.ua npm run build
```

## Як додати нову можливість

Код міняти не треба. Кожна можливість — окремий файл у `content/opportunities/`.

1. Скопіюй схожий файл, наприклад `content/opportunities/cs50-cybersecurity.json`.
2. Назви його латиницею: `moya-mozhlyvist.json`. Поле `slug` має збігатися з назвою файлу.
3. Заповни поля (повний опис — у `src/lib/schema.ts`):

| Поле | Обов'язкове | Що писати |
|---|---|---|
| `slug` | так | `latynytsia-z-defisamy`, як назва файлу |
| `published` | так | `true` — показувати; `false` — чернетка |
| `title`, `summary` | так | Назва й одне речення для картки (до 220 знаків) |
| `about` | так | Абзаци «Що це» |
| `directions` | так | Напрями: `osvita`, `robota`, `granty`, `podii`, `startapy`, `mizhnarodne`, `volonterstvo` … |
| `kind` | так | `event`, `contest`, `hackathon`, `grant`, `scholarship`, `course`, `platform`, `job`, `program`, `volunteering` |
| `format` | так | `online`, `offline`, `hybrid` |
| `ageMin`, `ageMax` або `ageNote` | так | Вік; якщо в джерелі не вказано — `"ageNote": "Вік не вказано"` |
| `audience`, `conditions` | так | Списки «Для кого» й «Умови» |
| `deadline` | ні | `РРРР-ММ-ДД`, останній день подачі |
| `eventDate`, `endDate`, `eventDateText` | ні | Дата події; без дедлайну можливість завершується після неї |
| `manualStatus` | ні | `closed` (набір завершено) або `waiting` (набір не оголошено) |
| `sourceUrl`, `sourceName` | так | **Офіційне** джерело |
| `checkedAt` | так | Коли ти звірив умови з джерелом, `РРРР-ММ-ДД` |
| `flags` | ні | `job-safety` (порада не платити й не надсилати документи), `minors-work` (примітка для до 18), `obligation` + `obligationNote` (важливе зобов'язання) |

4. Запусти `npm run build`. Якщо в файлі помилка, збірка зупиниться й покаже, який файл і яке поле треба виправити.

**Правила довіри.** Тільки реальні можливості з офіційним джерелом. Перед публікацією відкрий посилання і звір умови. Не підтвердилося — `"published": false`. Прострочені можливості сайт сам позначає «Завершено» (за датою в браузері) і переносить у кінець списку, перезбирати сайт не треба.

## Як змінити напрям

Тексти й статуси 12 напрямів — у `content/directions.json`. Статус: `live` (працює), `catalog` (працює як каталог), `partial` (частково), `soon` (скоро).

## Структура

```
content/
  opportunities/*.json   можливості (один файл — одна можливість)
  directions.json        12 напрямів
brand/                   логотип (SVG), BRAND.md, IMAGE-CREDITS.md
public/brand/            логотипи для сайту
public/images/           фото (WebP/AVIF)
scripts/build-logo.mjs   генератор логотипа
src/
  app/                   сторінки (Next.js App Router)
  components/            компоненти
  lib/
    schema.ts            схема даних (zod)
    data.ts              завантаження й перевірка даних
    status.ts            статуси й сортування за дедлайном
    photos.ts            слоти для фото
    support.ts           контакти допомоги
```

### Сторінки

| Адреса | Що |
|---|---|
| `/` | Головна |
| `/mozhlyvosti` | Каталог з пошуком і фільтрами (напрям, вік, формат, дедлайн) |
| `/mozhlyvosti/[slug]` | Сторінка можливості |
| `/napriamy`, `/napriamy/[slug]` | 12 напрямів |
| `/zberezhene` | Збережене (localStorage браузера) |
| `/pidtrymka` | Контакти допомоги |
| `/pro-proekt` | Місія, цінності, план розвитку |

### Перехід на базу даних

Усі дані йдуть через функції в `src/lib/data.ts` (`getOpportunities`, `getOpportunity`, `getDirections`). Щоб підключити БД, заміни реалізацію цих функцій, а схему з `src/lib/schema.ts` використай для перевірки даних з БД. Сторінки міняти не доведеться.

## Технології

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, zod. Шрифти Montserrat і Golos Text лежать локально (`@fontsource`), тож збірка не залежить від Google Fonts. Секретів у проєкті немає; файли `.env*` ігноруються git.

Бренд-правила: [brand/BRAND.md](brand/BRAND.md). Фото та ліцензії: [brand/IMAGE-CREDITS.md](brand/IMAGE-CREDITS.md).
