// Kuşanma kuralları: nadir setlerin tarifi, sınıf ve seviye şartı. Oyun listeleri sayfasız okunur.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const page = await readFile(new URL("oyun/index.html", root), "utf8");
const { readdir } = await import("node:fs/promises");
const files = (await readdir(new URL("oyun/ekler", root))).filter((f) => f.endsWith(".js")).sort();
const extras = await Promise.all(files.map((f) => readFile(new URL("oyun/ekler/" + f, root), "utf8")));
const game = page.match(/<script>([\s\S]*?)<\/script>/)[1].replace("/*EKLER*/", () => extras.join("\n"));
const blank = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : k === "length" ? 0 : blank), apply: () => blank, construct: () => blank, set: () => true });

/** Oyunu verilen kayıtla açar. Sayfa olmadığı için sondaki çizim hatası beklenir. */
function open(save) {
  const store = { "gorev-diyari-v1": save && JSON.stringify(save) };
  const context = vm.createContext({ console, document: blank, navigator: blank, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  Object.assign(context, { window: context, addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, setTimeout() {}, setInterval() {}, clearTimeout() {}, clearInterval() {}, matchMedia: () => blank, getComputedStyle: () => blank, innerWidth: 390, innerHeight: 844, performance, crypto, location: blank, Image: blank });
  try { vm.runInContext(game, context); } catch { /* çizim */ }
  return (code) => JSON.parse(vm.runInContext(`JSON.stringify(${code})`, context));
}
const xp = (level) => 50 * level * (level - 1);
const old = (more) => ({ name: "Deneme", named: 1, tut: 2, xp: xp(7), gold: 0, owned: ["w6", "zh", "a2", "w2", "h2", "c2"], eq: { weapon: "w6", helm: "zh", armor: "a2", cape: "c2" }, cls: "sav", ...more });

test("nadir setlerin tarifinde sıradan malzeme yok", () => {
  const run = open();
  assert.equal(run("IT.filter(function(i){return i.nr}).length"), 48);
  assert.deepEqual(run("IT.filter(function(i){return i.nr&&Object.keys(i.cr).some(function(k){return !MAT[k]||!MTR[k]})}).map(function(i){return i.id})"), []);
});

test("her sınıfın her nadirlikte silahı var ve her set en az bir sınıfça tamamlanabiliyor", () => {
  const run = open();
  assert.deepEqual(run("CLA.map(function(c){return [0,1,2,3,4].filter(function(r){return !IT.some(function(i){return i.s==='weapon'&&i.r===r&&i.cl&&i.cl.indexOf(c)>=0})})})"), [[], [], [], []]);
  assert.deepEqual(run("SETS.filter(function(S){return !CLA.some(function(c){var s={};S.it.map(B).forEach(function(i){if(!i.cl||i.cl.indexOf(c)>=0)s[i.s]=1});return Object.keys(s).length>=3})}).map(function(S){return S.id})"), []);
  assert.deepEqual(run("IT.filter(function(i){return i.s!=='pet'&&!(i.lv>=1)||i.s==='weapon'&&!i.cl&&i.id!=='lg5'}).map(function(i){return i.id})"), []);
});

test("eski kayıtta uymayan eşya çıkar, çantada kalır ve yerine uygun olan takılır", () => {
  const run = open(old());
  assert.deepEqual(run("[data.eq.weapon,data.eq.helm,data.eq.armor,data.eq.cape]"), ["w2", "h2", "a2", "c2"]);
  assert.deepEqual(run("data.owned"), old().owned);
  assert.equal(run("data.cfr"), 1);
});

test("sınıfa uygun silahı olmayana başlangıç silahı verilir, geçiş bir kez yapılır", () => {
  const run = open(old({ cls: "okc" }));
  assert.equal(run("data.eq.weapon"), "v2");
  const again = open(old({ krl: 1 }));
  assert.equal(again("data.eq.weapon"), "w6");
});

test("sınıf ve seviye şartı", () => {
  const no = (save, id) => open(old({ krl: 1, ...save }))(`itNo(B("${id}"))`) !== "";
  assert.equal(no({}, "w6"), true);
  assert.equal(no({ xp: xp(20) }, "v36"), false);
  assert.equal(no({ xp: xp(20) - 1 }, "v36"), true);
  assert.equal(no({ xp: xp(40), cls: "buy" }, "v36"), true);
  assert.equal(no({ cls: "" }, "w1"), false);
  assert.equal(no({ cls: "" }, "w2"), true);
  assert.equal(no({ xp: 0 }, "p4"), false);
  assert.equal(open(old({ krl: 1, xp: xp(7) }))('bestEq().weapon'), "w2");
});
