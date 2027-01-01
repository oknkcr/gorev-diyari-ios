// Oyuncu hesabı: sunucu/05-hesap.sql ile konuşur. Hesap bilgisi kayıtta, data.onl içinde durur:
//   id, key: oyuncunun sunucudaki kimliği (15-online.js de bunu kullanır), acc: kullanıcı adı, mail: e-posta,
//   sv: sunucudaki kaydın bu telefonun bildiği sürümü, out: hesaba başka telefondan girildi.
import { parseSave } from "./logic.js";

/* global SUNUCU */ // scripts/build.js yazar: {u: adres, k: herkese açık anahtar}
export const hasServer = !!SUNUCU.u;

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const newIdentity = () => ({ id: crypto.randomUUID(), key: hex(32), pend: [], got: [] });

/** Hata kodu taşıyan hata. Kod boşsa sunucuya ulaşılamamıştır. */
export class AccountError extends Error {
  constructor(code) { super(code || "bağlantı yok"); this.code = code; }
}

async function post(path, body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
  let answer, ok;
  try {
    const r = await fetch(SUNUCU.u + path, {
      method: "POST", headers: { apikey: SUNUCU.k, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: stop.signal,
    });
    ok = r.ok;
    answer = await r.json();
  } catch { throw new AccountError(""); } finally { clearTimeout(timer); }
  const code = answer?.e || (ok ? "" : /^E_[A-Z]+$/.test(answer?.message) ? answer.message : "E_SERVER");
  if (code) throw new AccountError(code);
  return answer;
}
const rpc = (tur, b) => post("/rest/v1/rpc/oyun_hesap", { tur, b });

/** Kullanıcı adı Türkçe harfle ya da büyük harfle yazılsa da aynı hesabı bulur. */
export function cleanName(text) {
  const t = text.trim();
  if (t.includes("@")) return t.toLowerCase();
  return t.replace(/[İIı]/g, "i").toLowerCase().replace(/[çğöşü]/g, (c) => "cgosu"["çğöşü".indexOf(c)]);
}

// Bu telefonun adı. Kaydın içinde değildir, iCloud kopyasıyla başka telefona geçmez.
function device() {
  const KEY = "gorev-diyari-tel";
  let id = localStorage.getItem(KEY);
  if (!id) localStorage.setItem(KEY, (id = hex(12)));
  return id;
}

/** Sunucuya gidecek kayıt: anahtar ve hesap bilgisi çıkarılır. */
export function packSave(data) {
  const { key, acc, mail, sv, out, ...onl } = data.onl || {};
  return JSON.stringify({ ...data, onl });
}
const parcel = (data) => ({ v: packSave(data), xp: Math.max(0, Math.round(data.xp)), name: data.name || "", dev: device() });

export const isSignedIn = (data) => !!(data?.onl?.acc && !data.onl.out);
/** Oynanmış bir kayıt mı, yoksa az önce açılmış boş oyun mu? */
const isPlayed = (data) => !!data && (data.xp > 0 || data.owned.length > 0);

/** Hesap açar. data yoksa (ilk açılış) kayıt sonra gider. Dönen: kayda yazılacak onl. */
export async function register(data, { name, mail, pass }) {
  let me = data?.onl?.id && !data.onl.out ? data.onl : newIdentity();
  const open = () => rpc("ac", { id: me.id, key: me.key, u: cleanName(name), m: mail.trim(), s: pass, ...(data && parcel({ ...data, onl: me })) });
  let r;
  try { r = await open(); } catch (error) {
    // Telefondaki online kimlik başka bir hesaba bağlıysa ya da tanınmıyorsa yenisiyle açılır.
    if (error.code !== "E_KEY" && error.code !== "E_PID") throw error;
    me = newIdentity();
    r = await open();
  }
  return { ...me, acc: r.u, mail: r.m, sv: r.ver, out: undefined };
}

/** Giriş cevabına göre ne yapılacağı: "server" hesaptaki kayıt, "local" telefondaki kayıt, "ask" oyuncu seçer. */
export function pickSave(local, r) {
  if (!r.v) return "local";
  if (!isPlayed(local)) return "server";
  const same = local.onl?.id === r.pid;
  if (same && local.onl.sv === r.ver) return "local";
  if (same && local.xp <= r.xp) return "server";
  return "ask";
}

const signIn = (tur, b) => { const key = hex(32); return rpc(tur, { ...b, key }).then((r) => ({ ...r, key })); };
export const login = (name, pass) => signIn("gir", { u: cleanName(name), s: pass });
export const resetPassword = (name, code, pass) => signIn("sifre", { u: cleanName(name), code: code.replace(/\D/g, ""), s: pass });
export const askCode = (name, dil) => post("/functions/v1/posta", { u: cleanName(name), dil });

const onlOf = (r, old) => ({ pend: [], got: [], ...old, id: r.pid, key: r.key, acc: r.u, mail: r.m, sv: r.ver, out: undefined });

/** Hesaptaki kaydı telefonda açılacak hâle getirir. */
export function serverSave(r) {
  const data = parseSave(r.v);
  if (!data) throw new AccountError("E_SAVE");
  return JSON.stringify({ ...data, onl: onlOf(r, data.onl) });
}

/** Telefondaki kayıtla devam eder. Kayıt başka bir kahramansa hesap ona bağlanır. */
export async function keepLocal(local, r) {
  if (!local || local.onl?.id === r.pid) return onlOf(r, local?.onl);
  let me = local.onl?.id && !local.onl.out ? local.onl : newIdentity();
  const move = () => rpc("tasi", { id: r.pid, key: r.key, pid: me.id, pkey: me.key, ...parcel({ ...local, onl: me }) });
  let m;
  try { m = await move(); } catch (error) {
    if (error.code !== "E_KEY" && error.code !== "E_PID") throw error;
    me = newIdentity();
    m = await move();
  }
  return { ...me, acc: r.u, mail: r.m, sv: m.ver, out: undefined };
}

let sent = "";
/** Oyun açıkken kaydı hesaba gönderir. Değişmediyse istek atmaz. */
export async function upload(data) {
  const { id, key, sv } = data.onl;
  const p = parcel(data);
  if (p.v === sent) return null;
  const { ver } = await rpc("yaz", { id, key, ver: sv || 0, ...p });
  sent = p.v;
  return ver;
}

export const updateAccount = ({ id, key }, b) => rpc("guncelle", { id, key, ...b });
export const deleteAccount = ({ id, key }, pass) => post("/rest/v1/rpc/oyun_hesap_sil", { p: id, k: key, s: pass });

const TEXT = {
  "": "Sunucuya ulaşılamadı. İnternetini kontrol edip yeniden dene.",
  E_LOGIN: "Kullanıcı adı ya da şifre yanlış.",
  E_WAIT: "Çok fazla deneme yapıldı. 10 dakika sonra yeniden dene.",
  E_UNAME: "Kullanıcı adı 3-20 karakter olmalı: harf, rakam, nokta ve alt çizgi.",
  E_UTAKEN: "Bu kullanıcı adı alınmış, başka bir ad dene.",
  E_MAIL: "E-posta adresini kontrol et.",
  E_MTAKEN: "Bu e-postayla açılmış bir hesap var. Giriş yap ya da şifreni sıfırla.",
  E_PASS: "Şifre en az 8 karakter olmalı.",
  E_CODE: "Kod yanlış ya da süresi dolmuş.",
  E_POSTA: "E-posta gönderimi henüz açılmadı. Daha sonra yeniden dene.",
  E_SAVE: "Hesaptaki kayıt okunamadı.",
  E_BIG: "Kayıt çok büyük, hesaba yedeklenemedi.",
};
export const errorText = (error) => TEXT[error?.code ?? "E"] ?? "Bir sorun çıktı, biraz sonra yeniden dene.";
