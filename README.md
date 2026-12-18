# WE МОЛОДЬ

Молодіжна платформа можливостей: навчання, перша робота, гранти, хакатони, волонтерство й підтримка для молоді 14–30 років. Інтерфейс українською.

Що є: каталог перевірених можливостей, 12 напрямів з чесними статусами, гайди, контакти допомоги, **особистий кабінет** (вхід кодом з пошти або SMS, профіль, трекер заявок, підбірка за віком) і **адмінка** з базою даних. Каталог працює і без акаунта.

## Запуск

Потрібен Node.js 22.18 або новіший.

```bash
npm install
cp .env.example .env.local   # і заповни AUTH_SECRET (команда — у файлі)
npm run dev        # розробка: http://localhost:3000
```

Продакшн-версія:

```bash
npm run build
npm start          # http://localhost:3000
```

Перевірка коду: `npm run lint`.

Для `npm start` потрібен `AUTH_SECRET`. Поки пошта й SMS не підключені, код входу видно на екрані, але **тільки на localhost** (у `npm run dev` завжди, у `npm start` — з `AUTH_DEV_CODES=1`).

## Адмінка

1. Увійди на сайт зі своєю поштою (`/uviyty`) і заповни анкету.
2. Виконай `npm run admin -- твоя@пошта` (забрати права — додай `--revoke`). Або впиши пошту в `ADMIN_EMAILS` до входу.
3. Відкрий `/admin`: огляд, можливості (додати, змінити, опублікувати, перевірити посилання), користувачі, журнал дій.

Хто не адмін, бачить на `/admin` сторінку 404.

## База даних

Можливості й акаунти — у SQLite. Локально це файл `data/wemolod.db` (у ньому персональні дані, у git не потрапляє). Таблиці створюються самі, а порожня база заповнюється з `content/opportunities/*.json`. Після цього **головна — база**: правки роби в адмінці.

- `npm run db:seed` — додати з JSON нові можливості; `npm run db:seed -- --force` — ще й перезаписати наявні (правки з адмінки зникнуть).
- Почати з нуля: зупини сайт і видали папку `data/` (зникнуть і акаунти).

## Перед публікацією в інтернеті

Усі змінні описані в `.env.example`. Секрети вписуй у налаштування хостингу, не в код.

- [ ] `NEXT_PUBLIC_SITE_URL` — адреса сайту з `https://`
- [ ] `AUTH_SECRET` — новий, не той, що локально; `AUTH_DEV_CODES` порожній
- [ ] `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` — онлайн-база (потрібна і під час збірки)
- [ ] `SMTP_*` — пошта для кодів; `TURBOSMS_*` — SMS. Перевір, що код справді приходить
- [ ] `NEXT_PUBLIC_LEGAL_*` — дані оператора; тексти `/umovy` і `/pryvatnist` перевіряє юрист
- [ ] Адмін може увійти, а `/admin` закрита для інших

## Статична версія на GitHub Pages

Адреса: https://trubaevd1-sys.github.io/expert-lamp/ (гілка `gh-pages`). Там немає сервера, тому немає входу, кабінету й адмінки. Можливості беруться з JSON-файлів, а не з бази.

```bash
SITE_URL=https://trubaevd1-sys.github.io/expert-lamp npm run build:pages   # результат — у папці out/
```

Вміст `out/` відправ у гілку `gh-pages`. Щоб тимчасово сховати можливість, додай `EXCLUDE=її-slug`.

## Як додати нову можливість

Найпростіше — в адмінці: `/admin/mozhlyvosti` → «Нова». Сайт оновиться одразу.

Або файлом у `content/opportunities/` (зручно, щоб додати багато разом):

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

4. Виконай `npm run db:seed`, а потім `npm run build`. Якщо у файлі помилка, команда зупиниться й покаже, що виправити.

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
  server/                база, вхід, доставка кодів, перевірка доступу
  lib/
    schema.ts            схема даних (zod)
    data.ts              публічні дані з бази (з кешем)
    content.ts           читання JSON-файлів
    guides.ts            тексти гайдів
    legal.ts             дані оператора для юридичних сторінок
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
| `/gaidy` | Гайди |
| `/zberezhene` | Збережене (у браузері, а з акаунтом — на всіх пристроях) |
| `/uviyty`, `/kabinet` | Вхід і кабінет |
| `/admin` | Адмінка |
| `/umovy`, `/pryvatnist` | Умови й конфіденційність |
| `/pidtrymka` | Контакти допомоги |
| `/pro-proekt` | Місія, цінності, план розвитку |

## Технології

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, zod, libSQL (SQLite/Turso), sharp, nodemailer. Шрифти Montserrat і Golos Text лежать локально (`@fontsource`), тож збірка не залежить від Google Fonts. Файли `.env*`, крім `.env.example`, ігноруються git.

Бренд-правила: [brand/BRAND.md](brand/BRAND.md). Фото та ліцензії: [brand/IMAGE-CREDITS.md](brand/IMAGE-CREDITS.md).
