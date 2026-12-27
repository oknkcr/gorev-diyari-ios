import assert from "node:assert/strict";
import test from "node:test";
import { cloudPlan, dueNotifications, hapticPlan, liveTimer, parseSave } from "../native/logic.js";

const valid = { xp: 10, gold: 5, quests: [], owned: [], eq: {} };

test("parseSave geçerli kaydı okur, bozuk ya da yabancı dosyayı reddeder", () => {
  assert.deepEqual(parseSave(JSON.stringify(valid)), valid);
  for (const bad of [null, "", "{", "null", "[]", "{}", JSON.stringify({ ...valid, xp: "10" }),
    JSON.stringify({ ...valid, quests: {} }), JSON.stringify({ ...valid, eq: null })])
    assert.equal(parseSave(bad), null, String(bad));
});

test("hapticPlan bekleme sürelerini korur", () => {
  assert.deepEqual(hapticPlan(12), [{ at: 0, style: "light" }]);
  assert.deepEqual(hapticPlan([20, 40, 60]), [{ at: 0, style: "medium" }, { at: 60, style: "heavy" }]);
});

test("dueNotifications yalnızca gelecekteki olayları planlar", () => {
  const now = 1_000_000_000, h = 3600000;
  const list = dueNotifications({
    work: { t0: now - h, h: 2, hm: h },
    eggs: [{ end: now + 5 }, { end: now - 5 }, { end: now + 9, nt: 1 }],
    en: 8, enT: now - 60000,
  }, now);
  assert.deepEqual(list.map((n) => n.at), [now + h, now + 5, now - 60000 + h]);
  assert.deepEqual(list.map((n) => n.id), [1, 2, 3]);
  assert.deepEqual(dueNotifications({ en: 10, foc: { t0: now - 60000, m: 25 } }, now).map((n) => n.at), [now + 24 * 60000]);
  assert.deepEqual(dueNotifications({ en: 8, enT: now, enS: h / 4 }, now).map((n) => n.at), [now + h / 2]);
  assert.deepEqual(dueNotifications({ en: 10, enT: now }, now), []);
  const reminders = [{ title: "a", body: "b", at: now - 1 }, { title: "c", body: "d", at: now + 1 }];
  assert.deepEqual(dueNotifications({ en: 10, enT: now }, now, reminders), [{ id: 1, title: "c", body: "d", at: now + 1 }]);
});

test("liveTimer odağı işten önce gösterir, süresi dolanı göstermez", () => {
  const work = { j: "mine", h: 2, hm: 1000, t0: 1000 };
  assert.equal(liveTimer({ foc: { t0: 0, m: 1 }, work }, 5).end, 60000);
  const job = liveTimer({ work }, 1500, { mine: { n: "Maden", e: "⛏️" } });
  assert.deepEqual([job.title, job.start, job.end], ["Maden işi", 1000, 3000]);
  assert.equal(liveTimer({ work }, 3000), null);
  assert.equal(liveTimer({}, 0), null);
});

test("cloudPlan başka telefonun ya da daha ileri bir kaydın üstüne sormadan yazmaz", () => {
  const mine = { dev: "a", xp: 100, sum: "1" };
  assert.equal(cloudPlan(null, mine), "write");
  assert.equal(cloudPlan({ dev: "a", xp: 90, sum: "0" }, mine), "write");
  assert.equal(cloudPlan({ dev: "a", xp: 100, sum: "1" }, mine), "same");
  assert.equal(cloudPlan({ dev: "b", xp: 1, sum: "0" }, mine), "ask");
  assert.equal(cloudPlan({ dev: "a", xp: 900, sum: "0" }, mine), "ask");
});
