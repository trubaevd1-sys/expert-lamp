/**
 * Повна перевірка сайту у справжньому браузері (npm test).
 * Збирає окрему копію в .test-build зі своєю порожньою базою — твої дані й .next не чіпає.
 *   npm test -- --pages   перевіряє готову статичну версію з out/ (спершу npm run build:pages)
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";

const root = process.cwd();
const node = process.execPath;
const children = new Set();
process.on("exit", () => children.forEach((c) => c.kill()));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1));

const start = (args, opts = {}) => {
  const c = spawn(node, args, { stdio: "inherit", ...opts });
  children.add(c);
  c.done = new Promise((r) => c.on("exit", (code) => { children.delete(c); r(code ?? 1); }));
  return c;
};
const freePort = () => new Promise((r) => { const s = http.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
const testArgs = ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--test", "--test-reporter=spec"];

if (process.argv.includes("--pages")) {
  const html = fs.readFileSync("out/index.html", "utf8");
  const base = html.match(/(?:src|href)="([^"]*)\/_next\//)[1]; // підпапка, з якою збирали
  const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".ico": "image/x-icon" };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const rel = p.startsWith(base) ? path.normalize(p.slice(base.length)) : null;
    const file = rel === null || rel.includes("..") ? undefined : [rel, rel + ".html", path.join(rel, "index.html")].map((x) => path.join(root, "out", x)).find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
    res.writeHead(file ? 200 : 404, { "Content-Type": TYPES[path.extname(file ?? ".html")] ?? "application/octet-stream" });
    res.end(fs.readFileSync(file ?? path.join(root, "out/404.html")));
  }).listen(0, "127.0.0.1");
  await new Promise((r) => server.on("listening", r));
  process.exit(await start([...testArgs, "tests/pages.test.mjs"], { env: { ...process.env, BASE_URL: `http://localhost:${server.address().port}${base}` } }).done);
}

const dir = path.join(root, ".test-build");
fs.rmSync(dir, { recursive: true, force: true });
for (const d of ["src", "public", "content", "scripts"]) fs.cpSync(d, path.join(dir, d), { recursive: true });
for (const f of ["tsconfig.json", "package.json", "next.config.ts"]) fs.copyFileSync(f, path.join(dir, f));

const { fakeSmtp } = await import("./helpers.mjs");
const smtp = fakeSmtp();
await new Promise((r) => smtp.server.listen(0, "127.0.0.1", r));
// тести живуть в окремому процесі й читають листи звідси
const inbox = http.createServer((_, res) => res.end(JSON.stringify(smtp.mails))).listen(0, "127.0.0.1");
await new Promise((r) => inbox.on("listening", r));

const port = await freePort();
const base = `http://localhost:${port}`;
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(TURSO|SMTP|TURBOSMS|ADMIN_EMAILS|NEXT_PUBLIC)/.test(k)));
const env = {
  ...clean, NEXT_TELEMETRY_DISABLED: "1", NEXT_ROOT: root, NEXT_PUBLIC_SITE_URL: base, AUTH_SECRET: "test-secret-test-secret-test-secret-1234", AUTH_DEV_CODES: "1",
  CRON_SECRET: "test-cron-secret-1234", SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.server.address().port), SMTP_FROM: "WE <no-reply@example.com>",
};
const next = path.join(root, "node_modules/next/dist/bin/next");
if ((await start([next, "build"], { cwd: dir, env }).done) !== 0) process.exit(1);

const server = start([next, "start", "-p", String(port)], { cwd: dir, env, stdio: ["ignore", "ignore", "inherit"] });
let down = false;
server.done.then(() => { down = true; });
for (const until = Date.now() + 30_000; ;) {
  if (await fetch(base).then((r) => r.ok, () => false)) break;
  if (down || Date.now() > until) { console.error("✖ Сервер для тестів не запустився"); process.exit(1); }
  await new Promise((r) => setTimeout(r, 150));
}
const code = await start([...testArgs, "tests/unit.test.mjs", "tests/site.test.mjs"], {
  env: { ...env, BASE_URL: base, INBOX_URL: `http://127.0.0.1:${inbox.address().port}`, TEST_DIR: dir },
}).done;
if (code === 0) { server.kill(); await server.done; fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(code);
