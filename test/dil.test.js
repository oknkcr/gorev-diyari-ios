import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { gameLanguage } from "../native/logic.js";
import { translate, units } from "../scripts/dil.js";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const slots = (text) => (text.match(/\{\d+\}/g) || []).sort().join();
const dictionary = JSON.parse(await read("oyun/dil/en.json"));
// İki dilde de aynı kalan ya da yalnızca geliştiricinin gördüğü metinler.
const SAME = new Set(["Türkçe", "SEVİYE", "yıl"]);

test("oyundaki her Türkçe metnin İngilizcesi var", async () => {
  const page = await read("oyun/index.html");
  const files = (await readdir(new URL("../oyun/ekler", import.meta.url))).filter((f) => f.endsWith(".js"));
  const source = [page.match(/<script>([\s\S]*)<\/script>/)[1], ...(await Promise.all(files.map((f) => read("oyun/ekler/" + f))))].join("\n");
  const missing = units(source).map((u) => u.key).filter((k) => /[çğıöşüÇĞİÖŞÜ]/.test(k) && !SAME.has(k) && !Object.hasOwn(dictionary, k));
  assert.deepEqual([...new Set(missing)], [], "oyun/dil/en.json dosyasına ekle");
});

test("çeviriler aynı yer tutucuları taşır", () => {
  for (const [key, text] of Object.entries(dictionary)) assert.equal(slots(text), slots(key), key);
});

test("translate yer tutucuların sırasını değiştirebilir ve kalanı korur", () => {
  const out = translate('f("Bugün "+(a+1)+" görev, "+b,{gün:1},x+1+"%")', { "Bugün {0} görev, {1}": "{1}: {0} quests", gün: "day", "{0}%": "%{0}" });
  assert.equal(out, 'f((""+(b)+": "+(a+1)+" quests"),{gün:1},("%"+(x+1)))');
});

test("gameLanguage eski kaydı Türkçe açar, yeni oyuncuda telefonun diline bakar", () => {
  const save = { xp: 1, gold: 1, quests: [], owned: [], eq: {} };
  assert.equal(gameLanguage(JSON.stringify(save), "en-US"), "tr");
  assert.equal(gameLanguage(JSON.stringify({ ...save, dil: "en" }), "tr-TR"), "en");
  assert.equal(gameLanguage(null, "tr-TR"), "tr");
  assert.equal(gameLanguage(null, "de-DE"), "en");
});
