// Ekler oyunla aynı kapsamı paylaşır: aynı adın ikinci kez tanımlanması ilkini sessizce ezer ve başka bir ekranı bozar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { parse } from "acorn";

const at = (path) => new URL("../" + path, import.meta.url);

test("genel adlar tek yerde tanımlı", async () => {
  const page = await readFile(at("oyun/index.html"), "utf8");
  const files = (await readdir(at("oyun/ekler"))).filter((f) => f.endsWith(".js")).sort();
  const extras = await Promise.all(files.map((f) => readFile(at("oyun/ekler/" + f), "utf8")));
  const game = page.match(/<script>([\s\S]*?)<\/script>/)[1].replace("/*EKLER*/", () => extras.join("\n"));
  let body = parse(game, { ecmaVersion: 2022 }).body;
  const wrapper = body.map((n) => n.expression?.callee?.body).find(Boolean);
  if (wrapper && body.length < 4) body = wrapper.body;
  const seen = new Set(), twice = [];
  for (const n of body) {
    const names = n.type === "FunctionDeclaration" ? [n.id.name]
      : n.type === "VariableDeclaration" ? n.declarations.filter((d) => d.init).map((d) => d.id.name) : [];
    for (const name of names) seen.has(name) ? twice.push(name) : seen.add(name);
  }
  assert.ok(seen.size > 1000, "oyunun genel adları okunamadı");
  assert.deepEqual(twice, []);
});
