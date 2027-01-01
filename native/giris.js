// Açılış: yükleme ekranı ve giriş ekranı. Oyundan önce çalışır, bu yüzden arkada hiçbir şey dönmez.
import { askCode, cleanName, errorText, hasServer, isSignedIn, keepLocal, login, pickSave, register, resetPassword, serverSave } from "./hesap.js";
import { makeMusic } from "./muzik.js";
import { makeScene } from "./sahne.js";

const DIL = "tr"; // scripts/dil.js İngilizce pakette değiştirir.
const MUTE_KEY = "gorev-diyari-giris-ses";
const TIPS = [
  "Her gün tek bir küçük görev bile serini korur.",
  "Görevini odak süresiyle bitir, ödülün tam gelsin.",
  "Arkadaşının onayladığı görev iki kat ödül verir.",
  "Zindana girmeden önce enerjine bak.",
  "Nadir malzemeler en güçlü setlerin anahtarıdır.",
  "Yoldaşın savaşta da yanında dövüşür.",
  "Pazarda tezgâh aç, fazlalıklarını altına çevir.",
  "Köyün büyüdükçe sana daha çok kazandırır.",
];

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const button = (cls, text, action) => {
  const b = el("button", cls, text);
  b.type = "button";
  if (action) b.addEventListener("click", action);
  return b;
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Yükleme ekranını kurar. progress(0-1) çubuğu ilerletir, close() ekranı eriterek kaldırır. */
export function openStart() {
  const started = performance.now();
  const box = el("div", "gac");
  const logo = el("h1", "gad", DIL === "en" ? "Realm of Duty" : "Görev Diyarı");
  const load = el("div", "gyk"), bar = el("div", "gcb"), fill = el("i"), tip = el("p", null, TIPS[Math.floor(Math.random() * TIPS.length)]);
  bar.append(fill);
  load.append(el("b", null, "Diyar hazırlanıyor"), bar, tip);
  load.setAttribute("role", "status");
  box.append(logo, load);
  const stopScene = makeScene(box);
  document.body.append(box);
  return {
    box, load,
    progress(part) { fill.style.transform = `scaleX(${part})`; },
    /** Yükleme ekranı göz kırpıp kaybolmasın diye en az bu kadar durur. */
    atLeast: (ms) => wait(Math.max(0, ms - (performance.now() - started))),
    close() {
      box.classList.add("bit");
      setTimeout(() => { stopScene(); box.remove(); }, 650);
    },
  };
}

/** Görünen alan klavyeyle küçülünce form klavyenin üstünde kalır. */
function followKeyboard(panel) {
  const view = window.visualViewport;
  if (!view) return () => {};
  const fit = () => panel.style.setProperty("--kl", Math.max(0, innerHeight - view.height - view.offsetTop) + "px");
  view.addEventListener("resize", fit);
  view.addEventListener("scroll", fit);
  return () => { view.removeEventListener("resize", fit); view.removeEventListener("scroll", fit); };
}

/**
 * Giriş ekranını gösterir, oyuncu girince ya da hesapsız devam edince biter.
 * save: telefondaki kayıt ya da null. Dönen: { text } yazılacak yeni kayıt, { onl } kayda eklenecek kimlik, {} hesapsız.
 */
export function askLogin(start, save) {
  if (!hasServer || isSignedIn(save)) return Promise.resolve({});
  return new Promise((done) => {
    const { box, load } = start;
    let soundOn = localStorage.getItem(MUTE_KEY) !== "0" && save?.snd?.mu !== 0;
    const music = makeMusic(soundOn);
    const sound = button("gss", "", () => { soundOn = !soundOn; localStorage.setItem(MUTE_KEY, soundOn ? "1" : "0"); music.set(soundOn); paint(); });
    const paint = () => { sound.textContent = soundOn ? "🔊" : "🔇"; sound.setAttribute("aria-label", soundOn ? "Müziği kapat" : "Müziği aç"); };
    paint();
    const panel = el("div", "gpn"), card = el("div", "gkt");
    panel.append(card);
    const stopKeyboard = followKeyboard(panel);
    load.hidden = true;
    box.classList.add("gir");
    box.append(panel, sound);

    const finish = (result) => {
      music.stop();
      stopKeyboard();
      document.activeElement?.blur();
      panel.remove(); sound.remove();
      box.classList.remove("gir");
      load.hidden = false;
      done(result);
    };

    let last = save?.onl?.acc || ""; // Ekranlar arasında taşınan kullanıcı adı ya da e-posta
    const field = (label, type, complete, value = "") => {
      const line = el("label", "gal"), input = el("input");
      line.append(el("span", null, label), input);
      input.type = type; input.autocomplete = complete; input.value = value;
      input.autocapitalize = "none"; input.spellcheck = false; input.required = true;
      input.setAttribute("autocorrect", "off");
      if (type === "password") {
        const eye = button("ggz", "👁️", () => { input.type = input.type === "password" ? "text" : "password"; eye.classList.toggle("on", input.type === "text"); });
        eye.setAttribute("aria-label", "Şifreyi göster ya da gizle");
        line.append(eye);
      }
      return { line, input };
    };
    /** Form kurar. action bir söz döner, hata olursa formun altında yazar. */
    const form = (fields, label, action, note) => {
      const f = el("form", "gfr"), err = el("p", "ghata"), go = el("button", "gbt", label);
      err.setAttribute("role", "alert");
      go.type = "submit";
      f.noValidate = true;
      f.append(...fields.map((x) => x.line), err, go);
      if (note) f.append(el("p", "gnot", note));
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (go.disabled) return;
        const empty = fields.find((x) => !x.input.value.trim());
        if (empty) { empty.input.focus(); err.textContent = "Boş alan kalmasın."; return; }
        go.disabled = true; go.classList.add("bkl"); err.textContent = "";
        try { await action(); } catch (error) {
          if (error.code === undefined) console.error("[native] giriş", error);
          err.textContent = errorText(error);
        }
        go.disabled = false; go.classList.remove("bkl");
      });
      return f;
    };
    const show = (...parts) => { card.replaceChildren(...parts); panel.scrollTop = 0; };
    const tabs = (now) => {
      const t = el("div", "gsek");
      for (const [id, label, open] of [["gir", "Giriş yap", signIn], ["ac", "Hesap oluştur", signUp]]) {
        const b = button(id === now ? "on" : "", label, open);
        b.setAttribute("aria-pressed", id === now);
        t.append(b);
      }
      return t;
    };
    const guest = () => button("gln", "Hesapsız devam et", () => finish(save?.onl?.out ? { onl: null } : {}));

    const entered = async (r) => {
      const plan = pickSave(save, r);
      if (plan === "server") return finish({ text: serverSave(r) });
      if (plan === "local") return finish({ onl: await keepLocal(save, r) });
      choose(r);
    };

    function signIn() {
      const name = field("Kullanıcı adı ya da e-posta", "text", "username", last), pass = field("Şifre", "password", "current-password");
      const f = form([name, pass], "Giriş yap", async () => { last = name.input.value; await entered(await login(last, pass.input.value)); });
      const forgot = button("gln", "Şifremi unuttum", () => { last = name.input.value; forgotten(); });
      show(...(save?.onl?.out ? [el("p", "gby", "Hesabına başka bir cihazdan girildi. Burada oynamak için yeniden giriş yap.")] : []), tabs("gir"), f, forgot, guest());
    }
    function signUp() {
      const name = field("Kullanıcı adı", "text", "username", last.includes("@") ? "" : last), mail = field("E-posta", "email", "email", last.includes("@") ? last : ""), pass = field("Şifre (en az 8 karakter)", "password", "new-password");
      name.input.maxLength = 20;
      name.input.addEventListener("change", () => { name.input.value = cleanName(name.input.value); });
      const f = form([name, mail, pass], "Hesap oluştur", async () => {
        last = name.input.value;
        finish({ onl: await register(save, { name: last, mail: mail.input.value, pass: pass.input.value }) });
      }, "Şifreni unutursan kod bu e-postaya gelir. Oyun kaydın, görevlerinle birlikte hesabında saklanır. Başka oyuncular e-postanı göremez.");
      show(tabs("ac"), ...(save ? [el("p", "gby", "Bu telefondaki ilerlemen hesabına bağlanır, hiçbir şey kaybolmaz.")] : []), f, guest());
    }
    function forgotten() {
      const name = field("Kullanıcı adı ya da e-posta", "text", "username", last);
      const f = form([name], "Sıfırlama kodu gönder", async () => { last = name.input.value; await askCode(last, DIL); newPassword(); });
      show(el("h2", null, "Şifremi unuttum"), el("p", "gac2", "Hesabının e-posta adresine 6 haneli bir kod göndeririz."), f, button("gln", "Girişe dön", signIn));
    }
    function newPassword() {
      const code = field("E-postadaki kod", "text", "one-time-code"), pass = field("Yeni şifre (en az 8 karakter)", "password", "new-password");
      code.input.inputMode = "numeric"; code.input.maxLength = 8;
      const f = form([code, pass], "Şifreyi yenile ve gir", async () => entered(await resetPassword(last, code.input.value, pass.input.value)));
      show(el("h2", null, "Yeni şifre"), el("p", "gac2", "Hesap varsa kod yola çıktı. Birkaç dakika sürebilir, gereksiz posta klasörüne de bak. Yeni kod bir dakika sonra istenebilir."), f, button("gln", "Kodu yeniden iste", forgotten), button("gln", "Girişe dön", signIn));
    }
    function choose(r) {
      const info = (name, xp, at) => (name || "Kahraman") + ", " + Math.round(xp).toLocaleString("tr-TR") + " XP" + (at ? ", " + new Date(at).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "");
      const err = el("p", "ghata");
      const pick = (title, text, action) => {
        const b = button("gsc", "", async () => {
          card.querySelectorAll("button").forEach((x) => { x.disabled = true; });
          try { finish(await action()); } catch (error) { err.textContent = errorText(error); card.querySelectorAll("button").forEach((x) => { x.disabled = false; }); }
        });
        b.append(el("b", null, title), el("small", null, text));
        return b;
      };
      show(el("h2", null, "Hangi kayıtla devam edelim?"), el("p", "gac2", "Seçmediğin kaydın yerine diğeri geçer."),
        pick("☁️ Hesabımdaki kayıt", info(r.name, r.xp, r.at), async () => ({ text: serverSave(r) })),
        pick("📱 Bu telefondaki kayıt", info(save.name, save.xp), async () => ({ onl: await keepLocal(save, r) })), err);
    }

    (save && !save.onl?.acc ? signUp : signIn)();
  });
}
