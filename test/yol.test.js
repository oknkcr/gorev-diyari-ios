// Sınıf yolları ve sınıf yeteneğinin (savaşçıda Öfke) ilk kitapla açılması. Oyun sayfasız açılır, çizim işlevleri boşaltılır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const page = await readFile(new URL("oyun/index.html", root), "utf8");
const files = (await readdir(new URL("oyun/ekler", root))).filter((f) => f.endsWith(".js")).sort();
const extras = await Promise.all(files.map((f) => readFile(new URL("oyun/ekler/" + f, root), "utf8")));
const game = page.match(/<script>([\s\S]*?)<\/script>/)[1].replace("/*EKLER*/", () => extras.join("\n"));
const blank = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : k === "length" ? 0 : blank), apply: () => blank, construct: () => blank, set: () => true });

function open(save) {
  const store = { "gorev-diyari-v1": JSON.stringify({ name: "Deneme", named: 1, tut: 2, krl: 1, xp: 5000, gold: 5000, owned: [], eq: {}, ...save }) };
  const context = vm.createContext({ console, document: blank, navigator: blank, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  Object.assign(context, { window: context, addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, setTimeout() {}, setInterval() {}, clearTimeout() {}, clearInterval() {}, matchMedia: () => blank, getComputedStyle: () => blank, innerWidth: 390, innerHeight: 844, performance, crypto, location: blank, Image: blank });
  try { vm.runInContext(game, context); } catch { /* çizim */ }
  vm.runInContext("var shown=[];sfx=draw=drawView=toast=function(){};rwShow=function(t,L){shown.push(L.map(function(x){return x.t}))};", context);
  return (code) => JSON.parse(vm.runInContext(`JSON.stringify((function(){${code}})())`, context) ?? "null");
}

test("Öfke ilk kitap okununca açılır ve ödülde bir kez görünür", () => {
  const run = open({});
  assert.equal(run("return clsSkOk()"), false);
  assert.equal(run("data.cls='sav';return clsSkOk()"), false);
  assert.deepEqual(run("giveBook(5);readBook(5);return [clsSkOk(),shown[0][0].indexOf(SKL.c_sav.n)]"), [true, 0]);
  assert.equal(run("giveBook(10);readBook(10);return shown[1].some(function(t){return t.indexOf(SKL.c_sav.n)===0})"), false);
});

test("kuraldan önce sınıf seçmiş oyuncu yeteneğini korur, yolunu bitiren kitapsız da kullanır", () => {
  assert.equal(open({ cls: "sav" })("return clsSkOk()"), true);
  assert.equal(open({ cls: "sav", osk: 0 })("return clsSkOk()"), false);
  assert.equal(open({ cls: "sav", osk: 0, yol: { sav: [5, 0, 0] }, ysk: { sav: 0 } })("return clsSkOk()"), true);
});

test("yol bağları iki komşu yolda 3. basamakta, taç 15 basamakta açılır ve güce eklenir", () => {
  const run = open({ cls: "sav" });
  const at = (d) => run(`data.yol={sav:${JSON.stringify(d)}};return yolBg('sav')`);
  assert.deepEqual(at([3, 2, 5]), [false, false, false]);
  assert.deepEqual(at([3, 3, 0]), [true, false, false]);
  assert.deepEqual(at([5, 5, 5]), [true, true, true]);
  for (const k of ["sav", "buy", "okc", "sif"])
    assert.ok(run(`data.cls='${k}';data.yol={};var a=cbStats();data.yol={${k}:[5,5,5]};var b=cbStats(),s=yolSum('${k}');return Object.keys(s).every(function(x){return s[x]>0&&Math.abs((b[x]||0)-(a[x]||0)-s[x])<.002})`), k);
});
