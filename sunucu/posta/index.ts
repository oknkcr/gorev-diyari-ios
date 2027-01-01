// Şifre sıfırlama e-postası. Supabase'de "posta" adıyla çalışır, telefon {u: kullanıcı adı ya da e-posta, dil} gönderir.
// Kodu sunucu/05-hesap.sql içindeki oyun_kod üretir. Kod telefona asla dönmez, yalnızca hesabın e-postasına gider.
// Gereken gizli değerler (Supabase > Edge Functions > Secrets): POSTA_ADRES (Gmail adresi) ve POSTA_SIFRE (Google uygulama şifresi).
import nodemailer from "npm:nodemailer@7.0.10";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "apikey, content-type, authorization",
  "Content-Type": "application/json",
};
const reply = (body: unknown) => new Response(JSON.stringify(body), { headers });

const TEXT = {
  tr: {
    subject: (c: string) => `Görev Diyarı şifre kodun: ${c}`,
    hello: (u: string) => `Merhaba ${u},`,
    body: "Görev Diyarı şifreni yenilemek için bu kodu oyuna yaz:",
    end: "Kod 20 dakika geçerli. Bunu sen istemediysen bir şey yapmana gerek yok, şifren değişmedi.",
  },
  en: {
    subject: (c: string) => `Your Realm of Duty password code: ${c}`,
    hello: (u: string) => `Hello ${u},`,
    body: "Type this code in the game to set a new Realm of Duty password:",
    end: "The code is valid for 20 minutes. If you did not ask for it, you can ignore this email. Your password has not changed.",
  },
};

async function makeCode(u: string, ip: string) {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/rest/v1/rpc/oyun_kod", {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ u, ip }),
  });
  if (!r.ok) throw new Error("oyun_kod " + r.status);
  return await r.json();
}

async function send(address: string, pass: string, q: { m: string; u: string; code: string }, dil: "tr" | "en") {
  const t = TEXT[dil];
  const mail = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: address, pass } });
  await mail.sendMail({
    from: { name: dil === "en" ? "Realm of Duty" : "Görev Diyarı", address },
    to: q.m,
    subject: t.subject(q.code),
    text: `${t.hello(q.u)}\n\n${t.body}\n\n${q.code}\n\n${t.end}`,
    // q.u yalnızca harf, rakam, nokta ve alt çizgi içerir (05-hesap.sql), bu yüzden kaçış gerekmez.
    html: `<div style="background:#1d1233;padding:32px 16px;font-family:Georgia,serif;color:#f6ecd2;text-align:center">
<p style="font-size:17px">${t.hello(q.u)}</p><p style="font-size:16px">${t.body}</p>
<p style="font-size:36px;letter-spacing:10px;color:#ffd873;margin:24px 0"><b>${q.code}</b></p><p style="font-size:13px;color:#b9a9d8">${t.end}</p></div>`,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return new Response("", { status: 405, headers });
  const address = Deno.env.get("POSTA_ADRES")?.trim(), pass = Deno.env.get("POSTA_SIFRE")?.replace(/\s/g, "");
  if (!address || !pass) return reply({ e: "E_POSTA" });
  let u = "", dil: "tr" | "en" = "tr";
  try {
    const b = await req.json();
    u = String(b.u ?? "").slice(0, 120);
    if (b.dil === "en") dil = "en";
  } catch { return reply({ e: "E_NUM" }); }
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  try {
    const q = await makeCode(u, ip);
    if (q.e) return reply({ e: q.e });
    // Hesap olsa da olmasa da cevap aynıdır ve gönderim beklenmez, böylece kimin üye olduğu anlaşılmaz.
    // @ts-ignore EdgeRuntime Supabase'de tanımlıdır
    if (q.m) EdgeRuntime.waitUntil(send(address, pass, q, dil).catch((e) => console.error("e-posta gönderilemedi:", e?.code ?? "", e?.responseCode ?? "")));
    return reply({ ok: 1 });
  } catch (e) {
    console.error(String(e));
    return reply({ e: "E_SERVER" });
  }
});
