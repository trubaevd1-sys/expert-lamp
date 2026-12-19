/** Статична версія: усі сторінки з карти сайту, три ширини екрана, внутрішні посилання, пошук і збережене. */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { clickText, launch, newPage, overflow, seeText } from "./helpers.mjs";

const BASE = process.env.BASE_URL.replace(/\/$/, "");
let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());

const site = fs.readFileSync("out/sitemap.xml", "utf8");
const locs = [...site.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const root = locs.reduce((a, b) => (a.length < b.length ? a : b)).replace(/\/$/, "");
const paths = locs.map((u) => u.slice(root.length)).map((p) => (p === "" ? "/" : p));

test("усі сторінки", async () => {
  assert.ok(paths.length >= 40, `сторінок ${paths.length}`);
  const page = await newPage(browser.defaultBrowserContext());
  const links = new Set();
  for (const width of [360, 768, 1440]) {
    await page.setViewport({ width, height: 900 });
    for (const p of paths) {
      assert.equal((await page.open(BASE + p)).status(), 200, p);
      assert.ok((await overflow(page)) <= 0, `${p} ширша за екран ${width}`);
      if (width === 1440) for (const h of await page.$$eval("a[href]", (as) => as.map((a) => a.href.split("#")[0]))) if (h.startsWith(new URL(BASE).origin)) links.add(h);
    }
  }
  assert.deepEqual(page.problems, []);
  for (const h of links) {
    assert.equal((await fetch(h)).status, 200, h);
    assert.ok(!/\/(uviyty|kabinet|admin|umovy|pryvatnist)/.test(h), `серверна сторінка: ${h}`);
  }
});

test("пошук, збережене й без серверних кнопок", async () => {
  const page = await newPage(browser.defaultBrowserContext());
  await page.open(`${BASE}/mozhlyvosti`);
  await page.type('input[type="search"]', "гарвард");
  await page.waitForFunction(() => document.querySelectorAll("main article").length < 4);
  await page.open(`${BASE}/mozhlyvosti/cs50-cybersecurity`);
  const text = await page.$eval("main", (e) => e.innerText);
  assert.ok(!text.includes("Повідомити про помилку") && !text.includes("трекер"));
  await clickText(page, "Зберегти");
  await page.open(`${BASE}/zberezhene`);
  await seeText(page, "кібербезпеки");
  assert.deepEqual(page.problems, []);
});
