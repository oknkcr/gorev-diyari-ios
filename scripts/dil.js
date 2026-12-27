// Oyunun İngilizce sürümünü üretir: game.js içindeki metinleri oyun/dil/en.json sözlüğüyle değiştirir.
// "Bugün "+n+" görev" gibi birleştirmeler tek cümle sayılır, sözlükteki anahtarı "Bugün {0} görev" olur.
// Yalnızca kod olan metinler ("btn p" gibi) sözlüğe yazılmaz. Eksikleri test/dil.test.js bulur.
// Çeviride yer tutucuların sırası değişebilir.
import { parse } from "acorn";

const isText = (n) => n.type === "Literal" && typeof n.value === "string";
const isPlus = (n) => n.type === "BinaryExpression" && n.operator === "+";
const leftmost = (n) => (isPlus(n) ? leftmost(n.left) : n);

/** Artı zincirini parçalara ayırır. İlk metinden önceki sayısal toplam tek parça kalır. */
function chain(n) {
  if (!isPlus(n)) return [n];
  const left = chain(n.left);
  const right = isPlus(n.right) && isText(leftmost(n.right)) ? chain(n.right) : [n.right];
  if (left.some(isText) || right.some(isText)) {
    if (left.some(isText)) return [...left, ...right];
    return [left.length > 1 ? n.left : left[0], ...right];
  }
  return [n];
}

const SKIP = new Set(["KW", "HARD", "EASY"]); // Görev metnini tanıyan kelimeler iki dilde de aynıdır.

function children(n) {
  const list = [];
  for (const key in n) {
    if (key === "type" || key === "start" || key === "end") continue;
    for (const v of Array.isArray(n[key]) ? n[key] : [n[key]]) if (v && typeof v.type === "string") list.push([v, key]);
  }
  return list;
}

/** Kaynaktaki bütün metinler: { node, parts, key, kids } */
export function units(source, sourceType = "script") {
  const list = [];
  (function visit(n, parent, role, into) {
    if (n.type === "VariableDeclarator" && SKIP.has(n.id.name)) return;
    if (n.type === "CallExpression" && n.callee.name === "has") return;
    const parts = isText(n) ? [n] : chain(n);
    if (parts.some(isText)) {
      let i = 0;
      const key = parts.map((p) => (isText(p) ? p.value : `{${i++}}`)).join("");
      const unit = { node: n, parts, key, parent, role, kids: [] };
      into.push(unit);
      list.push(unit);
      for (const p of parts) if (!isText(p)) visit(p, n, "part", unit.kids);
      return;
    }
    for (const [child, name] of children(n)) visit(child, n, name, into);
  })(parse(source, { ecmaVersion: 2022, sourceType }), null, "", (list.top = []));
  return list;
}

/** Dili belirleyen sabitleri ve tarih, sayı, büyük harf kurallarını İngilizceye çevirir. */
export const toEnglish = (source, dictionary, sourceType) =>
  translate(source, dictionary, sourceType)
    .replace(/\bDIL ?= ?"tr"/, (m) => m.replace("tr", "en"))
    .replaceAll('"tr-TR"', '"en-GB"')
    .replaceAll('Case("tr")', 'Case("en")');

/** dictionary: { anahtar: çeviri }. Sözlükte olmayan metin olduğu gibi kalır. */
export function translate(source, dictionary, sourceType) {
  const render = (start, end, kids) => {
    let out = "", at = start;
    for (const unit of [...kids].sort((a, b) => a.node.start - b.node.start)) {
      out += source.slice(at, unit.node.start) + one(unit);
      at = unit.node.end;
    }
    return out + source.slice(at, end);
  };
  function one(unit) {
    const { node, parts, key, kids, role, parent } = unit;
    const isName = role === "key" && parent.type === "Property";
    const text = Object.hasOwn(dictionary, key) && !isName ? dictionary[key] : null;
    if (text === null) return render(node.start, node.end, kids);
    const slots = parts.filter((p) => !isText(p)).map((p) => `(${render(p.start, p.end, kids.filter((k) => k.node.start >= p.start && k.node.end <= p.end))})`);
    const bits = text.split(/\{(\d+)\}/).map((bit, i) => (i % 2 ? slots[+bit] : bit || i === 0 ? JSON.stringify(bit) : "")).filter(Boolean);
    const joined = bits.join("+");
    return bits.length > 1 ? `(${joined})` : joined;
  }
  return render(0, source.length, units(source, sourceType).top);
}
