// Takas edilebilen eşyaları oyundan okuyup sunucu/02-esyalar.sql dosyasını yazar. Yeni eşya eklenince çalıştır,
// çıkan dosyayı Supabase'de de çalıştır: sunucu listede olmayan eşyayı kabul etmez. Önce npm run build gerekir.
import { readFile, writeFile } from "node:fs/promises";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const game = await readFile(new URL("www/game.js", root), "utf8");
// Oyun sayfasız çalışmadığı için her şeye cevap veren boş bir sayfa taklidi verilir, yalnızca eşya listesi okunur.
const blank = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : k === "length" ? 0 : blank), apply: () => blank, construct: () => blank, set: () => true });
const context = vm.createContext(new Proxy({ console, document: blank, navigator: blank, localStorage: { getItem: () => null, setItem() {} } }, {}));
Object.assign(context, { window: context, addEventListener() {}, requestAnimationFrame() {}, setTimeout() {}, setInterval() {}, clearTimeout() {}, matchMedia: () => blank, getComputedStyle: () => blank, innerWidth: 390, innerHeight: 844, performance, crypto, location: blank, Image: blank });
try { vm.runInContext(game, context); } catch (error) { if (!context.IT) throw error; }
const items = vm.runInContext('IT.filter(function(i){return i.s!=="pet"&&!i.ach&&!i.leg}).map(function(i){return[i.id,i.r,i.c||[40,120,350,900,2200][i.r]]})', context);
if (items.length < 90) throw new Error("Eşya listesi eksik okundu: " + items.length);
const rows = items.map(([id, r, val]) => ` ('${id}',${r},${val})`).join(",\n");
await writeFile(new URL("sunucu/02-esyalar.sql", root), `-- Takas edilebilen eşyalar: kimlik, nadirlik, değer. scripts/esyalar.js yazar, elle değiştirme.
insert into oyun.items(id, r, val) values\n${rows}\non conflict (id) do update set r = excluded.r, val = excluded.val;\n`);
console.log(items.length + " eşya yazıldı");
