// oyun/index.html dosyasını iOS uygulamasının kullandığı www/ klasörüne çevirir.
import { build } from "esbuild";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const at = (path) => new URL(path, root);
const source = await readFile(at("oyun/index.html"), "utf8");

function replaceOnce(text, from, to) {
  if (text.split(from).length !== 2) throw new Error(`oyun/index.html içinde tam bir kez bekleniyordu: ${from}`);
  return text.replace(from, () => to);
}

const scripts = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 1 || scripts[0][1].trim())
  throw new Error("Oyunda tek ve özniteliksiz bir <script> bekleniyordu. scripts/build.js güncellenmeli.");
const [scriptTag, , rawGame] = scripts[0];
if (!rawGame.includes('KEY="gorev-diyari-v1"')) throw new Error("Kayıt anahtarı değişmiş. native/native.js içindeki SAVE_KEY güncellenmeli.");

// oyun/ekler içindeki dosyalar ada göre sırayla oyunun içine eklenir, hepsi aynı kapsamı paylaşır.
const extras = (await readdir(at("oyun/ekler"))).sort();
const readAll = async (ext) =>
  (await Promise.all(extras.filter((f) => f.endsWith(ext)).map((f) => readFile(at("oyun/ekler/" + f), "utf8")))).join("\n");
const gameWithExtras = replaceOnce(rawGame, "/*EKLER*/", await readAll(".js"));
const game = replaceOnce(gameWithExtras, "Bu tarayıcı pil seviyesini paylaşmıyor", "Pil seviyesi okunamıyor");

const csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'";
// Stil bağlantısı oyunun gövdedeki <style> bloklarından sonra gelmeli, yoksa ezilir.
let html = replaceOnce(source, scriptTag, '<link rel="stylesheet" href="native.css">\n<script src="native.js"></script>');
html = replaceOnce(html, "viewport-fit=cover", "viewport-fit=cover, maximum-scale=1");
html = replaceOnce(html, "</head>", `<meta http-equiv="Content-Security-Policy" content="${csp}">\n</head>`);

await rm(at("www"), { recursive: true, force: true });
await mkdir(at("www"));
await writeFile(at("www/index.html"), html);
await writeFile(at("www/game.js"), game);
await writeFile(at("www/native.css"), (await readAll(".css")) + "\n" + (await readFile(at("native/native.css"), "utf8")));
await build({
  entryPoints: [at("native/native.js").pathname],
  outfile: at("www/native.js").pathname,
  bundle: true, minify: true, format: "iife", target: "safari16",
});
console.log("www/ hazır");
