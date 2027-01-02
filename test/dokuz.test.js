// Silah ruhu, canavar ruhları, hazine haritaları, kombo ve patron parçası kuralları. Oyun sayfasız açılır, çizim işlevleri boşaltılır.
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

test("silah ruhu: seviye eşikleri, hasar katkısı, uyanış bedeli ve ruh aktarma", () => {
  const run = open({ owned: ["w1", "w4"], eq: { weapon: "w4" }, uw: { w4: { x: 71, s: 0 } }, mat: { pboy: 1, pzir: 2 } });
  assert.deepEqual(run("return [uwLv(0),uwLv(23),uwLv(24),uwLv(1080),uwLv(99999)]"), [1, 1, 2, 10, 10]);
  assert.equal(run("return uwOk(uwQ())"), false);
  const d = run("var a=cbStats().dmg;uwAdd(1);return [Math.round((cbStats().dmg-a)*100),uwOk(uwQ())]");
  assert.deepEqual(d, [1, true]);
  assert.deepEqual(run("data.uw.w4.g='kan';uwPay(data.uw.w4);return [data.gold,data.mat.pboy+data.mat.pzir,data.uw.w4.s]"), [4700, 1, 1]);
  assert.deepEqual(run("data.eq.weapon='w1';EK.act.uwt('w4');return [data.uw.w1,data.uw.w4||0,data.gold]"), [{ x: 57, s: 1, g: "kan" }, 0, 4200]);
});

test("canavar ruhları: seviye adetleri ve güç", () => {
  const run = open({});
  assert.deepEqual(run("return [0,1,2,3,4,7,11,50].map(rhLv)"), [0, 1, 2, 2, 3, 4, 5, 5]);
  assert.equal(run("return RHS.length===MON.length"), true);
  assert.deepEqual(run("return [rhSet(12,1).m,rhSet(12,5).m]"), [2.6, 3.43]);
});

test("hazine: harita tohumdan hep aynı çıkar, hazine boş karededir, ipuçları doğru yeri dışlamaz", () => {
  const run = open({});
  assert.deepEqual(run("var bad=0,i,A;for(i=0;i<300;i++){A=hzMk('t'+i);if(A.t[A.x]||A.c<4||!A.q.length||A.x!==hzMk('t'+i).x)bad++}return bad"), 0);
  assert.deepEqual(run("return [hzU(0,35),hzU(0,7),hzU(5,6)]"), [5, 1, 5]);
  run("data.hz={p:3,n:7,m:[]};hzGive(null)");
  assert.deepEqual(run("return [data.hz.p,data.hz.m.length]"), [0, 1]);
});

test("her patronun üç parçası ve her kombo sırasının kuralı var", () => {
  const run = open({});
  assert.equal(run("return PRN.length===MOD.length&&PRB.length===BOSS.length&&PRN.concat(PRB).every(function(x){return x.split('|').length===3})"), true);
  assert.equal(run("return MOD.every(function(M){var p=prPick(M.m);return p.z.length&&p.u.length})"), true);
  assert.equal(run("return Object.keys(KMB).length"), 9);
});
