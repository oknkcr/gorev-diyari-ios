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

  await t.test("malzeme ve ev eşyası adetle satılır", () => {
    const d = make("Derya"), e = make("Efe"), m = { id: "m:iron", n: 20 };
    d.yap("open", { name: "Maden" });
    for (const item of [{ id: "m:yok", n: 1 }, { id: "m:iron" }, { id: "m:iron", n: 0 }, { id: "m:iron", n: 1000 }, { id: "m:iron", n: "x" }]) assert.equal(d.yap("put", { item, price: 5 }).e, "E_ITEM", JSON.stringify(item));
    assert.equal(d.yap("put", { item: m, price: 12 * 20 * 25 + 1 }).e, "E_PRICE");
    assert.deepEqual(d.yap("put", { item: { ...m, a: "çöp" }, price: 300 }), { ok: 1 });
    const g = d.bak("area").stalls.find((s) => s.p === d.id).goods[0];
    assert.deepEqual(g.item, { id: "m:iron", n: 20 });
    e.yap("buy", { id: g.id, gold: 300 }); assert.deepEqual(e.bak("sync").inbox[0].item, m); assert.deepEqual(d.kutu(), ["300:sold"]);
    assert.deepEqual(d.yap("auc", { item: m, min: 5, h: 12 }), { ok: 1 });
    assert.deepEqual(d.yap("trade", { to: e.id, items: [m, h1], gold: 0 }), { ok: 1 });
  });

  await t.test("köy: herkes gezer, yazı taşınmaz, engellenen göremez", () => {
    const d = make("Kerem"), e = make("Lale");
    const koy = (p, v) => call(`select oyun_koy(${lit(p.id)}, ${lit(p.key)}, ${lit(v)}::jsonb)`);
    for (const v of [[1], { n: "merhaba dünya" }, { n: "<b>" }, { n: "a".repeat(25) }, { n: "x".repeat(9).concat("/") }, { p: Array(9000).fill(1) }]) assert.equal(koy(d, v).e, "E_NUM");
    assert.equal(koy({ id: d.id, key: "yanlis" }, {}).e, "E_KEY");
    const v = { l: { ev: 3 }, p: [{ f: "masa", x: 1, z: -2.5, r: true }], c: "#f1c79b", w: null };
    assert.deepEqual(koy(d, v), { ok: 1 });
    assert.deepEqual(e.bak("koy", { who: d.id }).v, v);
    assert.equal(e.bak("who", { who: d.id }).koy, true); assert.equal(d.bak("who", { who: e.id }).koy, false);
    assert.ok(e.bak("koyler").list.some((q) => q.id === d.id));
    assert.deepEqual(call(`select oyun_savas(${lit(d.id)}, ${lit(d.key)}, 'ben', ${lit({ f: { v: 1, p: 40, e: { weapon: "w2" } } })}::jsonb)`).ok, 1);
    assert.equal(e.bak("area", { n: 99 }).gez.find((q) => q.p === d.id).f.e.weapon, "w2");
    assert.ok(!d.bak("area", { n: 99 }).gez.some((q) => q.p === d.id), "kendini gezen olarak görmez");
    assert.equal(e.bak("koyler").list.find((q) => q.id === d.id).ark, false);
    d.yap("block", { who: e.id });
    assert.equal(e.bak("koy", { who: d.id }).e, "E_GONE"); assert.ok(!e.bak("koyler").list.some((q) => q.id === d.id)); assert.ok(!e.bak("area", { n: 99 }).gez.some((q) => q.p === d.id));
    assert.match(call("select to_jsonb(p) from oyun.villages p").e, /permission denied/);
  });

  await t.test("arkadaşlık ve görev onayı", () => {
    const d = make("Mert"), e = make("Nil"), f = make("Okan");
    const dost = (p, tur, x = {}) => call(`select oyun_dost(${lit(p.id)}, ${lit(p.key)}, ${lit(tur)}, ${lit(x)}::jsonb)`);
    const code = dost(e, "liste").code; assert.match(code, /^[A-Z2-9]{7}$/); assert.equal(dost(e, "liste").code, code);
    const sor = (p, x = {}) => { const id = randomUUID(); return { id, r: dost(p, "sor", { id, txt: "Kitap oku", ...x }) }; };
    assert.equal(sor(d).r.e, "E_FRIEND"); assert.equal(dost(d, "ekle", { code: "AAAAAAA" }).e, "E_GONE"); assert.equal(dost(e, "ekle", { code }).e, "E_OWN");
    assert.deepEqual(dost(d, "ekle", { code: code.toLowerCase() }), { ok: 1 }); assert.deepEqual(dost(d, "ekle", { code }), { ok: 1 });
    assert.equal(e.bak("sync").dost, 1); assert.equal(sor(d).r.e, "E_FRIEND"); assert.equal(dost(d, "kabul", { who: e.id }).e, "E_GONE", "kendi isteğini kabul edemez");
    assert.equal(d.bak("who", { who: e.id }).ark, 1); assert.equal(e.bak("who", { who: d.id }).ark, 2);
    dost(e, "kabul", { who: d.id }); assert.equal(dost(d, "liste").list[0].name, "Nil"); assert.equal(e.bak("who", { who: d.id }).ark, 3); assert.equal(f.bak("who", { who: d.id }).ark, null);
    const q = sor(d); assert.deepEqual(q.r, { ok: 1 }); assert.deepEqual(dost(d, "sor", { id: q.id, txt: "Kitap oku" }), { ok: 1 });
    assert.equal(e.bak("sync").sor, 1); assert.equal(f.bak("sync").sor, 0); assert.equal(dost(e, "liste").asks[0].txt, "Kitap oku");
    assert.equal(dost(f, "cevap", { id: q.id, ok: 1 }).e, "E_GONE"); assert.equal(dost(d, "cevap", { id: q.id, ok: 1 }).e, "E_GONE", "kendi görevini onaylayamaz");
    dost(e, "cevap", { id: q.id, ok: 1 }); assert.equal(dost(e, "cevap", { id: q.id, ok: 0 }).e, "E_GONE");
    assert.deepEqual(d.bak("sync").onay, [{ id: q.id, st: 1, by: "Nil" }]); assert.equal(sql("select count(*) from oyun.asks where txt <> ''"), "0");
    dost(e, "gordu", { ids: [q.id] }); assert.equal(d.bak("sync").onay.length, 1); dost(d, "gordu", { ids: [q.id] }); assert.equal(d.bak("sync").onay.length, 0);
    assert.equal(sor(d, { who: f.id }).r.e, "E_FRIEND"); assert.equal(sor(d, { txt: "siktir" }).r.e, "E_WORD");
    for (let i = 0; i < 7; i++) assert.deepEqual(sor(d, { who: e.id }).r, { ok: 1 }); assert.equal(sor(d).r.e, "E_ASKS");
    sql("update oyun.asks set at = now() - interval '49 hours'"); assert.equal(e.bak("sync").sor, 0);
    dost(e, "ekle", { who: f.id }); assert.equal(dost(f, "ekle", { who: e.id }).dost, 1);
    dost(e, "sil", { who: d.id }); assert.equal(dost(d, "liste").list.length, 0); assert.equal(sor(d).r.e, "E_FRIEND");
    dost(e, "ekle", { who: d.id }); assert.equal(dost(d, "liste").in.length, 1); d.yap("block", { who: e.id }); assert.equal(dost(d, "liste").in.length, 0); assert.equal(dost(e, "ekle", { who: d.id }).e, "E_GONE");
    assert.match(call("select to_jsonb(p) from oyun.asks p").e, /permission denied/); assert.match(call("select * from oyun.waiting('" + e.id + "')").e, /permission denied/);
  });

  const savas = (p, tur, b = {}) => call(`select oyun_savas(${lit(p.id)}, ${lit(p.key)}, ${lit(tur)}, ${lit(b)}::jsonb)`);
  await t.test("arena: puan bir kez sayılır, yarım dövüş yenilgidir, savunan puan kaybetmez", () => {
    const x = make("Ada"), y = make("Ece"), z = make("Koray"), f = { v: 1, p: 50, e: { helm: "h1" } };
    assert.match(call("select to_jsonb(p) from oyun.arena p").e, /permission denied/); assert.match(call("select oyun.arena_me('" + x.id + "')").e, /permission denied/);
    assert.equal(call(`select oyun_savas(${lit(x.id)}, 'yanlis', 'arena', '{}')`).e, "E_KEY"); assert.equal(savas(x, "yok").e, "E_KIND");
    for (const bad of [{ n: "merhaba ben uzun bir yazıyım" }, { n: "<b>" }, { n: "abcdefghijklmnopqrstuvwxyzabc" }, null]) assert.equal(savas(x, "ben", { f: bad }).e, "E_NUM");
    savas(x, "ben", { f }); savas(y, "ben", { f });
    const r0 = savas(x, "arena"); assert.equal(r0.pts, 1000); assert.ok(r0.foes.some((q) => q.id === y.id && q.f.p === 50)); assert.ok(!r0.foes.some((q) => q.id === x.id || q.id === z.id)); assert.ok(!JSON.stringify(r0).includes(y.key));
    assert.equal(savas(x, "kahraman", { who: y.id }).f.p, 50); assert.equal(savas(x, "kahraman", { who: z.id }).e, "E_GONE");
    savas(y, "arena");
    const d1 = randomUUID(); assert.equal(savas(x, "bitir", { id: d1, win: 1 }).e, "E_GONE"); assert.equal(savas(x, "basla", { id: d1, who: x.id }).e, "E_OWN");
    assert.equal(savas(x, "basla", { id: d1, who: y.id }).ok, 1); assert.equal(savas(x, "basla", { id: d1, who: y.id }).ok, 1);
    assert.equal(savas(x, "bitir", { id: d1, win: 1 }).pts, 1016); assert.equal(savas(x, "bitir", { id: d1, win: 1 }).pts, 1016); assert.equal(savas(y, "arena").pts, 1000);
    const d2 = randomUUID(); savas(x, "basla", { id: d2, who: y.id }); assert.ok(savas(x, "bitir", { id: d2, win: 0 }).d < 0); assert.equal(savas(y, "arena").pts, 1003); assert.equal(savas(y, "arena").def, 1);
    const p0 = savas(x, "arena").pts; savas(x, "basla", { id: randomUUID(), who: null }); savas(x, "basla", { id: randomUUID(), who: null }); assert.equal(savas(x, "arena").pts, p0 - 10);
    x.yap("block", { who: y.id }); assert.equal(savas(x, "basla", { id: randomUUID(), who: y.id }).e, "E_GONE"); assert.ok(!savas(y, "arena").foes.some((q) => q.id === x.id));
    sql(`update oyun.arena set n = 20 where player = '${x.id}'`); assert.equal(savas(x, "basla", { id: randomUUID(), who: null }).e, "E_MANY");
    sql(`update oyun.arena set season = oyun.season(1), pts = 1500 where player = '${x.id}'`); const r1 = savas(x, "arena"); assert.equal(r1.pts, 1200); assert.equal(r1.prev.pts, 1500); assert.equal(r1.win, 0);
  });

  await t.test("günlük ve haftalık lig: puan iki lige birden yazılır, biten dönem ödül için görünür", () => {
    const x = make("Irmak"), y = make("Tuna"), lig = (p) => savas(p, "arena").lig, oyna = (p, who, win) => { const id = randomUUID(); savas(p, "basla", { id, who }); savas(p, "bitir", { id, win }); return savas(p, "bitir", { id, win }); };
    sql("truncate oyun.arena_lig"); let l = lig(x); assert.equal(l.g.pts, 0); assert.equal(l.g.rank, null); assert.equal(l.g.prev, null); assert.ok(l.g.ends > Date.now() && l.g.ends <= Date.now() + 864e5); assert.ok(l.h.ends > Date.now() && l.h.ends <= Date.now() + 7 * 864e5);
    assert.equal(oyna(x, null, 1).l, 8); assert.equal(oyna(x, y.id, 1).l, 16); oyna(y, null, 0); l = lig(x); assert.deepEqual([l.g.pts, l.g.win, l.g.rank, l.h.pts], [24, 2, 1, 24], "aynı sonuç iki kez sayılmaz");
    l = lig(y); assert.deepEqual([l.g.pts, l.g.win, l.g.rank], [2, 0, 2]); assert.equal(l.g.top[0].name, "Irmak"); assert.ok(!JSON.stringify(l).includes(x.key));
    sql("update oyun.arena_lig set per = per - 3"); l = lig(y); assert.equal(l.g.pts, 0); assert.equal(l.g.prev.pts, 2); assert.equal(l.g.prev.rank, 2); assert.equal(l.h.prev.rank, 2);
    assert.match(call("select to_jsonb(p) from oyun.arena_lig p").e, /permission denied/); assert.match(call("select oyun.lig_of('" + x.id + "', 'g')").e, /permission denied/);
  });

  await t.test("dünya canavarı: vuruş bir kez sayılır, güçle sınırlıdır, can sıfırın altına inmez", () => {
    sql("truncate oyun.giants cascade"); const x = make("Lale"), y = make("Umut"); x.yap("me", { name: "Lale", lv: 5, xp: 900, pow: 100, q: 4, streak: 2, look: {} });
    const g = savas(x, "dev"), id = randomUUID(); assert.ok(g.mx > 0); assert.equal(g.me, null); assert.equal(savas(x, "vur", { id, week: g.week - 1, dmg: 5 }).e, "E_GONE");
    savas(x, "vur", { id, week: g.week, dmg: 500 }); savas(x, "vur", { id, week: g.week, dmg: 500 }); assert.equal(savas(x, "dev").me.dmg, 500);
    savas(x, "vur", { id: randomUUID(), week: g.week, dmg: 9999999 }); assert.equal(savas(x, "dev").me.dmg, 6500, "gücün 60 katı"); savas(y, "vur", { id: randomUUID(), week: g.week, dmg: 10 });
    const r = savas(y, "dev"); assert.equal(r.me.rank, 2); assert.equal(r.all, 2); assert.equal(r.top[0].name, "Lale");
    sql("update oyun.giants set mx = 1000, hp = 900"); const v = make("Yeni"); v.yap("me", { name: "Yeni", lv: 5, xp: 900, pow: 100, q: 4, streak: 2, look: {} }); savas(v, "vur", { id: randomUUID(), week: g.week, dmg: 50 }); const w = savas(v, "dev"); assert.equal(w.mx, 220 * 108, "katılanlarla büyür"); assert.equal(w.hp, 900 + 220 * 108 - 1000 - 50);
    sql("update oyun.giants set hp = 5"); assert.equal(savas(y, "vur", { id: randomUUID(), week: g.week, dmg: 100 }).dead, true); assert.equal(savas(y, "dev").hp, 0);
    sql(`update oyun.giant_hits set dn = 20 where player = '${x.id}'`); assert.equal(savas(x, "vur", { id: randomUUID(), week: g.week, dmg: 1 }).e, "E_MANY");
    sql("set session_replication_role = replica; update oyun.giants set week = week - 1; update oyun.giant_hits set week = week - 1"); const n = savas(x, "dev"); assert.equal(n.prev.rank, 1); assert.equal(n.prev.dead, true); assert.equal(n.dead, false); assert.equal(n.me, null);
  });

  await t.test("ikili zindan: yalnızca arkadaş, günde bir kez, pay bir kez gider", () => {
    const x = make("Sude"), y = make("Arda"), dost = (p, tur, b = {}) => call(`select oyun_dost(${lit(p.id)}, ${lit(p.key)}, ${lit(tur)}, ${lit(b)}::jsonb)`), id = randomUUID();
    assert.equal(savas(x, "ikili", { id, who: y.id, f: 5 }).e, "E_FRIEND"); dost(x, "ekle", { who: y.id }); assert.equal(savas(x, "ikili", { id, who: y.id, f: 5 }).e, "E_FRIEND"); dost(y, "kabul", { who: x.id });
    savas(y, "ben", { f: { v: 1, p: 40 } }); assert.deepEqual(savas(x, "ikililer").list.map((q) => [q.name, q.f.p, q.dn]), [["Arda", 40, false]]);
    savas(x, "ikili", { id, who: y.id, f: 5 }); savas(x, "ikili", { id, who: y.id, f: 5 }); assert.equal(savas(x, "ikili", { id: randomUUID(), who: y.id, f: 5 }).e, "E_GONE");
    const k = y.kutu(); assert.equal(k.length, 2); assert.ok(k.includes("80:ikili")); assert.equal(x.kutu().length, 0); assert.equal(savas(x, "ikililer").list[0].dn, true);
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

test("birlik: düello, lonca, usta ve çırak", { skip: !db && "DENEME_DB yok" }, async (t) => {
  sql("truncate oyun.players cascade; truncate oyun.guilds cascade");
  const P = ["Ada", "Bora", "Cem", "Derya"].map(make), [a, b, c, d] = P;
  const bir = (q, tur, x = {}) => call(`select oyun_birlik(${lit(q.id)}, ${lit(q.key)}, ${lit(tur)}, ${lit(x)}::jsonb)`);
  const dost = (q, tur, x = {}) => call(`select oyun_dost(${lit(q.id)}, ${lit(q.key)}, ${lit(tur)}, ${lit(x)}::jsonb)`);
  const day = (n) => sql(`select oyun.gun() + ${n}`);
  const arkadas = (x, y) => { dost(x, "ekle", { who: y.id }); dost(y, "kabul", { who: x.id }); };
  arkadas(a, b); arkadas(a, c);

  await t.test("düello: yalnızca arkadaşla, aynı kişiyle tek düello, sonucu sunucu belirler", () => {
    const id = randomUUID();
    assert.equal(bir(a, "d_cagir", { id, who: d.id }).e, "E_FRIEND");
    assert.equal(bir(a, "d_cagir", { id, who: b.id }).du[0].st, 0);
    assert.equal(bir(a, "d_cagir", { id, who: b.id }).du.length, 1);
    assert.equal(bir(b, "d_cagir", { id: randomUUID(), who: a.id }).e, "E_TWICE");
    assert.equal(bir(a, "d_cevap", { id, ok: 1 }).e, "E_GONE");
    assert.equal(bir(b, "d_cevap", { id, ok: 1 }).du[0].st, 1);
    assert.equal(bir(a, "durum", { d: { [day(0)]: 7 } }).du[0].q, 7);
    assert.equal(bir(b, "durum", { d: { [day(0)]: 300 } }).du[0].q, 20);
    assert.equal(bir(b, "durum", { d: { [day(0)]: 4, [day(-30)]: 9 } }).du[0].oq, 7);
    sql(`update oyun.duels set d0 = d0 - 7, d1 = d1 - 7; update oyun.days set day = day - 7`);
    assert.equal(bir(a, "durum", { d: { [day(0)]: 0 } }).du[0].st, 1, "rakip haber vermeden bitmez");
    assert.equal(bir(b, "durum", { d: { [day(0)]: 0 } }).du[0].res, -1);
    assert.deepEqual([bir(a, "durum").du[0].res, bir(a, "durum").du[0].q], [1, 7]);
  });

  await t.test("lonca: kurma, katılma, depo, günlük alma sınırı, roller", () => {
    const g = randomUUID(), op = randomUUID();
    assert.equal(bir(a, "l_kur", { id: g, name: "ok", em: 0, col: 0, open: 1 }).e, "E_NAME");
    const L = bir(a, "l_kur", { id: g, name: "Şafak Bekçileri", em: 2, col: 3, open: 0, x: 9000 }).ln;
    assert.deepEqual([L.x, L.rol, L.war.foe, L.left], [350, 2, null, 2]);
    assert.equal(bir(d, "l_kur", { id: randomUUID(), name: "şafak bekçileri", em: 0, col: 0 }).e, "E_TAKEN");
    assert.equal(bir(b, "l_ara").list.length, 0);
    assert.equal(bir(b, "l_gir", { g }).e, "E_GONE");
    assert.equal(bir(b, "l_gir", { code: L.code, d: { [day(0)]: 3 } }).ln.m.length, 2);
    assert.equal(bir(b, "l_gir", { code: L.code }).e, "E_GUILD");
    assert.equal(bir(b, "durum", { d: { [day(0)]: 5 } }).ln.war.me, 50);
    assert.equal(bir(b, "l_koy", { id: randomUUID(), item: "h1", n: 1 }).e, "E_ITEM");
    bir(b, "l_koy", { id: op, item: "m:iron", n: 50 });
    assert.deepEqual(bir(b, "l_koy", { id: op, item: "m:iron", n: 50 }).ln.s, [{ id: "m:iron", n: 50 }]);
    const al = randomUUID();
    assert.equal(bir(a, "l_al", { id: al, item: "m:iron", n: 15 }).ln.take, 5);
    assert.equal(bir(a, "l_al", { id: al, item: "m:iron", n: 15 }).ln.s[0].n, 35);
    assert.equal(bir(a, "l_al", { id: randomUUID(), item: "m:iron", n: 6 }).e, "E_TAKE");
    assert.deepEqual(a.kutu(), ["m:iron:lonca"]);
    assert.equal(bir(b, "l_at", { who: a.id }).e, "E_ROLE");
    assert.equal(bir(a, "l_rol", { who: b.id, rol: 1 }).ln.m.find((m) => m.id === b.id).rol, 1);
    assert.equal(bir(d, "l_koy", { id: randomUUID(), item: "m:iron", n: 1 }).e, "E_GONE");
  });

  await t.test("lonca savaşı: dövüş bir kez sayılır, günde iki hak, hafta başında eşleşme", () => {
    const id = randomUUID();
    assert.equal(bir(b, "l_dov", { id }).ln.war.me, 60);
    assert.equal(bir(b, "l_dov", { id }).ln.war.me, 60);
    assert.equal(bir(b, "l_kaz", { id }).ln.war.me, 80);
    assert.equal(bir(b, "l_kaz", { id }).ln.war.me, 80);
    assert.equal(bir(b, "l_dov", { id: randomUUID() }).ln.left, 0);
    assert.equal(bir(b, "l_dov", { id: randomUUID() }).e, "E_TODAY");
    bir(d, "l_kur", { id: randomUUID(), name: "Gece Kurtları", em: 1, col: 1, open: 1 });
    assert.equal(bir(c, "l_ara").list.length, 1);
    sql("update oyun.guild_w set week = week - 1; update oyun.guild_f set week = week - 1");
    const W = bir(a, "durum").ln;
    assert.deepEqual([W.war.foe.name, W.prev.me, W.prev.mine], ["Gece Kurtları", 90, 0]);
    assert.equal(bir(d, "durum").ln.war.k, 2);
    assert.equal(bir(a, "l_rakip").list.length, 0);
  });

  await t.test("lonca: başkan ayrılınca yetki geçer, son üye çıkınca ad boşalır", () => {
    assert.equal(bir(a, "l_cik").ln, null);
    assert.equal(bir(b, "durum").ln.rol, 2);
    assert.equal(bir(b, "l_cik").ln, null);
    assert.equal(bir(c, "l_kur", { id: randomUUID(), name: "Şafak Bekçileri", em: 0, col: 0, open: 1 }).ln.m.length, 1);
  });

  await t.test("usta ve çırak: seviye şartı, ilerleme, günlük yardım", () => {
    const id = randomUUID(), bag = id;
    assert.equal(bir(b, "u_ac", { on: 1 }).e, "E_LEVEL");
    sql(`update oyun.players set lv = 20 where id = ${lit(b.id)}; update oyun.players set lv = 3 where id in (${lit(d.id)}, ${lit(c.id)})`);
    assert.equal(bir(d, "u_iste", { id, who: b.id, rol: "cirak" }).e, "E_FRIEND");
    assert.equal(bir(b, "u_ac", { on: 1 }).mopen, true);
    assert.equal(bir(d, "u_ara").list[0].name, "Bora");
    bir(d, "durum", { d: { [day(0)]: 2 } });
    assert.equal(bir(d, "u_iste", { id, who: b.id, rol: "cirak" }).us[0].st, 0);
    assert.equal(bir(d, "u_cevap", { id, ok: 1 }).e, "E_GONE");
    assert.equal(bir(b, "u_cevap", { id, ok: 1 }).us[0].st, 1);
    assert.equal(bir(d, "durum", { d: { [day(0)]: 8 } }).us[0].q, 6);
    assert.equal(bir(b, "u_yard", { id: randomUUID(), bag }).us[0].help, false);
    assert.equal(bir(b, "u_yard", { id: randomUUID(), bag }).e, "E_TODAY");
    assert.equal(d.kutu().length, 2);
    sql(`update oyun.bonds set d0 = d0 - 5; insert into oyun.days select ${lit(d.id)}, oyun.gun() - n, 15 from generate_series(1, 4) n`);
    assert.equal(bir(b, "durum").us[0].st, 2);
  });
  assert.match(call("select to_jsonb(g) from oyun.guilds g").e, /permission denied/);
});
