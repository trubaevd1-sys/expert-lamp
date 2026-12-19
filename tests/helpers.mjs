import fs from "node:fs";
import net from "node:net";
import puppeteer from "puppeteer-core";

const CHROME = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => p && fs.existsSync(p));

export function launch() {
  if (!CHROME) throw new Error("Не знайдено Chrome. Вкажи шлях у CHROME_PATH");
  return puppeteer.launch({ executablePath: CHROME, args: ["--no-sandbox", "--disable-dev-shm-usage"], protocolTimeout: 60_000 });
}

/** Сторінка, що збирає помилки JS і чекає, поки React оживить кнопки. */
export async function newPage(context, { width = 1440, height = 900 } = {}) {
  const page = await context.newPage();
  await page.setViewport({ width, height });
  page.setDefaultTimeout(20_000);
  page.problems = [];
  page.on("pageerror", (e) => page.problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") page.problems.push(`console: ${m.text()} ${m.location().url ?? ""}`); });
  page.on("dialog", (d) => d.accept());
  page.open = async (url) => {
    const r = await page.goto(url, { waitUntil: "load" });
    await settled(page);
    return r;
  };
  return page;
}

/** Не networkidle: Next тримає передзавантаження сторінок відкритими. */
export async function settled(page) {
  await page.waitForFunction(() => {
    const el = document.querySelector("header a, header button");
    const live = el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
    const skeleton = [...document.querySelectorAll("main .animate-pulse")].some((e) => !e.closest("[data-status]"));
    return live && !skeleton;
  });
}

export const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Що саме вилазить за правий край (без того, що прокручується у своєму блоці). */
export const wideElements = (page) => page.evaluate(() => {
  const w = document.documentElement.clientWidth;
  const clipped = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return true; return false; };
  return [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > w + 0.5 && !clipped(e)).slice(0, 5).map((e) => `<${e.tagName.toLowerCase()} class="${e.getAttribute("class")}"> ${Math.round(e.getBoundingClientRect().right)}px ${e.textContent.slice(0, 40)}`).join("\n");
});

/** Клік по кнопці або посиланню за текстом — коли React уже оживив елемент. */
export async function clickText(page, text, root = "main") {
  const h = await page.waitForFunction((t, r) => [...document.querySelectorAll(`${r} button, ${r} a, ${r} label`)].find((e) => e.textContent.trim().includes(t) && !e.disabled && e.getClientRects().length > 0 && Object.keys(e).some((k) => k.startsWith("__reactProps"))), {}, text, root);
  // прокрутка на сайті плавна: клікаємо, лише коли кнопка вже стоїть на місці
  await h.evaluate(async (e) => {
    e.scrollIntoView({ block: "center", behavior: "instant" });
    for (let y = NaN, same = 0; same < 3;) {
      await new Promise(requestAnimationFrame);
      const now = e.getBoundingClientRect().top;
      same = now === y ? same + 1 : 0;
      y = now;
    }
  });
  await h.click();
}

export const seeText = (page, text, root = "main") =>
  page.waitForFunction((t, r) => document.querySelector(r)?.innerText.replace(/\s+/g, " ").includes(t), {}, text, root).catch(() => {
    throw new Error(`Не з'явився текст «${text}» на ${page.url()}`);
  });

/** Значення в полі React (зокрема type=date). */
export const setField = (page, selector, value) =>
  page.$eval(selector, (el, v) => {
    const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement : el.tagName === "SELECT" ? HTMLSelectElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(el, v);
    el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  }, value);

/** Поштовий сервер для тестів: нікуди не надсилає, лише складає листи. */
export function fakeSmtp() {
  const mails = [];
  const server = net.createServer((s) => {
    s.on("error", () => {});
    let data = false, buf = "", to = "";
    const say = (l) => s.write(l + "\r\n");
    say("220 test");
    s.on("data", (c) => {
      buf += c.toString("utf8");
      for (;;) {
        if (data) {
          const i = buf.indexOf("\r\n.\r\n");
          if (i < 0) return;
          mails.push({ to, ...decode(buf.slice(0, i)) });
          buf = buf.slice(i + 5); data = false; say("250 ok");
          continue;
        }
        const i = buf.indexOf("\r\n");
        if (i < 0) return;
        const l = buf.slice(0, i); buf = buf.slice(i + 2);
        if (/^RCPT TO/i.test(l)) to = l.match(/<(.*?)>/)[1];
        if (/^DATA/i.test(l)) { data = true; say("354 go"); } else if (/^QUIT/i.test(l)) { say("221 bye"); s.end(); } else say("250 ok");
      }
    });
  });
  return { server, mails };
}

function decode(raw) {
  const [head, ...rest] = raw.split("\r\n\r\n");
  const boundary = raw.match(/boundary="(.+?)"/)?.[1];
  const headers = head.replace(/\r\n[ \t]+/g, " ");
  const body = (part) => {
    const j = part.indexOf("\r\n\r\n");
    const t = part.slice(j + 4);
    if (/base64/i.test(part.slice(0, j))) return Buffer.from(t, "base64").toString("utf8");
    if (/quoted-printable/i.test(part.slice(0, j))) return Buffer.from(t.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), "latin1").toString("utf8");
    return t;
  };
  const parts = boundary ? raw.split(`--${boundary}`).slice(1, -1) : [raw];
  return { headers, text: body(parts[0]), html: parts[1] ? body(parts[1]) : "", size: rest.length };
}

/** Написи з контрастом нижче 4.5 (великі — 3). Вимкнені кнопки й прихований текст не рахуємо. */
export const lowContrast = (page) => page.evaluate(() => {
  const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const lum = (c) => c.reduce((s, v, i) => { v /= 255; return s + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
  const bgOf = (e) => { const layers = []; for (let p = e; p; p = p.parentElement) { const c = rgba(getComputedStyle(p).backgroundColor); if (p.matches(".btn-primary, .mark")) c.splice(0, 4, 214, 250, 82, 1); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; } return layers.reverse().reduce((b, c) => over(c, b), [255, 255, 255]); };
  const bad = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode.data.trim(), e = walk.currentNode.parentElement, r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (!t || r.width < 2 || r.height < 2 || s.visibility === "hidden" || e.closest("script,style,option,:disabled,.sr-only")) continue;
    const bg = bgOf(e), a = lum(over(rgba(s.color), bg)), b = lum(bg), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && s.fontWeight >= 700);
    if (k < (big ? 3 : 4.5)) bad.add(`${t.slice(0, 40)}: ${k.toFixed(1)}`);
  }
  return [...bad];
});
