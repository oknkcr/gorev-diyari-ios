// Sunucu kurallarının denemesi. Boş bir PostgreSQL ister, yoksa atlanır:
//   DENEME_DB=postgres://... node --test test/sunucu.test.js   (veritabanında "anon" rolü bulunmalı)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import test from "node:test";

const db = process.env.DENEME_DB;
const lit = (v) => (v === null ? "null" : "'" + (typeof v === "object" ? JSON.stringify(v) : String(v)).replaceAll("'", "''") + "'");
const sql = (text) => execFileSync("psql", [db, "-qAtX", "-v", "ON_ERROR_STOP=1", "-c", text], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const call = (text) => {
  try { return JSON.parse(sql("begin; set local role anon; " + text + "; commit")); }
  catch (error) { return { e: /ERROR:\s+(.*)/.exec(error.stderr)?.[1] ?? error.message }; }
};
const make = (name) => {
  const id = randomUUID(), key = randomUUID() + randomUUID();
  const me = {
    id, key,
    yap: (tur, b = {}, op = randomUUID()) => call(`select oyun_yap(${lit(id)}, ${lit(key)}, ${lit(op)}, ${lit(tur)}, ${lit(b)}::jsonb)`),
    bak: (tur, b = {}) => call(`select oyun_bak(${lit(id)}, ${lit(key)}, ${lit(tur)}, ${lit(b)}::jsonb)`),
    kutu: () => me.bak("sync").inbox.map((q) => (q.item ? q.item.id : q.gold) + ":" + q.why),
  };
  assert.deepEqual(me.yap("join", { name }), { ok: 1 });
  return me;
};
const h1 = { id: "h1", u: 2, a: [] }, h2 = { id: "h2", u: 0, a: [["hp", 5]] };

test("sunucu kuralları", { skip: !db && "DENEME_DB yok" }, async (t) => {
  sql("truncate oyun.players cascade");
  const a = make("Ali"), b = make("Berk"), c = make("Can");

  await t.test("tablolar dışarıya kapalı, yanlış anahtar reddedilir", () => {
    assert.match(call("select to_jsonb(p) from oyun.players p").e, /permission denied/);
    assert.match(call("select oyun.give('" + a.id + "', null, 5, 'x', null)").e, /permission denied/);
    assert.equal(call(`select oyun_bak(${lit(a.id)}, 'yanlis', 'sync', '{}')`).e, "E_KEY");
  });

  await t.test("pazar: aynı işlem iki kez yapılmaz, eşya bir kez satılır", () => {
    assert.equal(a.yap("put", { item: h1, price: 50 }).e, "E_STALL");
    assert.equal(a.yap("open", { name: "Alinin yeri" }).area, 1);
    const op = randomUUID();
    a.yap("put", { item: h1, price: 50 }, op); a.yap("put", { item: h1, price: 50 }, op);
    const goods = b.bak("area", { n: 1 }).stalls[0].goods;
    assert.equal(goods.length, 1);
    assert.equal(b.yap("buy", { id: goods[0].id, gold: 1 }).e, "E_GONE");
    assert.equal(a.yap("buy", { id: goods[0].id, gold: 50 }).e, "E_GONE");
    const buy = randomUUID();
    b.yap("buy", { id: goods[0].id, gold: 50 }, buy); b.yap("buy", { id: goods[0].id, gold: 50 }, buy);
    assert.equal(c.yap("buy", { id: goods[0].id, gold: 50 }).e, "E_GONE");
    assert.deepEqual(b.kutu(), ["h1:buy"]);
    assert.deepEqual(a.kutu(), ["50:sold"]);
    const ids = a.bak("sync").inbox.map((q) => q.id);
    b.yap("got", { ids }); assert.equal(a.kutu().length, 1, "başkasının teslimatı silinemez");
    a.yap("got", { ids }); assert.equal(a.kutu().length, 0);
  });

  await t.test("pazar alanı 5 tezgâhla dolar", () => {
    const areas = Array.from({ length: 6 }, (_, i) => make("Oyuncu " + "abcdef"[i]).yap("open", { name: "Yer" }).area);
    assert.deepEqual(areas, [1, 1, 1, 1, 2, 2]);
  });

  await t.test("uydurma eşya ve fiyat reddedilir", () => {
    for (const item of [{ id: "yok" }, { id: "xh", u: 0, a: [] }, { ...h1, u: 9 }, { ...h1, a: [["str", 1]] }, { ...h2, a: [["hp", 50]] }, { ...h2, a: [["zz", 1]] }, { ...h2, u: "x" }])
      assert.equal(a.yap("put", { item, price: 5 }).e, "E_ITEM", JSON.stringify(item));
    assert.equal(a.yap("put", { item: h1, price: 9999999 }).e, "E_PRICE");
    for (const price of [0, -5, 1.5, "x", null]) assert.equal(a.yap("put", { item: h1, price }).e, "E_NUM");
  });

  await t.test("açık artırma: geçilen teklif geri döner, süre bitince satılır", () => {
    a.yap("auc", { item: h2, min: 100, buy: 500, h: 24 });
    const [x] = b.bak("aucs").list;
    assert.equal(a.yap("bid", { id: x.id, gold: 100 }).e, "E_OWN");
    assert.equal(b.yap("bid", { id: x.id, gold: 99 }).e, "E_BID");
    b.yap("got", { ids: b.bak("sync").inbox.map((q) => q.id) });
    b.yap("bid", { id: x.id, gold: 100 });
    assert.equal(c.yap("bid", { id: x.id, gold: 104 }).e, "E_BID");
    c.yap("bid", { id: x.id, gold: 105 });
    assert.deepEqual(b.kutu(), ["100:out"]);
    assert.equal(a.yap("aucx", { id: x.id }).e, "E_GONE");
    sql("update oyun.auctions set ends = now() - interval '1 second'");
    assert.deepEqual(c.kutu(), ["h2:won"]);
    assert.deepEqual(a.kutu(), ["99:sold"]);
    a.yap("auc", { item: h2, min: 100, buy: 500, h: 12 });
    assert.equal(b.yap("bid", { id: a.bak("aucs", { f: "mine" }).list[0].id, gold: 500 }).won, 1);
  });

  await t.test("takas: onaydan önce geri döner, onayla değişir", () => {
    const d = make("Deniz"), e = make("Ece");
    d.yap("trade", { to: e.id, items: [h1], gold: 10, note: "miğfer" });
    let [x] = e.bak("trades").list;
    assert.equal(d.yap("tok", { id: x.id }).e, "E_GONE");
    assert.equal(c.yap("tno", { id: x.id }).e, "E_GONE");
    e.yap("tans", { id: x.id, items: [h2], gold: 0 });
    assert.equal(e.yap("tok", { id: x.id }).e, "E_GONE");
    d.yap("tok", { id: x.id });
    assert.deepEqual(d.kutu(), ["h2:trade"]);
    assert.deepEqual(e.kutu(), ["h1:trade", "10:trade"]);
    d.yap("trade", { to: e.id, items: [], gold: 7 });
    [x] = e.bak("trades").list; e.yap("tno", { id: x.id });
    assert.deepEqual(d.kutu(), ["h2:trade", "7:back"]);
    e.yap("block", { who: d.id });
    assert.equal(d.yap("trade", { to: e.id, items: [], gold: 7 }).e, "E_GONE");
  });

  await t.test("sohbet: süzgeç, hız sınırı, engel ve şikâyet", () => {
    const wait = () => sql("update oyun.msgs set at = at - interval '10 seconds'");
    for (const txt of ["siktir git", "S1KT1R", "siiiktir", "what the FUCK", "Orospu"]) assert.equal(a.yap("say", { txt }).e, "E_WORD", txt);
    for (const txt of ["gel www.site.com", "discord.gg/abc", "0532 123 45 67"]) assert.equal(a.yap("say", { txt }).e, "E_LINK", txt);
    for (const txt of ["Klasik kılıç, götürüyorum", "Merhaba, 1500 altına satılık", "Müzik ve resim", "Pikniğe gidelim", "Şeker gibi"]) { assert.equal(a.yap("say", { txt }).e, undefined, txt); wait(); }
    a.yap("say", { txt: "bir", item: h1 }); assert.equal(a.yap("say", { txt: "iki" }).e, "E_SLOW");
    const last = b.bak("chat").list.at(-1); assert.equal(last.item.id, "h1");
    b.yap("block", { who: a.id }); assert.equal(b.bak("chat").list.length, 0);
    for (const p of [b, b, c]) p.yap("report", { msg: last.id, why: "kufur" });
    assert.equal(c.bak("chat").list.at(-1).id, last.id);
    make("Eren").yap("report", { msg: last.id, why: "kufur" });
    assert.notEqual(c.bak("chat").list.at(-1).id, last.id);
  });

  await t.test("tezgâh 3 gün sonra kapanır, hesap silinir", () => {
    a.yap("put", { item: h1, price: 5 });
    sql(`update oyun.players set seen_at = now() - interval '4 days' where id = '${a.id}'`); c.bak("sync");
    assert.ok(a.kutu().includes("h1:back"));
    b.yap("trade", { to: a.id, items: [h2], gold: 0 }); assert.equal(b.bak("trades").list.length, 0, "engellenen oyuncuyla takas olmaz");
    a.yap("me", { name: "orospu", lv: 5, xp: 900, pow: 30, q: 4, streak: 2, look: { skin: "#f1c79b", x: "<b>" } });
    const r = c.bak("rank", { by: "xp" }); assert.equal(r.list[0].name, "Ali"); assert.equal(r.list[0].v, 900);
    assert.deepEqual(a.yap("delete"), { ok: 1 }); assert.equal(a.bak("sync").e, "E_NEW");
  });
});
