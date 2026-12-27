import assert from "node:assert/strict";
import test from "node:test";
import { dueNotifications, hapticPlan, parseSave } from "../native/logic.js";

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
