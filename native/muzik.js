// Giriş ekranının destansı müziği: native/giris.mp3, re minör, 16 ölçü. Parça scripts/giris-muzigi.html ile üretildi.
// Dosyanın başında ve sonunda döngünün yarım saniyelik devamı vardır, bu yüzden 0,3. saniyeden dönünce ek yeri duyulmaz.
const LENGTH = (60 / 92) * 4 * 16; // saniye
const FROM = 0.3;

async function loadMusic(c) {
  const r = await fetch("giris.mp3");
  return c.decodeAudioData(await r.arrayBuffer());
}

/** Müziği yönetir. iOS ses için bir dokunuş isterse ilk dokunuşta başlar. */
export function makeMusic(on) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return { set() {}, stop() {} };
  let c = null, gain = null, ended = false;
  const open = async () => {
    try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch { /* eski iOS */ }
    c = new Context();
    gain = c.createGain();
    gain.gain.value = 0;
    gain.connect(c.destination);
    const buffer = await loadMusic(c);
    if (ended) return;
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.loop = true; source.loopStart = FROM; source.loopEnd = FROM + LENGTH;
    source.connect(gain);
    source.start(0, FROM);
    gain.gain.setTargetAtTime(0.75, c.currentTime + 0.05, 0.5);
  };
  const wake = () => {
    if (ended || !on || document.hidden) return;
    if (!c) open().catch((e) => console.error("[native] müzik", e));
    if (c && c.state !== "running") c.resume().catch(() => {});
  };
  const sleep = () => { if (c && c.state === "running") c.suspend().catch(() => {}); };
  const visible = () => (document.hidden ? sleep() : wake());
  const events = ["pointerup", "touchend", "click"];
  events.forEach((e) => document.addEventListener(e, wake, true));
  document.addEventListener("visibilitychange", visible);
  wake();
  return {
    set(value) { on = value; if (on) wake(); else sleep(); },
    stop() {
      ended = true;
      events.forEach((e) => document.removeEventListener(e, wake, true));
      document.removeEventListener("visibilitychange", visible);
      if (!c) return;
      gain.gain.cancelScheduledValues(c.currentTime);
      gain.gain.setTargetAtTime(0, c.currentTime, 0.35);
      setTimeout(() => c.close().catch(() => {}), 1600);
    },
  };
}
