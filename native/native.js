// Oyun ile iOS arasındaki köprü. Oyunun kendi kodu (oyun/index.html) değiştirilmez.
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Preferences } from "@capacitor/preferences";
import { Share } from "@capacitor/share";
import { SplashScreen } from "@capacitor/splash-screen";
import { dueNotifications, hapticPlan, parseSave } from "./logic.js";

const SAVE_KEY = "gorev-diyari-v1"; // Oyundaki KEY ile aynı olmalı.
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

/* ---- Bildirimler: iOS arka planda oyunu durdurur, bu yüzden bitiş saatleri önceden planlanır ---- */
let permission = "default";
const toWebPermission = (display) =>
  display === "granted" ? "granted" : display === "denied" ? "denied" : "default";

async function installNotifications() {
  // Oyun açıkken kendi ekran mesajını zaten gösterir; burada yalnızca izin akışı karşılanır.
  function NativeNotification() {}
  Object.defineProperty(NativeNotification, "permission", { get: () => permission });
  NativeNotification.requestPermission = async () => {
    const { display } = await LocalNotifications.requestPermissions();
    return (permission = toWebPermission(display));
  };
  window.Notification = NativeNotification;
  const { display } = await LocalNotifications.checkPermissions();
  permission = toWebPermission(display);
}

// Hızlı aç-kapa sırasında planlama ve iptal birbirini geçmesin diye sıraya alınır.
let notifyQueue = Promise.resolve();
const queueNotify = (job) => (notifyQueue = notifyQueue.then(job).catch(report("bildirim")));

const scheduleNotifications = () =>
  queueNotify(async () => {
    await cancelPending();
    if (permission !== "granted" || !window.data) return;
    const list = dueNotifications(window.data, Date.now(), window.reminderPlan(Date.now()));
    if (list.length)
      await LocalNotifications.schedule({
        notifications: list.map(({ id, title, body, at }) => ({
          id, title, body, schedule: { at: new Date(at), allowWhileIdle: true },
        })),
      });
  });

async function cancelPending() {
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length)
    await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
}

const clearNotifications = () =>
  queueNotify(async () => {
    await cancelPending();
    await LocalNotifications.removeAllDeliveredNotifications();
  });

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
  info.textContent = "Uygulamayı silersen kayıt da silinir. Silmeden önce yedek al.";
  view.append(title, save.button, load.button, input, info);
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
    script.src = "game.js";
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

async function boot() {
  await restoreSave().catch(report("kayıt geri yüklenemedi"));
  if (isNative) {
    installHaptics();
    await installNotifications().catch(report("bildirim izni okunamadı"));
  }
  await loadGame();
  extendSettings();
  document.addEventListener("visibilitychange", () => { if (document.hidden) flushMirror(); });
  if (!isNative) return;
  clearNotifications();
  await App.addListener("pause", () => { flushMirror(); scheduleNotifications(); });
  await App.addListener("resume", clearNotifications);
}

boot().catch(report("açılış")).finally(() => { if (isNative) SplashScreen.hide(); });
