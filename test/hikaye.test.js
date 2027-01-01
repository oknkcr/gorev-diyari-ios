// Hikâye: kalıcı özellikler, karar nitelikleri ve kitap sonu eşyaları. Eski kayıtlar da hak ettiğini alır.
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
const old = (more) => ({ name: "Deneme", named: 1, tut: 2, krl: 1, xp: 60000, gold: 0, owned: ["w2"], eq: { weapon: "w2" }, cls: "sav", dg: { max: 17, cur: 16 }, ...more });

test("yenilen patronların özelliği ve kararların niteliği eski kayıtta da sayılır", () => {
  const none = open(old({ rgm: 0, rgb: {}, rgs: {} })), some = open(old({ rgm: 2, rgb: { 0: 1, 2: 1 }, rgs: {}, br: { s: 3, t: [2, 0, 1], k: [1, 0, 0] } }));
  const diff = (k) => +(some(`cbStats().${k}`) - none(`cbStats().${k}`)).toFixed(3);
  assert.equal(diff("crit"), 0.02);
  assert.equal(diff("hp"), 0.05);
  assert.equal(diff("dmg"), 0);
  assert.deepEqual(["str", "int", "end"].map((k) => some(`stats().${k}.bon`) - none(`stats().${k}.bon`)), [4, 0, 2]);
});

test("biten kitabın eşyası bir kez verilir, satılınca geri gelmez", () => {
  const br = { s: 14, t: [1, 6, 7], t2: [1, 4, 1], k: [], e: 2, e2: 1 };
  const run = open(old({ br }));
  assert.deepEqual(run("data.owned.filter(function(x){return x.indexOf('hk')===0})"), ["hk2", "hk4"]);
  assert.equal(run("itNo(B('hk4'))"), "");
  assert.equal(run("onCan(B('hk4'))"), false);
  const sold = open(old({ br, hko: 1, hki: { 1: 1, 2: 1 } }));
  assert.equal(sold("hkFix().length"), 0);
  assert.deepEqual(sold("data.owned"), ["w2"]);
});

test("her sahnenin kişisi, her bölgenin öyküsü var", () => {
  const run = open();
  assert.equal(run("HKR.length===REG.length&&BRS.length===14"), true);
  assert.deepEqual(run("BRS.map(function(S){return S.a}).concat([].concat.apply([],BRS.map(function(S){return S.t.concat(S.c[0][2],S.c[1][2]).map(function(q){return q[0]})}))).filter(function(w){return 'hnb'.indexOf(w)<0&&!HKA[w]})"), []);
});
