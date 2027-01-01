// Oyun ile iOS arasındaki köprü. Oyunun kendi kodu (oyun/index.html) değiştirilmez.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Preferences } from "@capacitor/preferences";
import { Share } from "@capacitor/share";
import { SplashScreen } from "@capacitor/splash-screen";
import { askLogin, openStart } from "./giris.js";
import { deleteAccount, errorText, hasServer, isSignedIn, newIdentity, updateAccount, upload } from "./hesap.js";
import { cloudPlan, dueNotifications, gameLanguage, hapticPlan, liveTimer, parseSave } from "./logic.js";

const SAVE_KEY = "gorev-diyari-v1"; // Oyundaki KEY ile aynı olmalı.
// scripts/build.js bu dosyayı iki kez paketler: Türkçe ve sözlükten çevrilmiş İngilizce.
const DIL = "tr";
const isNative = Capacitor.isNativePlatform();
const report = (where) => (error) => console.error("[native] " + where, error);

/* ---- Kayıt: localStorage'a her yazma iOS'un kalıcı deposuna da kopyalanır ---- */
const rawSetItem = Storage.prototype.setItem;
let pendingSave = null;
let mirrorTimer = 0;
let savesLocked = false; // Yedek yüklenirken oyunun eski kaydı üstüne yazmasını önler.

function flushMirror() {
  clearTimeout(mirrorTimer);
  mirrorTimer = 0;
  if (pendingSave === null) return Promise.resolve();
  const value = pendingSave;
  pendingSave = null;
  return Preferences.set({ key: SAVE_KEY, value }).catch((error) => {
    if (pendingSave === null) pendingSave = value;
    report("kayıt kopyalanamadı")(error);
  });
}

Storage.prototype.setItem = function (key, value) {
  if (this === window.localStorage && key === SAVE_KEY) {
    if (savesLocked) return;
    pendingSave = String(value);
    if (!mirrorTimer) mirrorTimer = setTimeout(flushMirror, 1000);
    planSoon();
    uploadSoon();
  }
  rawSetItem.call(this, key, value);
};

async function restoreSave() {
  if (parseSave(localStorage.getItem(SAVE_KEY))) return;
  const { value } = await Preferences.get({ key: SAVE_KEY });
  if (parseSave(value)) rawSetItem.call(localStorage, SAVE_KEY, value);
}

/* ---- Oyuncu hesabı: kayıt hesaba düzenli yedeklenir. Giriş ekranı native/giris.js, sunucu dili native/hesap.js ---- */
const UPLOAD_WAIT = 120000;
let uploadTimer = 0;
let uploading = null;
let kicked = false;

function uploadSoon() {
  if (!uploadTimer && !kicked && isSignedIn(window.data))
    uploadTimer = setTimeout(() => uploadNow().catch(report("hesap yedeği")), UPLOAD_WAIT);
}

async function uploadNow() {
  clearTimeout(uploadTimer);
  uploadTimer = 0;
  if (uploading) await uploading.catch(() => {});
  if (savesLocked || kicked || !isSignedIn(window.data)) return;
  uploading = upload(window.data);
  try {
    const ver = await uploading;
    if (ver && !savesLocked) { window.data.onl.sv = ver; window.save(); }
  } catch (error) {
    if (error.code === "E_KEY" || error.code === "E_OLD" || error.code === "E_NEW") return kickOut();
    throw error;
  } finally { uploading = null; }
}

// Hesaba başka telefondan girildi. Giriş ekranı açılışta gelir, oyuncu isterse hemen gider.
function kickOut() {
  kicked = true;
  window.data.onl.out = 1;
  window.save();
  showKicked();
}

function showKicked() {
  // Savaşın ya da eğitimin ortasında pencere açılmaz.
  if (window.battle || document.getElementById("tut")) return setTimeout(showKicked, 3000);
  const box = window.sheet("🔑", "Hesabına başka bir cihazdan girildi", "Bu telefondaki ilerleme artık hesabına yedeklenmiyor. Burada oynamak için yeniden giriş yap.");
  box.bx.append(sheetButton("Giriş yap", true, openLogin), sheetButton("Sonra", false, box.cl));
}

// Giriş ekranı oyundan önce çalışır, bu yüzden sayfa yeniden açılır.
async function openLogin() {
  window.save();
  await flushMirror();
  location.reload();
}

function sheetButton(label, primary, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = primary ? "btn p big" : "btn big";
  button.textContent = label;
  button.addEventListener("click", action);
  return button;
}

/** Küçük form penceresi. action hata verirse pencerede yazar, vermezse pencere kapanır. */
function accountForm(icon, title, text, fields, label, action) {
  const box = window.sheet(icon, title, text);
  const form = document.createElement("form"), error = document.createElement("p"), go = sheetButton(label, true, () => {});
  form.className = "hsf";
  form.noValidate = true;
  error.setAttribute("role", "alert");
  go.type = "submit";
  const inputs = fields.map(([type, name, complete]) => {
    const input = document.createElement("input");
    Object.assign(input, { type, placeholder: name, autocomplete: complete, autocapitalize: "none" });
    input.setAttribute("aria-label", name);
    return input;
  });
  form.append(...inputs, error, go, sheetButton("Vazgeç", false, box.cl));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (go.disabled) return;
    go.disabled = true;
    error.textContent = "";
    try {
      await action(...inputs.map((i) => i.value));
      document.activeElement?.blur();
      box.cl();
    } catch (problem) { error.textContent = errorText(problem); }
    go.disabled = false;
  });
  box.bx.append(form);
}

async function changeAccount(values, message) {
  const { m } = await updateAccount(window.data.onl, values);
  window.data.onl.mail = m;
  window.save();
  window.drawView();
  window.toast(message);
}

async function signOut() {
  try { await uploadNow(); } catch (error) { return window.toast("Çıkış için internet gerekli, yoksa son ilerlemen kaybolur"); }
  if (!kicked) await resetGame();
}

function accountSheet() {
  const { acc, mail } = window.data.onl;
  const box = window.sheet("👤", acc, "E-posta: " + mail + ". Kaydın hesabına birkaç dakikada bir yedeklenir. Aynı anda tek cihazda oynanır.");
  const add = (label, action) => box.bx.append(sheetButton(label, false, () => { box.cl(); action(); }));
  add("✉️ E-postayı değiştir", () => accountForm("✉️", "E-postayı değiştir", "Şifreni unutursan kod bu adrese gelir.",
    [["email", "Yeni e-posta", "email"], ["password", "Şifren", "current-password"]], "Kaydet", (m, s) => changeAccount({ m, s }, "✉️ E-postan değişti")));
  add("🔒 Şifreyi değiştir", () => accountForm("🔒", "Şifreyi değiştir", "Yeni şifre en az 8 karakter olmalı.",
    [["password", "Şimdiki şifren", "current-password"], ["password", "Yeni şifre", "new-password"]], "Kaydet", (s, ns) => changeAccount({ s, ns }, "🔒 Şifren değişti")));
  add("🚪 Çıkış yap", () => {
    const ask = window.sheet("🚪", "Çıkış yapılsın mı?", "Kaydın hesabında kalır. Yeniden girince kaldığın yerden devam edersin.");
    ask.bx.append(sheetButton("Çıkış yap", true, () => { ask.cl(); signOut(); }), sheetButton("Vazgeç", false, ask.cl));
  });
  add("🗑️ Hesabı sil", () => accountForm("🗑️", "Hesabı sil", "Hesabın, sunucudaki kaydın ve online bilgilerin kalıcı silinir. Pazardaki eşyaların geri gelmez, önce onları geri al. Bu telefondaki oyunun silinmez.",
    [["password", "Şifren", "current-password"]], "Kalıcı olarak sil", async (pass) => {
      await deleteAccount(window.data.onl, pass);
      window.data.onl = newIdentity();
      window.save();
      window.drawView();
      window.toast("Hesabın silindi");
    }));
  add("Kapat", () => {});
}

function accountRow() {
  const signed = isSignedIn(window.data);
  const account = signed ? row("👤", "Hesabın: " + window.data.onl.acc, "E-posta, şifre, çıkış ve hesap silme.")
    : row("👤", "Giriş yap ya da hesap oluştur", "Kaydın hesabına yedeklenir, başka telefonda da devam edersin.");
  account.button.addEventListener("click", signed ? accountSheet : openLogin);
  return account.button;
}

// Dışarıdan gelen kayıt (yedek, iCloud) açık hesabın kimliğini değiştirmez.
function keepAccount(text) {
  const onl = window.data?.onl;
  return isSignedIn(window.data) ? JSON.stringify({ ...parseSave(text), onl }) : text;
}

/* ---- Titreşim: iOS'ta navigator.vibrate yok ---- */
const IMPACT = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy };
function installHaptics() {
  Object.defineProperty(navigator, "vibrate", {
    configurable: true,
    value(pattern) {
      for (const { at, style } of hapticPlan(pattern))
        setTimeout(() => Haptics.impact({ style: IMPACT[style] }).catch(report("titreşim")), at);
      return true;
    },
  });
}

/* ---- Bildirimler: iOS arka planda oyunu hemen durdurur ve o an yapılan planlama yarım kalabilir.
   Bu yüzden bitiş saatleri oyun açıkken, her kayıttan sonra planlanır. Oyun açıkken gelen bildirim
   ekranda çıkmaz (capacitor.config.json, presentationOptions), oyun kendi mesajını gösterir. ---- */
let permission = "default";
const toWebPermission = (display) =>
  display === "granted" ? "granted" : display === "denied" ? "denied" : "default";

async function installNotifications() {
  // Oyun açıkken kendi ekran mesajını zaten gösterir; burada yalnızca izin akışı karşılanır.
  function NativeNotification() {}
  Object.defineProperty(NativeNotification, "permission", { get: () => permission });
  NativeNotification.requestPermission = async () => {
    const { display } = await LocalNotifications.requestPermissions();
    permission = toWebPermission(display);
    planNotifications();
    return permission;
  };
  window.Notification = NativeNotification;
  await readPermission();
}

async function readPermission() {
  const { display } = await LocalNotifications.checkPermissions();
  permission = toWebPermission(display);
}

// Planlamalar birbirini geçmesin diye sıraya alınır.
let notifyQueue = Promise.resolve();
const queueNotify = (job) => (notifyQueue = notifyQueue.then(job).catch(report("bildirim")));

let planTimer = 0;
let lastPlan = ""; // Son planlanan liste. Değişmediyse iOS'a yeniden gönderilmez.
function planSoon() {
  if (!isNative) return;
  clearTimeout(planTimer);
  planTimer = setTimeout(() => { planNotifications(); syncDevice(); syncLive(); cloudSoon(); }, 300);
}

function planNotifications() {
  clearTimeout(planTimer);
  return queueNotify(async () => {
    if (permission !== "granted" || !window.data) return;
    const now = Date.now();
    const list = dueNotifications(window.data, now, window.reminderPlan(now));
    const plan = JSON.stringify(list);
    if (plan === lastPlan) return;
    lastPlan = "";
    // Aynı id yeniden planlanınca eskisinin yerine geçer, yalnızca artanlar iptal edilir.
    if (list.length)
      await LocalNotifications.schedule({
        notifications: list.map(({ id, title, body, at }) => ({
          id, title, body, sound: "default", schedule: { at: new Date(at) },
        })),
      });
    const { notifications } = await LocalNotifications.getPending();
    const extra = notifications.filter(({ id }) => id > list.length).map(({ id }) => ({ id }));
    if (extra.length) await LocalNotifications.cancel({ notifications: extra });
    lastPlan = plan;
  });
}

/* ---- Ana ekran bileşeni, Apple Watch ve Game Center: ios/App/App/DevicePlugin.swift ---- */
const Device = registerPlugin("Device");
let lastState = "";
let lastScores = "";
function syncDevice() {
  if (!window.data || !window.deviceState) return;
  const json = JSON.stringify(window.deviceState());
  if (json !== lastState) {
    lastState = json;
    Device.sync({ json }).catch(report("bileşen"));
  }
  if (!window.data.gc) return; // Oyuncu sıralamayı hiç açmadı.
  const scores = window.gcScores();
  if (JSON.stringify(scores) === lastScores) return;
  lastScores = JSON.stringify(scores);
  Device.submitScores({ scores }).catch(report("sıralama"));
}

async function takeWatchMarks() {
  const { marks } = await Device.takeMarks();
  if (marks.length) window.watchMarks(marks);
}

/* ---- Kilit ekranında canlı sayaç: ios/App/App/LivePlugin.swift ---- */
const Live = registerPlugin("Live");
let lastLive = null;
function syncLive() {
  if (!window.data) return;
  const timer = liveTimer(window.data, Date.now(), window.JOBS);
  const key = timer ? timer.key + "-" + timer.end + DIL : "";
  if (key === lastLive) return;
  lastLive = key;
  (timer ? Live.show({ ...timer, game: "Görev Diyarı", over: "Bitti" }) : Live.hide()).catch(report("sayaç"));
}

/* ---- iCloud kopyası: ios/App/App/CloudPlugin.swift. Kopya başka bir telefonunsa oyuncuya sorulmadan üstüne yazılmaz ---- */
const Cloud = registerPlugin("Cloud");
const DEVICE_KEY = "gorev-diyari-cihaz";
const CLOUD_WAIT = 60000;
let cloudTimer = 0;
let cloudDevice = "";
let cloudState = { ready: false, info: null, ask: false };
let cloudAsked = false;

const readInfo = (text) => { try { return JSON.parse(text) || null; } catch { return null; } };

async function installCloud() {
  let { value } = await Preferences.get({ key: DEVICE_KEY });
  if (!value) {
    value = crypto.randomUUID();
    await Preferences.set({ key: DEVICE_KEY, value });
  }
  cloudDevice = value;
  await Cloud.addListener("cloud", () => cloudSync().catch(report("iCloud")));
  await cloudSync();
}

function cloudSoon() {
  if (!cloudDevice || cloudTimer) return;
  cloudTimer = setTimeout(() => { cloudTimer = 0; cloudSync().catch(report("iCloud")); }, CLOUD_WAIT);
}

// Kayıt değişti mi diye bakmak için kısa özet.
function checksum(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return text.length + "." + hash;
}

async function cloudSync(force = false) {
  if (!cloudDevice || savesLocked) return;
  const { ready, info: raw } = await Cloud.info();
  const info = readInfo(raw);
  cloudState = { ready, info, ask: false };
  const text = localStorage.getItem(SAVE_KEY);
  const data = parseSave(text);
  if (ready && data) {
    const mine = { dev: cloudDevice, xp: data.xp, sum: checksum(text) };
    const plan = force ? "write" : cloudPlan(info, mine);
    if (plan === "write") {
      const next = { ...mine, at: Date.now(), name: data.name || "" };
      await Cloud.write({ text, info: JSON.stringify(next) });
      cloudState.info = next;
    } else if (plan === "ask") {
      cloudState.ask = true;
      offerCloud(data);
    }
  }
}

const describe = (info) =>
  (info.name || "Kahraman") + ", seviye " + window.lvlInfo(info.xp).l + ", " +
  new Date(info.at).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

async function takeCloud() {
  try {
    const { text } = await Cloud.read();
    const data = parseSave(text);
    if (!data) throw new Error("kopya bozuk");
    // Kopyayı bu telefon devralır, yeniden sorulmasın.
    await Cloud.write({ text, info: JSON.stringify({ dev: cloudDevice, xp: data.xp, sum: checksum(text), at: Date.now(), name: data.name || "" }) });
    await importSave(text);
  } catch (error) {
    report("iCloud kopyası okunamadı")(error);
    window.toast("iCloud kopyası okunamadı, bu telefondaki kaydın duruyor");
  }
}

function cloudSheet() {
  const { info } = cloudState;
  if (!info || !window.sheet) return;
  const box = window.sheet("☁️", "iCloud'da bir kayıt var", describe(info) + ". Hangisiyle devam edelim? Seçmediğin kaydın yerine diğeri geçer.");
  const add = (label, primary, action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = primary ? "btn p big" : "btn big";
    button.textContent = label;
    button.addEventListener("click", () => { box.cl(); action(); });
    box.bx.append(button);
  };
  add("☁️ iCloud'daki kaydı yükle", true, takeCloud);
  add("📱 Bu telefondakiyle devam et", false, () => cloudSync(true).catch(report("iCloud")));
  add("Sonra karar veririm", false, () => {});
}

// Yalnızca bir kez ve yeni başlamış bir oyunda sorar. Diğer durumda iki kayda da dokunulmaz.
function offerCloud(data) {
  if (cloudAsked || data.xp > cloudState.info.xp / 2) return;
  cloudAsked = true;
  setTimeout(() => { if (cloudState.ask) cloudSheet(); }, 1200);
}

// Açılışta ve uygulamaya dönünce: izin iPhone Ayarlar'dan değişmiş olabilir.
function refreshNotifications() {
  queueNotify(async () => {
    await LocalNotifications.removeAllDeliveredNotifications();
    await readPermission();
  });
  planNotifications();
}

// Oyunun hazırladığı resmi (data:image/png;base64,...) paylaşım penceresiyle gönderir.
async function shareImage(dataUrl, name) {
  try {
    const { uri } = await Filesystem.writeFile({
      path: name, data: dataUrl.split(",")[1], directory: Directory.Cache,
    });
    await Share.share({ files: [uri] }).catch(report("paylaşım kapandı"));
  } catch (error) {
    report("resim yazılamadı")(error);
    window.toast("Kart hazırlanamadı");
  }
}

async function importSave(chosen) {
  const text = keepAccount(chosen);
  savesLocked = true;
  clearTimeout(mirrorTimer);
  pendingSave = null;
  const previous = localStorage.getItem(SAVE_KEY);
  try {
    rawSetItem.call(localStorage, SAVE_KEY, text);
    await Preferences.set({ key: SAVE_KEY, value: text });
    location.reload();
  } catch (error) {
    if (previous !== null) rawSetItem.call(localStorage, SAVE_KEY, previous);
    savesLocked = false;
    report("yedek yüklenemedi")(error);
    window.toast("Yedek yüklenemedi, eski kaydın duruyor");
  }
}

// Kaydı hem localStorage'dan hem iOS deposundan siler, yoksa açılışta eski kayıt geri gelir.
async function resetGame() {
  savesLocked = true;
  clearTimeout(mirrorTimer);
  pendingSave = null;
  try {
    await Preferences.remove({ key: SAVE_KEY });
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  } catch (error) {
    savesLocked = false;
    report("oyun sıfırlanamadı")(error);
    window.toast("Oyun sıfırlanamadı, kaydın duruyor");
  }
}

function row(icon, title, note) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ecob";
  const badge = document.createElement("span");
  badge.textContent = icon;
  const box = document.createElement("div");
  const heading = document.createElement("b");
  heading.textContent = title;
  const small = document.createElement("small");
  small.textContent = note;
  box.append(heading, small);
  button.append(badge, box);
  return { button, heading, small };
}

/* ---- Ayarlar'ın Hesap ekranı. iCloud kopyası arka planda kendiliğinden sürer ---- */
function extendSettings() {
  if (!window.EK) return report("Hesap ekranı eklenemedi")("EK");
  window.EK.view.hes = (view) => {
    view.append(window.phead("👤", "Hesap", "", "", ""));
    if (hasServer) view.append(accountRow());
    // Simge çizimlerinin lisansı (CC BY 3.0) adlarının anılmasını ister.
    const credit = document.createElement("small");
    credit.style.cssText = "display:block;margin:22px 4px 0;opacity:.6;line-height:1.4";
    credit.textContent = "Simge çizimleri: Lorc, Delapouite ve game-icons.net katkıcıları, CC BY 3.0 (creativecommons.org/licenses/by/3.0). Renklendirildi ve değiştirildi.";
    view.append(credit);
  };
}

/* ---- Açılış ---- */
function loadGame() {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = DIL === "en" ? "game.en.js" : "game.js";
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

// Çentik ve ana ekran çubuğunun ölçüsünü iOS'tan alır. Neden gerektiği native.css içinde yazar.
async function installInsets() {
  const { top, bottom } = await Device.insets();
  const root = document.documentElement;
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px)";
  document.body.append(probe);
  const web = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  root.style.setProperty("--ust", `${top}px`);
  root.style.setProperty("--alt", `${bottom}px`);
  const used = parseFloat(getComputedStyle(document.querySelector(".panel")).borderTopWidth) || 0;
  console.info(`olcu ios=${top}/${bottom} env=${web} panel=${used}`); // scripts/simulator-check.sh okur
  window.dispatchEvent(new Event("resize"));
}

const localSave = () => parseSave(localStorage.getItem(SAVE_KEY));
async function store(text) {
  rawSetItem.call(localStorage, SAVE_KEY, text);
  await Preferences.set({ key: SAVE_KEY, value: text });
}

/** Giriş ekranını gösterir, sonucu kayda yazar. Henüz kayıt yoksa oyuna eklenecek kimliği döner. */
async function enter(start) {
  const save = localSave();
  // Simülatör denemesi giriş ekranını bu ayarla atlar (scripts/simulator-check.sh).
  const { value: skip } = await Preferences.get({ key: "giris-atla" });
  if (skip === "1") return null;
  const { text, onl } = await askLogin(start, save);
  if (text) await store(text);
  else if (onl !== undefined && save) await store(JSON.stringify({ ...save, onl: onl || undefined }));
  else return onl || null;
  return null;
}

async function boot(start) {
  await restoreSave().catch(report("kayıt geri yüklenemedi"));
  // iOS deposundan geri gelen kayıt başka dildeyse sayfa o dilin paketiyle yeniden açılır.
  const wrongLanguage = () => gameLanguage(localStorage.getItem(SAVE_KEY), navigator.language) !== DIL;
  if (wrongLanguage()) return location.reload();
  start.progress(0.3);
  if (isNative) {
    installHaptics();
    installInsets().catch(report("ekran ölçüsü"));
    window.shareImage = shareImage;
    const steps = registerPlugin("Steps"); // ios/App/App/CapacitorView.swift
    window.readSteps = () => steps.today();
    window.shareText = (text) => Share.share({ text }).catch(report("paylaşım kapandı"));
    const agenda = registerPlugin("Agenda"); // ios/App/App/CalendarPlugin.swift
    window.readAgenda = () => agenda.events();
    window.openScores = () => Device.openScores({ scores: window.gcScores() });
    // iOS bildirim servisi yanıt vermezse oyun yine açılır. Geç gelen yanıt da izni günceller.
    await Promise.race([
      installNotifications().catch(report("bildirim izni okunamadı")),
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]);
  }
  start.progress(0.6);
  await start.atLeast(1500);
  const onl = await enter(start);
  if (wrongLanguage()) return location.reload(); // Hesaptaki kayıt başka dilde
  start.progress(0.85);
  await new Promise((done) => setTimeout(done, 60)); // Çubuk, oyun yüklenirken ekran durmadan önce çizilsin.
  await loadGame();
  if (onl) { window.data.onl = onl; window.save(); }
  start.progress(1);
  extendSettings();
  uploadSoon();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    flushMirror();
    uploadNow().catch(report("hesap yedeği"));
  });
  if (!isNative) return;
  refreshNotifications();
  await App.addListener("pause", () => {
    flushMirror();
    planNotifications();
    cloudSync().catch(report("iCloud"));
  });
  await App.addListener("resume", () => {
    refreshNotifications();
    installInsets().catch(report("ekran ölçüsü"));
    syncDevice();
    lastLive = null;
    syncLive();
    takeWatchMarks().catch(report("saat"));
  });
  syncDevice();
  syncLive();
  installCloud().catch(report("iCloud"));
  await Device.addListener("marks", () => takeWatchMarks().catch(report("saat")));
  await takeWatchMarks().catch(report("saat"));
}

const start = openStart();
// iOS'un açılış resmi, yükleme ekranı çizilir çizilmez kalkar.
if (isNative) requestAnimationFrame(() => requestAnimationFrame(() => SplashScreen.hide()));
boot(start).catch(report("açılış")).finally(() => start.close());
