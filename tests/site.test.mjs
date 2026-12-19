import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createClient } from "@libsql/client";
import sharp from "sharp";
import { clickText, launch, newPage, lowContrast, overflow, wideElements, seeText, setField, settled } from "./helpers.mjs";

const BASE = process.env.BASE_URL;
const DIR = process.env.TEST_DIR;
const SLUG = "cs50-cybersecurity";
const day = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(new Date(Date.now() + n * 86400_000));
const born = (years) => `${Number(day(0).slice(0, 4)) - years}-01-01`;
let browser, db, user, admin, teen;

before(async () => {
  browser = await launch();
  db = createClient({ url: `file:${path.join(DIR, "data/wemolod.db")}`, timeout: 5000 });
});
after(async () => { await browser?.close(); db?.close(); });

const one = async (sql, ...args) => (await db.execute({ sql, args })).rows[0];
async function until(fn, what, ms = 10_000) {
  for (const end = Date.now() + ms; ;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error(`Не дочекались: ${what}`);
    await new Promise((r) => setTimeout(r, 100));
  }
}
const mailTo = (to) => until(async () => (await (await fetch(process.env.INBOX_URL)).json()).filter((m) => m.to === to).at(-1), `лист для ${to}`);
const guest = async (opts) => newPage(await browser.createBrowserContext(), opts);

async function requestCode(page, email) {
  await page.open(`${BASE}/uviyty`);
  await page.type('input[type="email"]', email);
  await clickText(page, "Отримати код");
  await page.waitForSelector('input[autocomplete="one-time-code"]');
  return (await mailTo(email)).text.match(/\b\d{6}\b/)[0];
}
async function login(email, birth, { guardian } = {}) {
  const page = await guest();
  const code = await requestCode(page, email);
  await page.type('input[autocomplete="one-time-code"]', code);
  await page.waitForSelector("#firstName");
  assert.deepEqual(await lowContrast(page), [], "знайомство читається");
  await page.type("#firstName", "Тест");
  await page.type("#lastName", "Тестенко");
  await setField(page, "#birthDate", birth);
  await page.click('input[name="terms"]');
  if (guardian) { await page.waitForSelector('input[name="guardian"]'); await page.click('input[name="guardian"]'); }
  await clickText(page, "Готово");
  await page.waitForFunction(() => location.pathname === "/kabinet");
  return page;
}

test("гість: пошук, фільтри й збережене", async () => {
  const p = await guest();
  await p.open(`${BASE}/mozhlyvosti`);
  const count = () => p.$eval('[aria-live="polite"] span', (e) => Number(e.textContent));
  const all = await count();
  assert.ok(all >= 30, `можливостей ${all}`);
  await p.type('input[type="search"]', "кібербезпеки");
  await p.waitForFunction((n) => Number(document.querySelector('[aria-live="polite"] span').textContent) < n, {}, all);
  assert.match(p.url(), /q=/);
  await clickText(p, "Скинути фільтри");

  // область: ховає тільки те, куди треба їхати в іншу
  const cards = () => p.$$eval("main article h3", (h) => h.map((x) => x.textContent));
  assert.ok((await cards()).some((t) => t.includes("Українська академія лідерства")));
  await p.select("main select", "Одеська");
  await p.waitForFunction(() => !document.querySelector("main").innerText.includes("Українська академія лідерства"));
  assert.ok((await cards()).some((t) => t.includes("CERN")), "закордонні лишаються");
  await p.open(`${BASE}/mozhlyvosti?region=${encodeURIComponent("Львівська")}`);
  assert.equal(await p.$eval("main select", (e) => e.value), "Львівська");
  assert.ok((await cards()).some((t) => t.includes("Українська академія лідерства")));

  await p.open(`${BASE}/mozhlyvosti/${SLUG}`);
  await clickText(p, "Зберегти");
  await p.open(`${BASE}/zberezhene`);
  await seeText(p, "кібербезпеки");
  assert.deepEqual(p.problems, []);
  await p.browserContext().close();
});

test("календар: файл і Google", async () => {
  const p = await guest();
  await p.evaluateOnNewDocument(() => {
    const orig = URL.createObjectURL;
    URL.createObjectURL = (b) => { b.text().then((t) => { window.__ics = t; }); return orig(b); };
    HTMLAnchorElement.prototype.click = function () { window.__name = this.download; };
  });
  await p.open(`${BASE}/mozhlyvosti/visegrad-scholarship-2027`);
  const { deadline } = JSON.parse(fs.readFileSync("content/opportunities/visegrad-scholarship-2027.json"));
  if (deadline >= day(0)) {
    await clickText(p, "Дедлайн у календар");
    const ics = await p.waitForFunction(() => window.__ics).then((h) => h.jsonValue());
    assert.ok(ics.includes(`DTSTART;VALUE=DATE:${deadline.replaceAll("-", "")}`));
    assert.equal(await p.evaluate(() => window.__name), "visegrad-scholarship-2027.ics");
    assert.ok(await p.$('a[href^="https://calendar.google.com/"]'));
  }
  await p.open(`${BASE}/mozhlyvosti/${SLUG}`); // без дати — без кнопки
  assert.ok(!(await p.$('a[href^="https://calendar.google.com/"]')));
  await p.browserContext().close();
});

test("вхід: неправильний код, потім правильний", async () => {
  const p = await guest();
  const code = await requestCode(p, "wrong@example.com");
  await p.type('input[autocomplete="one-time-code"]', code === "000000" ? "111111" : "000000");
  await seeText(p, "Невірний код");
  await p.waitForFunction(() => { const i = document.querySelector('input[autocomplete="one-time-code"]'); return i.value === "" && !document.querySelector("form").ariaBusy?.includes("true"); });
  await p.type('input[autocomplete="one-time-code"]', code);
  await p.waitForSelector("#firstName");
  // молодше 14: акаунт одразу зникає
  await p.type("#firstName", "Мала");
  await setField(p, "#birthDate", born(11));
  await p.click('input[name="terms"]');
  await clickText(p, "Готово");
  await p.waitForFunction(() => location.pathname === "/uviyty/zarano");
  assert.equal(await one("SELECT 1 FROM users WHERE email = 'wrong@example.com'"), undefined);
  await p.browserContext().close();
});

test("15 років: потрібне підтвердження батьків", async () => {
  teen = await login("teen@example.com", born(15), { guardian: true });
  assert.equal(Number((await one("SELECT guardian_consent g FROM users WHERE email = 'teen@example.com'")).g), 1);
});

test("телефон: код на екрані лише на localhost, нагадувань немає", async () => {
  const p = await guest();
  await p.open(`${BASE}/uviyty`);
  await clickText(p, "Телефон");
  await p.type('input[type="tel"]', "0671234567");
  await clickText(p, "Отримати код");
  const code = await p.waitForSelector("main b.font-mono").then((h) => h.evaluate((e) => e.textContent));
  await p.type('input[autocomplete="one-time-code"]', code);
  await p.waitForSelector("#firstName");
  await p.type("#firstName", "Телефон");
  await setField(p, "#birthDate", born(20));
  await p.click('input[name="terms"]');
  await clickText(p, "Готово");
  await p.waitForFunction(() => location.pathname === "/kabinet");
  await p.open(`${BASE}/kabinet/profil`);
  assert.ok(await p.$eval("#nahaduvannia input", (e) => e.disabled));
  await p.browserContext().close();

  // сайт відкрито через чужий домен — код не показуємо
  const foreign = await fetch(`${BASE}/uviyty`, { headers: { "x-forwarded-host": "evil.example" } }).then((r) => r.text());
  assert.ok(!foreign.includes("Режим розробки"));
});

test("кабінет: профіль, фото без EXIF, трекер, експорт", async () => {
  user = await login("user@example.com", born(20));
  const id = (await one("SELECT id FROM users WHERE email = 'user@example.com'")).id;

  await user.open(`${BASE}/kabinet/profil`);
  await user.type("#bio", "Люблю тести");
  await user.select("#region", "Львівська");
  await user.$eval('#vmiiu input[value="design"]', (e) => e.click());
  await setField(user, "#firstName", "Тест 067");
  await clickText(user, "Зберегти", "main form");
  await seeText(user, "Лише букви");
  await setField(user, "#firstName", "Тест");
  await clickText(user, "Зберегти", "main form");
  await seeText(user, "✓ Збережено");
  assert.deepEqual({ ...(await one("SELECT region, skills FROM users WHERE id = ?", id)) }, { region: "Львівська", skills: '["design"]' });

  const photo = path.join(DIR, "photo.jpg");
  await sharp({ create: { width: 600, height: 400, channels: 3, background: "#f00" } }).withExif({ IFD0: { Make: "TestPhone" } }).jpeg().toFile(photo);
  await (await user.$("#avatar-input")).uploadFile(photo);
  await seeText(user, "Фото оновлено");
  const avatar = Buffer.from((await one("SELECT avatar FROM users WHERE id = ?", id)).avatar);
  const meta = await sharp(avatar).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height, meta.exif], ["webp", 256, 256, undefined]);
  assert.equal((await fetch(`${BASE}/api/avatar/${id}`)).status, 404, "чуже фото недоступне");

  await user.open(`${BASE}/mozhlyvosti/${SLUG}`);
  await clickText(user, "Додати в трекер");
  await seeText(user, "У трекері");
  await clickText(user, "Зберегти");
  await until(() => one("SELECT 1 FROM saved WHERE user_id = ? AND slug = ?", id, SLUG), "збережене в акаунті");
  await user.open(`${BASE}/kabinet/zayavky`);
  const app = () => one("SELECT status, checklist FROM applications WHERE user_id = ?", id);
  await seeText(user, "Далі · 1 з 4");
  await clickText(user, "Уважно прочитати умови");
  await seeText(user, "Далі · 2 з 4"); // відмітив — одразу видно наступний пункт
  await until(async () => JSON.parse((await app()).checklist)[0].done, "пункт чекліста");
  await clickText(user, "Починаю готувати");
  await clickText(user, "Подано!");
  await until(async () => (await app()).status === "submitted", "статус заявки");
  await clickText(user, "Ура, взяли!");
  await seeText(user, "Вітаємо!");
  await user.select(`#st-${SLUG}`, "submitted"); // передумати можна в деталях
  await until(async () => (await app()).status === "submitted", "статус назад");

  const data = await user.evaluate(() => fetch("/api/me/export").then((r) => r.json()));
  assert.equal(data.profile.email, "user@example.com");
  assert.equal(data.applications[0].slug, SLUG);
  assert.deepEqual(user.problems, []);
});

test("збережене до відповіді /api/me не губиться", async () => {
  const id = (await one("SELECT id FROM users WHERE email = 'user@example.com'")).id;
  const saved = () => one("SELECT 1 FROM saved WHERE user_id = ? AND slug = 'prometheus'", id);
  let release;
  const gate = new Promise((r) => { release = r; });
  const hold = async (req) => { if (req.url().endsWith("/api/me")) await gate; req.continue(); };
  await user.setRequestInterception(true);
  user.on("request", hold);
  await user.open(`${BASE}/mozhlyvosti/prometheus`);
  await clickText(user, "Зберегти");
  await seeText(user, "Збережено");
  release();
  await until(saved, "збережене в акаунті");
  await seeText(user, "Додати в трекер"); // відповідь уже застосовано
  user.off("request", hold);
  await user.setRequestInterception(false);
  await user.open(`${BASE}/zberezhene`);
  await seeText(user, "Prometheus");
});

test("нагадування: вмикаються, не дублюються, вимикаються з листа", async () => {
  const id = (await one("SELECT id FROM users WHERE email = 'user@example.com'")).id;
  await user.open(`${BASE}/kabinet/profil`);
  assert.equal(await user.$eval("#nahaduvannia input", (e) => e.checked), false, "типово вимкнено");

  // окрема можливість із дедлайном через 5 днів: створює адмін, щоб оновився кеш
  admin = await login("admin@example.com", born(30));
  const { status } = spawnSync(process.execPath, ["scripts/admin.mjs", "admin@example.com"], { cwd: DIR, env: process.env });
  assert.equal(status, 0);
  await admin.open(`${BASE}/admin/mozhlyvosti/nova`);
  const fill = { slug: "test-deadline", title: "Тестова можливість", summary: "Короткий опис для картки", about: "Опис", ageNote: "Вік не вказано", audience: "Усі", conditions: "Немає", deadline: day(5), sourceUrl: "https://example.org/", sourceName: "Джерело" };
  for (const [k, v] of Object.entries(fill)) await setField(admin, `[name="${k}"]`, v);
  await admin.click('[name="directions"][value="osvita"]');
  await admin.evaluate(() => { document.querySelector("main details").open = true; });
  await admin.click('[name="regions"][value="Одеська"]');
  await admin.click('[name="published"]');
  await clickText(admin, "Зберегти");
  await admin.waitForFunction(() => location.pathname === "/admin/mozhlyvosti/test-deadline");
  assert.deepEqual(JSON.parse((await one("SELECT data FROM opportunities WHERE slug = 'test-deadline'")).data).regions, ["Одеська"]);
  await until(async () => (await fetch(`${BASE}/mozhlyvosti/test-deadline`)).ok, "нова сторінка на сайті");

  await user.open(`${BASE}/mozhlyvosti/test-deadline`);
  await clickText(user, "Зберегти");
  await until(() => one("SELECT 1 FROM saved WHERE user_id = ? AND slug = 'test-deadline'", id), "збережене");
  await until(async () => (await fetch(`${BASE}/mozhlyvosti`).then((r) => r.text())).includes("Тестова можливість"), "каталог оновився");

  const cron = (secret) => fetch(`${BASE}/api/cron/reminders`, { headers: secret ? { authorization: `Bearer ${secret}` } : {} });
  assert.equal((await cron()).status, 404);
  assert.equal((await cron("wrong")).status, 404);
  assert.deepEqual(await (await cron(process.env.CRON_SECRET)).json(), { sent: 0, failed: 0 }, "без згоди не пишемо");

  await user.open(`${BASE}/kabinet/profil`);
  await user.click("#nahaduvannia input");
  await seeText(user, "Нагадування увімкнено");
  const both = await Promise.all([cron(process.env.CRON_SECRET), cron(process.env.CRON_SECRET)].map(async (r) => (await r).json()));
  assert.equal(both[0].sent + both[1].sent, 1, "один лист навіть за двох запусків");
  const mail = await until(async () => { const m = await mailTo("user@example.com"); return m.text.includes("Тестова можливість") && m; }, "нагадування");
  assert.ok(mail.text.includes("ще 5 днів"));
  const off = mail.text.match(/http\S+vidpyska\S+/)[0];

  const g = await guest();
  await g.goto(off);
  assert.equal(Number((await one("SELECT reminders r FROM users WHERE id = ?", id)).r), 1, "саме відкриття не відписує");
  await Promise.all([g.waitForNavigation(), g.click("button")]);
  await seeText(g, "Нагадування вимкнено", "body");
  assert.equal(Number((await one("SELECT reminders r FROM users WHERE id = ?", id)).r), 0);
  assert.equal((await fetch(off.slice(0, -3) + "xyz", { method: "POST" })).status, 400);
  await g.browserContext().close();
});

test("звернення про помилку: форма, ліміт, адмінка", async () => {
  const p = await guest();
  await p.open(`${BASE}/mozhlyvosti/${SLUG}`);
  await clickText(p, "Повідомити про помилку");
  await (await p.waitForSelector('input[name="reason"][value="other"]')).click();
  await clickText(p, "Надіслати");
  await seeText(p, "Напиши кількома словами");
  await p.type('textarea[name="text"]', "<b>Посилання</b> веде не туди");
  await clickText(p, "Надіслати");
  await seeText(p, "Дякуємо!");
  for (let i = 2; i <= 6; i++) {
    await p.open(`${BASE}/mozhlyvosti/${SLUG}`);
    await clickText(p, "Повідомити про помилку");
    await (await p.waitForSelector('input[name="reason"][value="link"]')).click();
    await clickText(p, "Надіслати");
    await seeText(p, i <= 5 ? "Дякуємо!" : "Забагато звернень");
  }
  await p.browserContext().close();

  await admin.open(`${BASE}/admin`);
  await seeText(admin, "Нові звернення про помилки: 5");
  await admin.open(`${BASE}/admin/zvernennia`);
  await seeText(admin, "<b>Посилання</b> веде не туди");
  await clickText(admin, "Опрацьовано");
  await until(async () => Number((await one("SELECT COUNT(*) n FROM reports WHERE handled_at IS NOT NULL")).n) === 1, "опрацьоване звернення");
});

async function join(page, username, { guardian } = {}) {
  await page.open(`${BASE}/kabinet/stichka`);
  await page.waitForFunction(() => location.pathname === "/kabinet/spilnota");
  await page.waitForSelector("#username");
  await settled(page);
  await page.type("#username", username);
  await page.click('input[name="rules"]');
  await clickText(page, "Приєднатися", "main form");
  if (guardian) {
    await seeText(page, "Потрібне підтвердження, що батьки знають");
    await page.click('input[name="guardian"]');
    await clickText(page, "Приєднатися", "main form");
  }
  await page.waitForFunction(() => location.pathname === "/kabinet/stichka");
  await page.waitForSelector('textarea[name="post"]');
}
const say = async (page, text) => { await (await page.waitForSelector('textarea[name="message"]')).type(text); await clickText(page, "Надіслати", "main form"); };

test("спільнота: юзернейм, дописи, відповіді, підписки, активність", async () => {
  await join(user, "olia_test");
  await admin.open(`${BASE}/kabinet/spilnota`);
  for (const [name, msg] of [["olia_test", "уже зайнятий"], ["superadmin", "зарезервовано"], ["Ім'я", "Латинські"], [`maks${born(30).slice(0, 4)}`, "рік народження"], ["a0671234567", "Забагато цифр"]]) {
    await setField(admin, "#username", name);
    if (!(await admin.$eval('input[name="rules"]', (e) => e.checked))) await admin.click('input[name="rules"]');
    await clickText(admin, "Приєднатися", "main form");
    await seeText(admin, msg);
  }
  await setField(admin, "#username", "maks_test");
  await clickText(admin, "Приєднатися", "main form");
  await admin.waitForFunction(() => location.pathname === "/kabinet/stichka");
  await join(teen, "teen_test", { guardian: true });

  await user.open(`${BASE}/kabinet/stichka?m=${SLUG}`);
  await user.type('textarea[name="post"]', "Мій номер 067 123-45-67");
  await clickText(user, "Опублікувати");
  await seeText(user, "Не публікуй номер телефону");
  await user.$eval('input[name="team"]', (e) => e.click());
  for (const k of ["code", "video"]) await user.$eval(`input[name="roles"][value="${k}"]`, (e) => e.click());
  await setField(user, 'textarea[name="post"]', "Шукаю команду! <img src=x onerror=alert(1)> @maks_test");
  await clickText(user, "Опублікувати");
  await seeText(user, "<img src=x onerror=alert(1)>");
  const post = Number((await one("SELECT id FROM posts WHERE slug = ?", SLUG)).id);

  await db.execute("INSERT INTO posts (user_id, text, created_at) SELECT id, 'Просто думка', '2026-01-01' FROM users WHERE username = 'olia_test'");
  await admin.open(`${BASE}/kabinet/stichka?v=komandy`);
  await seeText(admin, "Шукаю команду!");
  assert.ok(!(await admin.$eval("main", (e) => e.innerText)).includes("Просто думка"), "у «Командах» лише пошук команди");
  await db.execute("DELETE FROM posts WHERE text = 'Просто думка'");
  assert.equal((await one("SELECT roles FROM posts WHERE id = ?", post)).roles, '["code","video"]');

  // «потрібні мої навички»: з'являється, коли збіглося
  await clickText(admin, "Познач, що вмієш");
  await admin.waitForFunction(() => location.pathname === "/kabinet/profil");
  const skill = async (k) => { await admin.open(`${BASE}/kabinet/profil`); await admin.$eval(`#vmiiu input[value="${k}"]`, (e) => e.click()); await clickText(admin, "Зберегти", "main form"); await seeText(admin, "✓ Збережено"); await admin.open(`${BASE}/kabinet/stichka?v=komandy&dlia=mene`); };
  await skill("lang");
  await seeText(admin, "нікому не потрібні саме твої навички");
  await skill("code");
  await seeText(admin, "Шукаю команду!");
  await admin.open(`${BASE}/kabinet`);
  await seeText(admin, "Потрібні твої навички");
  // згадка приходить в активність
  await admin.open(`${BASE}/kabinet/aktyvnist`);
  await seeText(admin, "згадує тебе");

  // гість на сторінці можливості бачить лише число
  const g = await guest();
  await g.open(`${BASE}/mozhlyvosti/${SLUG}`);
  await seeText(g, "1 шукає");
  await g.browserContext().close();
  await admin.open(`${BASE}/kabinet/stichka`);
  await seeText(admin, "Шукаю команду!");
  await admin.click(`[data-post="${post}"] button[aria-pressed]`);
  await until(() => one("SELECT 1 FROM post_likes WHERE post_id = ?", post), "вподобання");
  await admin.open(`${BASE}/kabinet/stichka/${post}`);
  await admin.type('textarea[name="post"]', "Я з вами");
  await clickText(admin, "Відповісти");
  await seeText(admin, "Я з вами");
  await admin.open(`${BASE}/kabinet/liudy?q=oli`);
  await clickText(admin, "olia_test");
  await admin.waitForFunction(() => location.pathname === "/kabinet/liudy/olia_test");
  await clickText(admin, "Підписатися");
  await seeText(admin, "1 підписник");
  assert.ok(!(await admin.$eval("main", (e) => e.innerText)).match(/Тестенко|Львівська|20 років|user@example/), "зайвого про людину не видно");

  await user.open(`${BASE}/kabinet`);
  await seeText(user, "Активність нових: 3");
  await user.open(`${BASE}/kabinet/aktyvnist`);
  for (const t of ["подобається твій допис", "відповідає тобі", "тепер читає тебе"]) await seeText(user, t);
  await until(async () => (await user.evaluate(() => fetch("/api/me/unread").then((r) => r.json()))).activity === 0, "активність прочитано");

  // гість не бачить нічого зі спільноти
  for (const u of ["/kabinet/stichka", `/kabinet/stichka/${post}`, "/kabinet/liudy/olia_test"]) assert.ok(!(await (await fetch(BASE + u)).text()).includes("Шукаю команду!"), u);
});

test("вигляд кабінету: тема й колір профілю", async () => {
  const bg = () => user.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const pick = (v) => user.$eval(`input[name="${v[0]}"][value="${v[1]}"]`, (e) => e.click());
  await user.open(`${BASE}/kabinet/profil`);
  assert.equal(await bg(), "rgb(11, 11, 12)", "типово темна");
  await pick(["theme", "light"]);
  assert.equal(await bg(), "rgb(255, 255, 255)");
  await user.open(`${BASE}/kabinet`);
  assert.equal(await bg(), "rgb(255, 255, 255)", "вибір зберігся");
  await user.open(`${BASE}/kabinet/profil`);
  await pick(["theme", "dark"]);
  await pick(["cover", "sky"]);
  await seeText(user, "Колір збережено");
  assert.equal((await one("SELECT cover FROM users WHERE username = 'olia_test'")).cover, "sky");
  await user.open(`${BASE}/`);
  assert.equal(await bg(), "rgb(255, 255, 255)", "решта сайту лишається світлою");
  await user.open(`${BASE}/kabinet`);
  await seeText(user, "Наступний крок");
  await seeText(user, "Перший допис : отримано");

  // новачок: з чого почати, а не нулі
  const fresh = await login("new@example.com", born(18));
  await seeText(fresh, "Почни звідси");
  for (const u of ["/kabinet", "/kabinet/spilnota"]) { await fresh.open(BASE + u); assert.deepEqual(await lowContrast(fresh), [], u); }
  await fresh.browserContext().close();

  const app = await (await fetch(`${BASE}/manifest.webmanifest`)).json();
  for (const i of app.icons) assert.equal((await fetch(BASE + i.src)).headers.get("content-type"), "image/png");

  // текст має читатися в обох темах: рахуємо контраст кожного видимого напису
  const faint = {};
  for (const theme of ["dark", "light"]) {
    await user.evaluate((t) => localStorage.setItem("we-cab-theme", t), theme);
    for (const u of ["/kabinet", "/kabinet/profil", "/kabinet/stichka", "/kabinet/zayavky", "/kabinet/spilnota", "/kabinet/dani", "/kabinet/aktyvnist", "/kabinet/liudy?vmiie=design", "/kabinet/stichka?v=komandy", `/kabinet/stichka?m=${SLUG}`]) {
      await user.open(BASE + u);
      if (u.startsWith("/kabinet/stichka")) await user.click('textarea[name="post"]'); // розгорнуте поле допису
      const bad = await lowContrast(user);
      if (bad.length) faint[`${theme} ${u}`] = bad;
    }
  }
  await user.evaluate(() => localStorage.removeItem("we-cab-theme"));
  assert.deepEqual(faint, {});
});

test("листування: запит, прийняття, вік, блокування", async () => {
  // згадка від незнайомого дорослого підлітка не тривожить, від того, на кого він підписаний, — приходить
  const told = async () => {
    await user.open(`${BASE}/kabinet/stichka`);
    await user.type('textarea[name="post"]', "Дякую, @teen_test");
    await clickText(user, "Опублікувати");
    await seeText(user, "Дякую, @teen_test");
    const n = (await one("SELECT COUNT(*) n FROM mentions m JOIN users u ON u.id = m.user_id WHERE u.username = 'teen_test'")).n;
    await db.batch(["DELETE FROM mentions WHERE post_id IN (SELECT id FROM posts WHERE text LIKE 'Дякую, @%')", "DELETE FROM posts WHERE text LIKE 'Дякую, @%'"], "write");
    return Number(n);
  };
  assert.equal(await told(), 0);
  // дорослий не може написати підлітку, підліток — дорослому, навіть з підпискою
  await teen.open(`${BASE}/kabinet/liudy/olia_test`);
  await clickText(teen, "Підписатися");
  await seeText(teen, "У підписках");
  assert.equal(await told(), 1);
  assert.ok(!(await teen.$eval("main", (e) => e.innerText)).includes("Написати"));
  await user.open(`${BASE}/kabinet/povidomlennia/teen_test`);
  await seeText(user, "Цій людині зараз не можна написати");
  await teen.open(`${BASE}/kabinet/povidomlennia/olia_test`);
  await seeText(teen, "Цій людині зараз не можна написати");

  // пошук за навичкою показує лише тих, кому можна написати
  const names = async (p, k) => { await p.open(`${BASE}/kabinet/liudy?vmiie=${k}`); return p.$$eval("[aria-label='Знайдені люди'] b", (b) => b.map((x) => x.textContent)); };
  assert.deepEqual(await names(admin, "design"), ["olia_test"]);
  assert.deepEqual(await names(teen, "design"), [], "підліток не бачить дорослих");

  // два вподобання одного допису — один рядок активності
  const post = Number((await one("SELECT id FROM posts WHERE slug = ?", SLUG)).id);
  await teen.open(`${BASE}/kabinet/stichka?v=komandy`);
  await seeText(teen, "Шукаю команду!");
  await teen.click(`[data-post="${post}"] button[aria-pressed]`);
  await until(async () => Number((await one("SELECT COUNT(*) n FROM post_likes WHERE post_id = ?", post)).n) === 2, "друге вподобання");
  await db.execute("UPDATE users SET activity_seen_at = '2020-01-01' WHERE username = 'olia_test'");
  await user.open(`${BASE}/kabinet/aktyvnist`);
  await seeText(user, "teen_test і maks_test подобається твій допис");

  // відгук на пошук команди: дорослий пише авторові, підліток — відповідає під дописом
  await clickText(teen, "Відгукнутися");
  await teen.waitForFunction((id) => location.pathname === `/kabinet/stichka/${id}`, {}, post);
  await admin.open(`${BASE}/kabinet/stichka?v=komandy`);
  await clickText(admin, "Відгукнутися");
  await admin.waitForFunction(() => location.pathname === "/kabinet/povidomlennia/olia_test");
  await seeText(admin, "Відгук на допис");
  await say(admin, "Привіт! Ще шукаєш команду?");
  await seeText(admin, "Запит надіслано");
  assert.equal(admin.url(), `${BASE}/kabinet/povidomlennia/olia_test`);
  assert.equal(Number((await one("SELECT post_id FROM messages")).post_id), post);
  await until(async () => (await user.evaluate(() => fetch("/api/me/unread").then((r) => r.json()))).messages === 1, "лічильник");
  await user.open(`${BASE}/kabinet/povidomlennia`);
  await seeText(user, "Запит");
  await clickText(user, "maks_test");
  await seeText(user, "хоче з тобою поговорити");
  await seeText(user, "Відгук на допис: Шукаю команду!");
  await clickText(user, "Прийняти");
  await say(user, "Так, приєднуйся");
  await admin.bringToFront();
  await seeText(admin, "Так, приєднуйся"); // приходить саме, без оновлення сторінки
  assert.equal(Number((await one("SELECT COUNT(*) n FROM messages")).n), 2);

  // чужу розмову не прочитати й на чуже повідомлення не поскаржитись
  assert.equal((await fetch(`${BASE}/api/povidomlennia/olia_test`)).status, 404);
  const spy = await teen.evaluate(() => fetch("/api/povidomlennia/olia_test").then((r) => r.json()));
  assert.deepEqual(spy, { messages: [], state: "closed" });

  await user.bringToFront();
  await clickText(user, "Скарга");
  await clickText(user, "Шахрайство чи спам");
  await seeText(user, "Модератори перевірять");
  await clickText(user, "Заблокувати");
  await user.waitForFunction(() => location.pathname === "/kabinet/povidomlennia");
  await seeText(user, "Розмов ще немає");
  await admin.open(`${BASE}/kabinet/liudy/olia_test`);
  await seeText(admin, "Такого профілю немає");
  await admin.open(`${BASE}/kabinet/stichka`);
  await seeText(admin, "Стрічка");
  assert.ok(!(await admin.$eval("main", (e) => e.innerText)).includes("Шукаю команду!"));
  // заблокований далі бачить саму розмову й може поскаржитися, але не написати
  await admin.open(`${BASE}/kabinet/povidomlennia`);
  await clickText(admin, "olia_test");
  await seeText(admin, "Так, приєднуйся");
  await seeText(admin, "Цій людині зараз не можна написати");
  await clickText(admin, "Скарга");
  await clickText(admin, "Інше порушення правил");
  await seeText(admin, "Модератори перевірять");
  // його відповідь під дописом зникла для всіх, не лише для того, хто заблокував
  await teen.open(`${BASE}/kabinet/stichka/${post}`);
  await seeText(teen, "Шукаю команду!");
  assert.ok(!(await teen.$eval("main", (e) => e.innerText)).includes("Я з вами"));
  await user.open(`${BASE}/kabinet/liudy/maks_test`);
  await clickText(user, "Розблокувати");
  await seeText(user, "Підписатися");
});

test("модерація: три скарги ховають допис, адмін повертає; вихід зі спільноти", async () => {
  const id = Number((await one("SELECT id FROM posts WHERE slug = ?", SLUG)).id);
  await teen.open(`${BASE}/kabinet/stichka/${id}`);
  await teen.click(`[data-post="${id}"] button[aria-expanded]`);
  await clickText(teen, "Цькування або погрози");
  await seeText(teen, "Модератори перевірять");
  assert.equal(Number((await one("SELECT hidden FROM posts WHERE id = ?", id)).hidden), 0);
  // ще дві скарги від інших людей; остання — через сайт
  await db.execute({ sql: "INSERT INTO content_reports (kind, target_id, author_id, reporter_id, reason, snapshot, created_at) SELECT kind, target_id, author_id, 'x', reason, snapshot, created_at FROM content_reports WHERE kind = 'post'", args: [] });
  await admin.open(`${BASE}/kabinet/stichka/${id}`);
  await admin.click(`[data-post="${id}"] button[aria-expanded]`);
  await clickText(admin, "Інше порушення правил");
  await until(async () => Number((await one("SELECT hidden FROM posts WHERE id = ?", id)).hidden) === 1, "допис сховано");
  await teen.open(`${BASE}/kabinet/stichka`);
  await seeText(teen, "Поки тихо");
  // скарга на профіль: модератор бачить фото й може його прибрати
  await teen.open(`${BASE}/kabinet/liudy/olia_test`);
  await clickText(teen, "Поскаржитися");
  await clickText(teen, "Сексуальний зміст");
  await seeText(teen, "Модератори перевірять");

  await admin.open(`${BASE}/admin/moderatsiia`);
  await seeText(admin, "Привіт! Ще шукаєш команду?");
  assert.equal(await admin.$$eval("main blockquote", (b) => b.filter((x) => x.textContent.includes("хоче з тобою")).length), 0);
  await admin.waitForFunction(() => [...document.querySelectorAll("main img")].some((i) => i.naturalWidth > 0));
  await clickText(admin, "Прибрати фото");
  await until(async () => (await one("SELECT avatar FROM users WHERE username = 'olia_test'")).avatar === null, "фото прибрано");
  await clickText(admin, "Повернути допис");
  await until(async () => Number((await one("SELECT hidden FROM posts WHERE id = ?", id)).hidden) === 0, "допис повернуто");
  assert.equal(Number((await one("SELECT COUNT(*) n FROM content_reports WHERE kind = 'post' AND handled_at IS NULL")).n), 0, "перевірені скарги більше не рахуються");

  await user.open(`${BASE}/kabinet/profil`);
  await setField(user, "#birthDate", born(17));
  await clickText(user, "Зберегти", "main form");
  await seeText(user, "дату народження змінити не можна");

  await teen.open(`${BASE}/kabinet/stichka`);
  await teen.type('textarea[name="post"]', "Допис підлітка");
  await clickText(teen, "Опублікувати");
  await seeText(teen, "Допис підлітка");
  await db.execute("INSERT INTO blocks (blocker_id, blocked_id, created_at) SELECT 'x', id, '2026-01-01' FROM users WHERE username = 'teen_test'");
  await teen.open(`${BASE}/kabinet/spilnota`);
  await clickText(teen, "Вийти зі спільноти");
  await teen.waitForFunction(() => location.pathname === "/kabinet");
  assert.equal(Number((await one("SELECT COUNT(*) n FROM posts WHERE text = 'Допис підлітка'")).n), 0);

  // вийти й повернутися — не спосіб утекти від блокування чи поскаржитися ще раз
  const teenId = (await one("SELECT id FROM users WHERE email = 'teen@example.com'")).id;
  assert.equal(Number((await one("SELECT COUNT(*) n FROM blocks WHERE blocked_id = ?", teenId)).n), 1, "блокування лишилося");
  assert.equal(Number((await one("SELECT COUNT(*) n FROM content_reports WHERE reporter_id = ?", teenId)).n), 2, "скарги лишилися за автором");
  const rejoin = async (p, name) => { await p.open(`${BASE}/kabinet/spilnota`); await setField(p, "#username", name); for (const n of ["rules", "guardian"]) if (await p.$(`input[name="${n}"]`)) await p.$eval(`input[name="${n}"]`, (e) => e.checked || e.click()); await clickText(p, "Приєднатися", "main form"); };
  await rejoin(teen, "nova_lychyna");
  await seeText(teen, "можна лише як teen_test");
  const fresh = await login("fresh@example.com", born(19));
  await rejoin(fresh, "teen_test");
  await seeText(fresh, "уже зайнятий");
  await fresh.browserContext().close();
  await rejoin(teen, "teen_test");
  await teen.waitForFunction(() => location.pathname === "/kabinet/stichka");
  await teen.open(`${BASE}/kabinet/spilnota`);
  await clickText(teen, "Вийти зі спільноти");
  await teen.waitForFunction(() => location.pathname === "/kabinet");

  // команду зібрано: допис зникає з «Команд», а на сторінці можливості більше не рахується
  await user.open(`${BASE}/kabinet/stichka/${id}`);
  await clickText(user, "Команду зібрано");
  await until(async () => Number((await one("SELECT found FROM posts WHERE id = ?", id)).found) === 1, "команду зібрано");
  await admin.open(`${BASE}/kabinet/stichka?v=komandy`);
  await seeText(admin, "Поки ніхто не шукає команду");
  await user.open(`${BASE}/kabinet/stichka/${id}`);
  await clickText(user, "Шукати ще");
  await until(async () => Number((await one("SELECT found FROM posts WHERE id = ?", id)).found) === 0, "шукає знову");
  for (const p of [user, admin, teen]) { assert.deepEqual(p.problems, []); }
});

test("адмінка закрита для інших; пошук, журнал, видалення", async () => {
  for (const url of ["/admin", "/admin/zvernennia", "/admin/korystuvachi", "/admin/mozhlyvosti"]) {
    await user.open(BASE + url);
    assert.ok(!(await user.evaluate(() => document.body.innerText)).match(/Звернення|Журнал дій|admin@example/), `${url} закрита`);
    assert.ok(!(await (await fetch(BASE + url)).text()).includes("admin@example"), `${url} не віддає даних гостю`);
  }
  await admin.open(`${BASE}/admin/korystuvachi?q=${encodeURIComponent("тестенко")}`);
  await seeText(admin, "Тестенко");
  await admin.open(`${BASE}/admin/zhurnal`);
  await seeText(admin, "Нова можливість");
  await admin.open(`${BASE}/admin/mozhlyvosti/test-deadline`);
  await clickText(admin, "Видалити");
  await until(async () => !(await one("SELECT 1 FROM opportunities WHERE slug = 'test-deadline'")), "видалення можливості");
  assert.deepEqual(admin.problems, []);
});

const PAGES = ["/", "/mozhlyvosti", `/mozhlyvosti/${SLUG}`, "/mozhlyvosti/visegrad-scholarship-2027", "/mozhlyvosti/global-ugrad-2027", "/napriamy", "/napriamy/osvita", "/gaidy", "/zberezhene", "/pidtrymka", "/pro-proekt", "/umovy", "/pryvatnist", "/uviyty"];
test("немає горизонтальної прокрутки й помилок у консолі", async () => {
  const g = await guest();
  const thread = `/kabinet/stichka/${(await one("SELECT id FROM posts WHERE slug = ?", SLUG)).id}`;
  const sets = [[g, PAGES], [user, ["/kabinet", "/kabinet/zayavky", "/kabinet/profil", "/kabinet/dani", "/kabinet/stichka", thread, "/kabinet/stichka?v=komandy", "/kabinet/liudy?vmiie=code", "/kabinet/liudy/maks_test", "/kabinet/povidomlennia", "/kabinet/povidomlennia/maks_test", "/kabinet/aktyvnist", "/kabinet/spilnota"]], [teen, ["/kabinet", "/kabinet/spilnota", "/kabinet/zayavky"]], [admin, ["/admin", "/admin/mozhlyvosti", `/admin/mozhlyvosti/${SLUG}`, "/admin/zvernennia", "/admin/moderatsiia", "/admin/korystuvachi", "/admin/zhurnal"]]];
  for (const [p, urls] of sets) {
    p.problems.length = 0;
    // з непрочитаним: лічильник на вкладці колись розширював сторінку
    if (p === user) {
      await db.execute("UPDATE users SET activity_seen_at = '2020-01-01' WHERE email = 'user@example.com'");
      await p.setViewport({ width: 360, height: 900 });
      await p.open(`${BASE}/kabinet`);
      await p.waitForFunction(() => document.querySelector("nav[aria-label='Розділи кабінету'] .sr-only"));
      assert.ok((await overflow(p)) <= 0, `кабінет із лічильником: ${await wideElements(p)}`);
    }
    for (const width of [360, 768, 1440]) {
      await p.setViewport({ width, height: 900 });
      for (const u of urls) {
        assert.ok([200, 304].includes((await p.open(BASE + u)).status()), u);
        const extra = await overflow(p);
        assert.ok(extra <= 0, `${u} ширший за екран ${width} на ${extra}: ${await wideElements(p)}`);
        // відкрита картка заявки не ширша за свій список
        if (u === "/kabinet/zayavky") assert.ok(await p.$$eval("[data-app]", (x) => x.every((li) => { li.querySelector("details").open = true; return li.getBoundingClientRect().right <= li.parentElement.getBoundingClientRect().right + 0.5; })), `картка заявки виходить за край на ${width}`);
        if (u.startsWith("/kabinet/povidomlennia/")) assert.ok((await p.$eval("[data-chat-person] b", (e) => e.clientHeight)) < 40, `юзернейм у чаті стиснуто на ${width}`);
        // SHOTS=папка npm test — ще й зберегти знімки кабінету й адмінки
        if (process.env.SHOTS && (p !== g || u === "/uviyty") && width !== 768) await p.screenshot({ path: path.join(process.env.SHOTS, `${p === teen ? "new" : ""}${width}${u.replace(/[/?=]/g, "_")}.png`), fullPage: true });
      }
    }
    assert.deepEqual(p.problems, []);
  }
});

test("резервна копія й видалення акаунта", async () => {
  const r = spawnSync(process.execPath, ["scripts/backup.mjs"], { cwd: DIR, env: process.env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const [file] = fs.readdirSync(path.join(DIR, "data/backups"));
  const copy = createClient({ url: `file:${path.join(DIR, "data/backups", file)}` });
  assert.ok(Number((await copy.execute("SELECT COUNT(*) n FROM users")).rows[0].n) >= 3);
  copy.close();

  const id = (await one("SELECT id FROM users WHERE email = 'user@example.com'")).id;
  await user.open(`${BASE}/kabinet/dani`);
  await clickText(user, "Видалити акаунт");
  await user.type('input[name="confirm"]', "видалити");
  await clickText(user, "Видалити назавжди");
  await user.waitForFunction(() => location.pathname === "/");
  await settled(user);
  for (const t of ["saved", "applications", "sessions", "reminder_log", "messages", "post_likes"]) assert.equal(Number((await one(`SELECT COUNT(*) n FROM ${t} WHERE user_id = ?`, id)).n), 0, t);
  assert.equal(await one("SELECT 1 FROM users WHERE id = ?", id), undefined);
  // допис із чужою відповіддю став порожньою позначкою, відповідь лишилась
  assert.equal(Number((await one("SELECT COUNT(*) n FROM posts WHERE deleted = 1 AND text = '' AND user_id IS NULL")).n), 1);
  assert.ok(await one("SELECT 1 FROM posts WHERE text = 'Я з вами'"));
});
