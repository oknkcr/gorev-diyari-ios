// Hesap kurallarının denemesi. sunucu.test.js gibi boş bir PostgreSQL ister, bütün hesapları siler:
//   DENEME_DB=postgres://... node --test test/hesap.test.js
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import test from "node:test";

const db = process.env.DENEME_DB;
const lit = (v) => "'" + (typeof v === "object" ? JSON.stringify(v) : String(v)).replaceAll("'", "''") + "'";
const sql = (text) => execFileSync("psql", [db, "-qAtX", "-v", "ON_ERROR_STOP=1", "-c", text], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const call = (text) => {
  try { return JSON.parse(sql("begin; set local role anon; " + text + "; commit")); }
  catch (error) { return { e: /ERROR:\s+(.*)/.exec(error.stderr)?.[1] ?? error.message }; }
};
const hesap = (tur, b) => call(`select oyun_hesap(${lit(tur)}, ${lit(b)}::jsonb)`);
const yeni = () => ({ id: randomUUID(), key: randomUUID() + randomUUID() });
const save = (xp) => JSON.stringify({ xp, gold: 5, name: "Ali" });
const join = (p, name) => call(`select oyun_yap(${lit(p.id)}, ${lit(p.key)}, ${lit(randomUUID())}, 'join', ${lit({ name })}::jsonb)`);
const sync = (p) => call(`select oyun_bak(${lit(p.id)}, ${lit(p.key)}, 'sync', '{}')`);
const kod = (u) => JSON.parse(sql(`select oyun_kod(${lit(u)})`));

test("hesap kuralları", { skip: !db && "DENEME_DB yok" }, async (t) => {
  sql("truncate oyun.players, oyun.accounts, oyun.tries cascade");
  const a = yeni(), s = "gizli sifre 1";
  const ac = (p, u, m, xp = 100) => hesap("ac", { ...p, u, m, s, v: save(xp), xp, name: "Ali", dev: "tel1" });

  await t.test("tablolar ve kod üretimi dışarıya kapalı", () => {
    assert.match(call("select to_jsonb(x) from oyun.accounts x").e, /permission denied/);
    assert.match(call("select oyun_kod('ali')").e, /permission denied/);
  });

  await t.test("hesap açma: kimlik korunur, aynı ad ve e-posta ikinci kez alınamaz", () => {
    join(a, "Ali");
    assert.equal(ac({ ...a, key: randomUUID() + randomUUID() }, "ali", "ali@ornek.com").e, "E_KEY", "başkasının kahramanına hesap açılamaz");
    const r = ac(a, " Ali.1 ", "Ali@Ornek.com"); assert.equal(r.ok, 1); assert.equal(r.u, "ali.1"); assert.equal(r.ver, 1);
    assert.ok(sync(a).inbox, "online kimlik aynı anahtarla çalışır");
    assert.equal(ac(a, "ali2", "x@ornek.com").e, "E_PID");
    assert.equal(ac(yeni(), "ali.1", "x@ornek.com").e, "E_UTAKEN");
    assert.equal(ac(yeni(), "veli", "ali@ornek.com").e, "E_MTAKEN");
    assert.equal(ac(yeni(), "a b", "x@ornek.com").e, "E_UNAME"); assert.equal(ac(yeni(), "veli", "x@").e, "E_MAIL");
    assert.equal(hesap("ac", { ...yeni(), u: "veli", m: "v@ornek.com", s: "kisa" }).e, "E_PASS");
    assert.ok(!sql("select pass || encode(key, 'hex') from oyun.accounts").includes(s));
  });

  const b = { id: a.id, key: randomUUID() + randomUUID() };
  await t.test("giriş: kayıt gelir, eski telefonun anahtarı düşer", () => {
    assert.equal(hesap("gir", { u: "ali.1", s: "yanlis sifre", key: b.key }).e, "E_LOGIN"); assert.equal(hesap("gir", { u: "yok", s, key: b.key }).e, "E_LOGIN");
    const r = hesap("gir", { u: "ALI@ornek.com", s, key: b.key }); assert.equal(r.pid, a.id); assert.equal(r.v, save(100)); assert.equal(r.xp, 100); assert.ok(r.at > 0);
    assert.equal(sync(a).e, "E_KEY"); assert.ok(sync(b).inbox);
    assert.equal(hesap("yaz", { ...a, v: save(1), xp: 1, ver: 9, dev: "tel1" }).e, "E_KEY");
  });

  await t.test("kayıt: eski sürüm yeniyi ezmez, aynı telefonun kaybolan cevabı sorun olmaz", () => {
    const yaz = (xp, ver, dev) => hesap("yaz", { ...b, v: save(xp), xp, name: "Ali", ver, dev });
    assert.equal(yaz(200, 1, "tel2").ver, 2); assert.equal(yaz(250, 1, "tel2").ver, 3, "cevabı kaybolan telefon");
    assert.deepEqual(yaz(5, 1, "tel1"), { e: "E_OLD", ver: 3 }); assert.equal(sql("select xp from oyun.accounts"), "250");
    assert.equal(hesap("yaz", { ...b, v: "bozuk", xp: 1, ver: 3, dev: "tel2" }).e, "E_NUM");
  });

  await t.test("şifre sıfırlama: kod bir kez ve 5 denemede geçer", () => {
    assert.deepEqual(kod("yok"), {});
    const k = kod("ali.1"); assert.equal(k.m, "ali@ornek.com"); assert.match(k.code, /^\d{6}$/); assert.deepEqual(kod("ali.1"), {}, "dakikada bir");
    const bad = k.code === "000000" ? "000001" : "000000", key = randomUUID() + randomUUID(), dene = (code, ns = "yeni sifre 2") => hesap("sifre", { u: "ali.1", code, s: ns, key });
    assert.equal(dene(k.code, "kisa").e, "E_PASS"); assert.equal(dene(bad).e, "E_CODE");
    assert.equal(dene(k.code).pid, a.id); b.key = key; assert.equal(dene(k.code).e, "E_CODE", "kod ikinci kez geçmez");
    assert.equal(hesap("gir", { u: "ali.1", s, key }).e, "E_LOGIN");
    sql("update oyun.accounts set code_at = now() - interval '2 minutes'"); const k2 = kod("ali@ornek.com");
    for (let i = 0; i < 5; i++) dene(k2.code === "000000" ? "000001" : "000000"); assert.equal(dene(k2.code).e, "E_CODE", "5 yanlıştan sonra doğru kod da geçmez");
    sql("update oyun.accounts set code_at = now() - interval '2 minutes', code_n = 5"); assert.deepEqual(kod("ali.1"), {}, "günde 5");
  });

  await t.test("e-posta ve şifre değişir, eski şifre ister", () => {
    assert.equal(hesap("guncelle", { ...b, s: "yanlis", m: "z@ornek.com" }).e, "E_LOGIN");
    assert.equal(hesap("guncelle", { ...b, s: "yeni sifre 2", m: "z@ornek.com", ns: s }).m, "z@ornek.com"); assert.equal(hesap("gir", { u: "z@ornek.com", s, key: b.key }).ok, 1);
  });

  await t.test("hesap bu telefondaki kahramana taşınır", () => {
    const c = yeni(); join(c, "Can"); const r = hesap("tasi", { ...b, pid: c.id, pkey: c.key, v: save(900), xp: 900, name: "Can", dev: "tel3" });
    assert.equal(r.pid, c.id); assert.equal(hesap("yaz", { ...b, v: save(1), xp: 1, ver: 99 }).e, "E_NEW"); const g = hesap("gir", { u: "ali.1", s, key: c.key }); assert.equal(g.pid, c.id); assert.equal(g.xp, 900); Object.assign(b, c);
  });

  await t.test("8 yanlış denemeden sonra 10 dakika kilitlenir", () => {
    for (let i = 0; i < 8; i++) hesap("gir", { u: "ali.1", s: "yanlis" + i, key: b.key });
    assert.equal(hesap("gir", { u: "ali.1", s, key: b.key }).e, "E_WAIT"); sql("update oyun.accounts set fail_at = now() - interval '11 minutes'"); assert.equal(hesap("gir", { u: "ali.1", s, key: b.key }).ok, 1);
  });

  await t.test("hesap silme şifre ister ve her şeyi siler", () => {
    const sil = (w) => call(`select oyun_hesap_sil(${lit(b.id)}, ${lit(b.key)}, ${lit(w)})`);
    assert.equal(sil("yanlis").e, "E_LOGIN"); assert.equal(sil(s).ok, 1); assert.equal(sync(b).e, "E_NEW"); assert.equal(hesap("gir", { u: "ali.1", s, key: b.key }).e, "E_LOGIN");
  });
});
