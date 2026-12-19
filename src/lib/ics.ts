/** Подія для календаря: дедлайн (або дата події) на весь день, з нагадуваннями за тиждень і за день. */
export type CalendarItem = {
  slug: string; title: string; opensAt?: string; deadline?: string; deadlineNote?: string;
  eventDate?: string; endDate?: string; sourceUrl: string;
};

const compact = (iso: string) => iso.replace(/-/g, "");
const nextDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};

/** Що саме додаємо: дедлайн важливіший за дату події. */
export function calendarEvent(o: CalendarItem, pageUrl: string) {
  const start = o.deadline ?? o.eventDate;
  if (!start) return null;
  const last = o.deadline ? o.deadline : o.endDate ?? o.eventDate!;
  return {
    start: compact(start),
    end: compact(nextDay(last)), // кінець не включно — так вимагає формат
    title: o.deadline ? `Дедлайн: ${o.title}` : o.title,
    details: [o.deadlineNote, "Перевір умови на офіційному сайті:", o.sourceUrl, `WE МОЛОДЬ: ${pageUrl}`].filter(Boolean).join("\n"),
  };
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (c) => "\\" + c);

/** Рядок файлу — до 75 байтів; кирилиця займає по два, тому рахуємо байти. */
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = "", size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 73) { out += "\r\n "; size = 1; }
    out += ch;
    size += n;
  }
  return out;
}

export function buildIcs(o: CalendarItem, pageUrl: string, now: Date): string | null {
  const e = calendarEvent(o, pageUrl);
  if (!e) return null;
  const alarm = (days: number) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-P${days}D`, "END:VALARM"];
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WE MOLOD//UK", "BEGIN:VEVENT",
    `UID:${o.slug}@we-molod`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART;VALUE=DATE:${e.start}`, `DTEND;VALUE=DATE:${e.end}`,
    `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.details)}`, `URL:${o.sourceUrl}`, "TRANSP:TRANSPARENT",
    ...alarm(7), ...alarm(1),
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}

export function googleCalendarUrl(o: CalendarItem, pageUrl: string): string | null {
  const e = calendarEvent(o, pageUrl);
  if (!e) return null;
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${e.start}/${e.end}`, details: e.details });
}
