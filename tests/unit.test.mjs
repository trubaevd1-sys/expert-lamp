import test from "node:test";
import assert from "node:assert/strict";
import { getStatus, daysBetween, sortForCatalog } from "../src/lib/status.ts";
import { buildIcs, googleCalendarUrl } from "../src/lib/ics.ts";
import { opportunitySchema } from "../src/lib/schema.ts";
import { MENTION_RE, NAME_RE, contactsError, pickSkills, usernameError } from "../src/lib/community.ts";
import { ageOn } from "../src/lib/age.ts";

test("статуси за датами", () => {
  const o = { deadline: "2027-01-31" };
  assert.equal(getStatus(o, "2026-12-19"), "open");
  assert.equal(getStatus(o, "2027-01-17"), "closing");
  assert.equal(getStatus(o, "2027-01-31"), "closing"); // останній день ще відкритий
  assert.equal(getStatus(o, "2027-02-01"), "closed");
  assert.equal(getStatus(o, null), "unknown");
  assert.equal(getStatus({}, "2027-01-01"), "ongoing");
  assert.equal(getStatus({ eventDate: "2027-03-01", endDate: "2027-03-05" }, "2027-03-03"), "running");
  const soon = { opensAt: "2027-03-01", deadline: "2027-04-15" };
  assert.equal(getStatus(soon, "2027-02-28"), "soon");
  assert.equal(getStatus(soon, "2027-03-01"), "open");
  assert.equal(getStatus(soon, "2027-04-16"), "closed");
});

test("завершені — в кінці списку", () => {
  const r = sortForCatalog([{ title: "а", deadline: "2026-01-01" }, { title: "б" }, { title: "в", deadline: "2027-01-01" }], "2026-12-19");
  assert.deepEqual(r.map((x) => x.title), ["в", "б", "а"]);
});

test("дні й вік", () => {
  assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
  assert.equal(ageOn("2010-12-20", "2026-12-19"), 15);
  assert.equal(ageOn("2010-12-19", "2026-12-19"), 16);
});

test("файл календаря", () => {
  const o = { slug: "x", title: "Дуже довга назва, з комою; і крапкою з комою для перевірки перенесення рядків", deadline: "2027-01-31", sourceUrl: "https://example.org/" };
  const ics = buildIcs(o, "https://site/x", new Date("2026-12-19T10:00:00Z"));
  assert.match(ics, /DTSTART;VALUE=DATE:20270131\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270201\r\n/); // кінець не включно
  assert.match(ics, /DTSTAMP:20261219T100000Z/);
  for (const l of ics.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.ok(ics.replaceAll("\r\n ", "").includes("назва\\, з комою\\; і"));
  assert.equal(ics.match(/BEGIN:VALARM/g).length, 2);
  assert.match(googleCalendarUrl(o, "https://site/x"), /dates=20270131%2F20270201/);
  assert.equal(buildIcs({ ...o, deadline: undefined }, "https://site/x", new Date()), null);
});

test("схема не пропускає помилок", () => {
  const good = {
    slug: "x", published: true, title: "Назва", summary: "Достатньо довгий опис", about: ["а"], directions: ["osvita"], kind: "course", format: "online",
    ageNote: "Вік не вказано", audience: ["а"], conditions: ["а"], sourceUrl: "https://example.org", sourceName: "Джерело", checkedAt: "2026-12-19",
  };
  const ok = (patch) => opportunitySchema.safeParse({ ...good, ...patch }).success;
  assert.ok(ok({}));
  assert.ok(ok({ regions: ["Львівська"] }));
  assert.ok(!ok({ regions: ["Галичина"] }));
  assert.ok(!ok({ sourceUrl: "javascript:alert(1)" }));
  assert.ok(!ok({ ageNote: undefined }));
  assert.ok(!ok({ opensAt: "2027-02-01", deadline: "2027-01-01" }));
});

test("контакти в дописах і юзернейми", () => {
  for (const t of ["дзвони 0671234567", "+38 (067) 123-45-67", "a.b@example.com", "пиши t.me/someone", "4441 1144 1111 2222"]) assert.ok(contactsError(t), t);
  for (const t of ["до 11.01.2027", "грант 200 000 грн", "з 2026-12-19 до 2027-01-31", "@maks_test", "112"]) assert.equal(contactsError(t), null, t);
  for (const n of ["ab", "1abc", "Olia", "we_molod", "my_admin", "a".repeat(21), "a0671234567", "olia_14032010"]) assert.ok(usernameError(n), n);
  for (const n of ["olia_test", "maks_2027"]) assert.equal(usernameError(n), null, n);
  // сторінки в соцмережах: так підлітка знайшли б поза сайтом
  for (const t of ["тг @olia", "мій тг: olia_k", "інста: olia.photo", "мій інстаграм olia.photo", "tg olia2010", "inst - @olia", "Телеграм — @olia_k", "instagram.com/olia", "discord.gg/abc"]) assert.ok(contactsError(t), t);
  for (const t of ["Telegram-бот на Python", "telegram-bot для школи", "Зустрічі в Discord – online", "веду інстаграм для школи", "instagram 2026 року", "Пишемо в telegram python.", "@maks_test ти з нами?"]) assert.equal(contactsError(t), null, t);
  for (const n of ["Олія", "Анна-Марія", "О’Коннор", "Д'Артаньян", "Jean Luc"]) assert.ok(NAME_RE.test(n), n);
  for (const n of ["Олія 067", "t.me", "olia@x", "123", "-"]) assert.ok(!NAME_RE.test(n), n);
});

test("навички й згадки", () => {
  assert.deepEqual(pickSkills(["design", "x", "design", "code"]), ["code", "design"]);
  assert.deepEqual(pickSkills("code"), []);
  assert.deepEqual([..."a@b.cc @maks_test, @@x і @Olia_1!".matchAll(MENTION_RE)].map((m) => m[0]), ["@maks_test", "@Olia_1"]);
  assert.deepEqual("привіт @olia!".split(MENTION_RE), ["привіт ", "@olia", "!"]);
});
