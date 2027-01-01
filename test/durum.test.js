// Durum etkileri: eşyaların özelliği, canavarların duyarlılığı ve savaş kuralları. Oyun sayfasız açılır, çizim işlevleri boşaltılır.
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
const save = { name: "Deneme", named: 1, tut: 2, krl: 1, cls: "sav", xp: 5000, gold: 0, owned: ["w4", "h3", "a3"], eq: { weapon: "w4", helm: "h3", armor: "a3" } };

function open() {
  const store = { "gorev-diyari-v1": JSON.stringify(save) };
  const context = vm.createContext({ console, document: blank, navigator: blank, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  Object.assign(context, { window: context, addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, setTimeout() {}, setInterval() {}, clearTimeout() {}, clearInterval() {}, matchMedia: () => blank, getComputedStyle: () => blank, innerWidth: 390, innerHeight: 844, performance, crypto, location: blank, Image: blank });
  try { vm.runInContext(game, context); } catch { /* çizim */ }
  vm.runInContext(`popHero=popMon=hpSet=sfx=slashFx=skBar=critFx=recSet=function(){};TUT=null;
    function kur(st,hm){battle={mons:[],M:{p:50},CS:cbStats(),hp:1000,maxH:1000,P:50,sk:[],end:0,kills:0,rn:0};battle.CS.ls=0;battle.mons=[1,2].map(function(){return{M:{st:st},md:MOD[0],p:50,hm:1,hp:100,max:200,dead:0,stun:0,tn:0,sh:0}});return battle}`, context);
  return (code) => JSON.parse(vm.runInContext(`JSON.stringify((function(){${code}})())`, context) ?? "null");
}

test("nadir ve üstü her silah etki bırakır, diğer parçalar direnç verir, sıradanlar ve yoldaşlar vermez", () => {
  const run = open();
  assert.deepEqual(run("return IT.filter(function(i){var o=drIt(i);return i.s==='pet'||!i.r?o:i.s==='weapon'?!o.a.length||o.a.some(function(q){return !DRM[q[0]]||!(q[1]>0)}):!DRM[o.r[0]]||!(o.r[1]>0)}).map(function(i){return i.id})"), []);
  assert.deepEqual(run("return Object.keys(DRW).filter(function(k){return !B(k)||B(k).s!=='weapon'})"), []);
  assert.deepEqual(run("var c={};IT.forEach(function(i){var o=drIt(i);if(o)(o.a||[o.r]).forEach(function(q){c[q[0]]=1})});return Object.keys(c).sort()"), ["flc", "kan", "sas", "zeh"]);
});

test("her canavarın bir etkisi var ve duyarlı olduğu etkiye bağışık değil", () => {
  const run = open();
  assert.deepEqual(run("return MON.concat(BOSS,DNG,AVB,Object.values(AVS)).filter(function(m){var s=m.st;return !s||!DRM[s.a]||!DRM[s.w]||s.w===s.i||s.i&&!DRM[s.i]}).map(function(m){return m.n})"), []);
});

test("ihtimal: bağışıklık sıfırlar, duyarlılık artırır, direnç ve patron azaltır", () => {
  const run = open();
  assert.deepEqual(run("return [drCh('kan',.2,{i:'kan'}),drCh('kan',.2,{w:'kan'}),drCh('kan',.2,{r:{kan:.5}}),drCh('flc',.2,null,1)].map(function(x){return +x.toFixed(3)})"), [0, 0.3, 0.1, 0.1]);
});

test("dört etki de canavara işler", () => {
  const run = open();
  assert.deepEqual(run("var b=kur(),m=b.mons[0];drPut(m,'zeh');drPut(m,'kan');drPut(m,'kan');dotTick([m],1);return [+m.hp.toFixed(1),m.poi.n,m.kan.n,m.kan.s]"), [92.8, 3, 2, 2]);
  assert.deepEqual(run("var b=kur(),m=b.mons[0],R=Math.random;drPut(m,'flc');Math.random=function(){return 0};drRoll(b);monAct(m,1);var h=b.hp,f=m.flc;drPut(m,'sas');m.flc=0;drRoll(b);monAct(m,2);Math.random=R;return [h,f,b.hp,m.hp]"), [1000, 1, 1000, 91]);
});

test("dört etki de kahramana işler", () => {
  const run = open();
  assert.deepEqual(run("var R=Math.random,o=[];Math.random=function(){return 0};DRK.forEach(function(k){var b=kur({a:k,c:1});drBite(b.mons[0]);b.hp=1000;drRoll(b);heroAct(5);o.push([k,b.hp,+b.mons[0].hp<100])});Math.random=R;return o"), [["zeh", 970, true], ["kan", 984, true], ["flc", 1000, false], ["sas", 950, false]]);
});

test("felç ve şaşkınlık bitince kahramana hemen yeniden tutmaz", () => {
  const run = open();
  assert.deepEqual(run("var b=kur({a:'flc',c:1}),R=Math.random;Math.random=function(){return 0};drBite(b.mons[0]);drRoll(b);drRoll(b);drBite(b.mons[0]);var a=b.hs.flc;drRoll(b);drRoll(b);drBite(b.mons[0]);Math.random=R;return [a,b.hs.flc]"), [0, 2]);
});
