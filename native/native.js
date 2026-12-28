// Oyun ile iOS arasındaki köprü. Oyunun kendi kodu (oyun/index.html) değiştirilmez.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Preferences } from "@capacitor/preferences";
import { Share } from "@capacitor/share";
import { SplashScreen } from "@capacitor/splash-screen";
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
  }
  rawSetItem.call(this, key, value);
};

async function restoreSave() {
  if (parseSave(localStorage.getItem(SAVE_KEY))) return;
  const { value } = await Preferences.get({ key: SAVE_KEY });
  if (parseSave(value)) rawSetItem.call(localStorage, SAVE_KEY, value);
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
let refreshCloudRow = () => {};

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
  refreshCloudRow();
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

// Kendiliğinden yalnızca bir kez ve yeni başlamış bir oyunda sorar. Diğer durumda Ayarlar'da bekler.
function offerCloud(data) {
  if (cloudAsked || data.xp > cloudState.info.xp / 2) return;
  cloudAsked = true;
  setTimeout(() => { if (cloudState.ask) cloudSheet(); }, 1200);
}

function cloudRow() {
  const cloud = row("☁️", "iCloud yedeği", "");
  refreshCloudRow = () => {
    const { ready, info, ask } = cloudState;
    cloud.small.textContent = !ready ? "Şu an kullanılamıyor. iPhone Ayarlar'da iCloud'un açık olduğundan emin ol."
      : ask ? "Başka bir kayıt bulundu: " + describe(info) + ". Seçmek için dokun."
      : info ? "Açık. Son kopya: " + describe(info) + ". Telefon değiştirince kaydın geri gelir."
      : "Oyun kaydın iCloud hesabına kendiliğinden kopyalanır.";
  };
  cloud.button.addEventListener("click", async () => {
    if (cloudState.ask) return cloudSheet();
    await cloudSync().catch(report("iCloud"));
    window.toast(cloudState.ready ? "☁️ Kaydın iCloud'a kopyalandı" : "iCloud şu an kullanılamıyor");
  });
  refreshCloudRow();
  return cloud;
}

// Açılışta ve uygulamaya dönünce: izin iPhone Ayarlar'dan değişmiş olabilir.
function refreshNotifications() {
  queueNotify(async () => {
    await LocalNotifications.removeAllDeliveredNotifications();
    await readPermission();
  });
  planNotifications();
}

/* ---- Ayarlar sayfasına kayıt yedeği bölümü ---- */
async function exportSave() {
  const text = localStorage.getItem(SAVE_KEY);
  if (!parseSave(text)) return window.toast("Yedeklenecek kayıt bulunamadı");
  const name = "gorev-diyari-yedek-" + window.today() + ".json";
  if (!isNative) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    link.download = name;
    link.click();
    return;
  }
  let uri;
  try {
    ({ uri } = await Filesystem.writeFile({
      path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8,
    }));
  } catch (error) {
    report("yedek yazılamadı")(error);
    return window.toast("Yedek dosyası oluşturulamadı");
  }
  // Paylaşım penceresini kapatmak da hata olarak döner, bu bir sorun değildir.
  await Share.share({ title: "Görev Diyarı yedeği", files: [uri] }).catch(report("paylaşım kapandı"));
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

async function importSave(text) {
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

function resetRow() {
  const title = "Oyunu sıfırla";
  const note = "Her şeyi siler ve oyunu ilk açılıştaki gibi baştan başlatır.";
  const reset = row("🗑️", title, note);
  let armed = 0;
  reset.button.addEventListener("click", () => {
    if (armed) return resetGame();
    reset.heading.textContent = "Onayla: her şeyi sil";
    reset.small.textContent = "Geri alınamaz. Kaydını saklamak istersen önce yukarıdan yedek al. Silmek için tekrar dokun.";
    armed = setTimeout(() => {
      armed = 0;
      reset.heading.textContent = title;
      reset.small.textContent = note;
    }, 6000);
  });
  return reset;
}

function backupSection(view) {
  const title = document.createElement("div");
  title.className = "sec2";
  title.textContent = "💾 Kayıt yedeği";
  const save = row("📤", "Yedek al", "Kaydını dosya olarak Dosyalar'a, e-postaya ya da başka bir cihaza gönderir.");
  const load = row("📥", "Yedekten yükle", "Daha önce aldığın yedek dosyasını seç.");
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.hidden = true;
  let chosen = null;
  save.button.addEventListener("click", exportSave);
  load.button.addEventListener("click", () => {
    if (chosen) return importSave(chosen);
    input.value = "";
    input.click();
  });
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    const text = await file.text();
    const data = parseSave(text);
    if (!data) return window.toast("Bu dosya bir Görev Diyarı yedeği değil");
    chosen = text;
    load.heading.textContent = "Onayla: " + (data.name || "Kahraman") + ", seviye " + window.lvlInfo(data.xp).l;
    load.small.textContent = "Şu anki ilerlemen silinir ve yerine bu yedek gelir. Yüklemek için tekrar dokun.";
  });
  const info = document.createElement("small");
  info.className = "yedek-bilgi";
  info.textContent = isNative
    ? "Uygulamayı silmeden ya da telefon değiştirmeden önce dosya yedeği almak en güvenlisidir."
    : "Uygulamayı silersen kayıt da silinir. Silmeden önce yedek al.";
  view.append(title, save.button, load.button, input, info, resetRow().button);
  if (isNative) title.after(cloudRow().button);
}

function extendSettings() {
  const drawSet = window.drawSet;
  if (typeof drawSet !== "function") return report("Ayarlar sayfası bulunamadı")("drawSet");
  window.drawSet = function (view) {
    drawSet(view);
    backupSection(view);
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

async function boot() {
  await restoreSave().catch(report("kayıt geri yüklenemedi"));
  // iOS deposundan geri gelen kayıt başka dildeyse sayfa o dilin paketiyle yeniden açılır.
  if (gameLanguage(localStorage.getItem(SAVE_KEY), navigator.language) !== DIL) return location.reload();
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
  await loadGame();
  extendSettings();
  document.addEventListener("visibilitychange", () => { if (document.hidden) flushMirror(); });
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

boot().catch(report("açılış")).finally(() => { if (isNative) SplashScreen.hide(); });
