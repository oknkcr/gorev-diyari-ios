// Cihaz gerektirmeyen saf mantık. test/logic.test.js ile sınanır.
const HOUR = 3600000;
const ENERGY_MAX = 10; // Oyundaki enTimer ile aynı.
const ENERGY_STEP = HOUR / 2; // Binek ya da yoldaş hızlandırıyorsa oyun data.enS yazar.

export function parseSave(text) {
  if (!text) return null;
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  const plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  if (!plain(data) || !Number.isFinite(data.xp) || !Number.isFinite(data.gold)) return null;
  if (!Array.isArray(data.quests) || !Array.isArray(data.owned) || !plain(data.eq)) return null;
  return data;
}

// navigator.vibrate deseni [titre, bekle, titre, ...] -> zamanlanmış dokunuşlar
export function hapticPlan(pattern) {
  const list = Array.isArray(pattern) ? pattern : [pattern];
  const plan = [];
  let at = 0;
  list.forEach((ms, i) => {
    if (i % 2 === 0 && ms > 0) plan.push({ at, style: ms <= 12 ? "light" : ms <= 30 ? "medium" : "heavy" });
    at += ms;
  });
  return plan;
}

// reminders: oyundaki reminderPlan() çıktısı
export function dueNotifications(data, now, reminders = []) {
  const list = [];
  const add = (title, body, at) => { if (at > now) list.push({ id: list.length + 1, title, body, at }); };
  const work = data.work;
  if (work) add("✅ İşin bitti", "Topladığın malzemeler seni bekliyor.", work.t0 + work.h * (work.hm || HOUR));
  if (data.foc) add("🎯 Odak süren doldu", "Kahramanın ödülünle seni bekliyor.", data.foc.t0 + data.foc.m * 60000);
  for (const egg of data.eggs || [])
    if (!egg.nt) add("🐣 Yumurtan çatlamaya hazır", "Yeni yoldaşın seni bekliyor.", egg.end);
  if (data.en < ENERGY_MAX && data.enT)
    add("🔋 Enerjin doldu", "Zindana girmeye hazırsın.", data.enT + (ENERGY_MAX - data.en) * (data.enS || ENERGY_STEP));
  for (const { title, body, at } of reminders) add(title, body, at);
  return list;
}
