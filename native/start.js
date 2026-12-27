// Sayfadan önce çalışır: oyunun dilini seçip doğru paketi yükler. Kayıtta dil yoksa eski, Türkçe oyundur.
// Kayıt hiç yoksa telefonun dili sorulur: Türkçe değilse oyun İngilizce açılır.
import { gameLanguage } from "./logic.js";

let save = null;
try { save = localStorage.getItem("gorev-diyari-v1"); } catch { /* depo kapalıysa telefonun dili kullanılır */ }
const script = document.createElement("script");
script.src = gameLanguage(save, navigator.language) === "en" ? "native.en.js" : "native.js";
document.body.append(script);
