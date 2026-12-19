import { unsubscribe } from "@/server/reminders";

const page = (body: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="uk"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Нагадування · WE МОЛОДЬ</title>
<body style="font-family:system-ui,sans-serif;font-size:18px;line-height:1.5;max-width:32rem;margin:15vh auto;padding:0 20px;color:#0A0A0A">${body}<p><a href="/" style="color:inherit">На головну WE МОЛОДЬ</a></p></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } },
  );

/** Посилання з листа лише показує кнопку: поштові сканери відкривають посилання самі й інакше відписували б людей. */
export async function GET(req: Request) {
  void req.url;
  return page(`<h1>Вимкнути нагадування?</h1><p>Ми більше не писатимемо тобі про дедлайни. Увімкнути знову можна в профілі.</p>
<form method="post"><button style="font:inherit;font-weight:700;padding:12px 24px;border:2px solid #0A0A0A;border-radius:99px;background:#D6FA52;cursor:pointer">Вимкнути</button></form>`);
}

export async function POST(req: Request) {
  const p = new URL(req.url).searchParams;
  return (await unsubscribe(p.get("u") ?? "", p.get("t") ?? ""))
    ? page("<h1>Готово</h1><p>Нагадування вимкнено.</p>")
    : page("<h1>Посилання не спрацювало</h1><p>Вимкни нагадування в кабінеті, у розділі «Профіль».</p>", 400);
}
