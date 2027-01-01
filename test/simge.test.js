// Oyundaki her emojinin native/simgeler.ttf içinde RPG çizimi olmalı. Eksik olan telefonun kendi emojisiyle görünür, oyun bozulmaz:
// bu yüzden eksikler yalnızca yazılır. Ekleme yolu: scripts/simgeler/liste.txt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const at = (path) => new URL("../" + path, import.meta.url);
const EMOJI = /[\u{1F000}-\u{1FAFF}]|[\u2300-\u2BFF]\uFE0F|[⚡⛺⭐⏳⛵⛲⛪⛄⛅☕⏰⌚⌛⛔⚓✨✅✋❓❔]/gu;
// Kullanılan karakterleri yazı tipinin cmap tablosundan (biçim 12) okur.
function covered(font) {
  const u16 = (o) => font.readUInt16BE(o), u32 = (o) => font.readUInt32BE(o), out = new Set();
  let cmap = 0;
  for (let i = 0; i < u16(4); i++) if (font.toString("latin1", 12 + i * 16, 16 + i * 16) === "cmap") cmap = u32(20 + i * 16);
  for (let i = 0; i < u16(cmap + 2); i++) {
    const t = cmap + u32(cmap + 8 + i * 8);
    if (u16(t) !== 12) continue;
    for (let g = 0; g < u32(t + 12); g++) for (let c = u32(t + 16 + g * 12); c <= u32(t + 20 + g * 12); c++) out.add(c);
  }
  return out;
}

test("simgelerin RPG çizimi var", async (t) => {
  const have = covered(await readFile(at("native/simgeler.ttf")));
  assert.ok(have.size > 400, "simge yazı tipi okunamadı");
  const files = (await readdir(at("oyun/ekler"))).map((f) => "oyun/ekler/" + f).concat("oyun/index.html");
  const text = (await Promise.all(files.map((f) => readFile(at(f), "utf8")))).join("");
  const missing = [...new Set(text.match(EMOJI))].filter((e) => !have.has(e.codePointAt(0)));
  if (missing.length) t.diagnostic("RPG çizimi olmayan simgeler: " + missing.join(" "));
});
