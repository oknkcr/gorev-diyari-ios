#!/usr/bin/env python3
"""Oyundaki simgeleri RPG tarzında boyar ve tek bir yazı tipinde toplar (native/simgeler.ttf).

Kullanım: pip install fonttools resvg_py numpy scipy pillow imagequant
          python3 scripts/simgeler/ciz.py                 hepsini çizer
          python3 scripts/simgeler/ciz.py --tablo t.png   yazı tipine dokunmadan önizleme tablosu çizer
Yeni simge: liste.txt dosyasına bir satır ekle. Çizim cizimler.json içinde yoksa
--kaynak <@iconify-json/game-icons/icons.json yolu> ile oradan alınır.
Çizimler: game-icons.net, CC BY 3.0. Oyunda Ayarlar > Hesap altında anılır.
"""
import hashlib, io, json, pickle, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import imagequant
import numpy as np
import resvg_py
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "native" / "simgeler.ttf"
N = 384            # çizim çözünürlüğü
SIZES = (40, 136)  # yazı tipindeki resim boyları: metin içi ve büyük

# (üst, orta, alt, parlaklık): parlaklık metal ve taşta yüksek, kumaş ve deride düşük
PAL = {
    "altin": ("fff0a0", "f0b429", "9a5a10", 1.0), "bronz": ("f6c795", "c07a3c", "6b3a1a", .8),
    "celik": ("f4f8ff", "a9b7cc", "56637e", 1.0), "gumus": ("ffffff", "c9d2e2", "76829c", 1.0),
    "demir": ("8d97ab", "566077", "2a3145", .8), "tas": ("d5d0cb", "958f8c", "524d52", .3),
    "ahsap": ("d9a062", "9c6230", "54300f", .3), "deri": ("d8965a", "a05d30", "5a2f18", .35),
    "kahve": ("c99468", "8c5a38", "4a2c1c", .3), "ten": ("ffe0bd", "e8b088", "a86a4a", .3),
    "yakut": ("ff9a86", "dc2f3c", "7a0f28", .9), "kan": ("f0606a", "a81828", "4c0818", .8),
    "kor": ("ffcf70", "f47a20", "a8300c", .6), "ates": ("fff3a0", "ff9a1f", "d22c0c", .5),
    "gunes": ("fff8c0", "ffc832", "e07a10", .6), "simsek": ("fffbd0", "ffd93a", "d98a08", .8),
    "buz": ("f4feff", "8fdcf6", "3a86c8", 1.0), "okyanus": ("a8ecff", "36a3e0", "124f9a", .8),
    "safir": ("a8c8ff", "3a6ee8", "16307e", .9), "gece": ("7f8fd0", "36437f", "161b40", .7),
    "camgobegi": ("b8fff0", "2cc4b4", "0d6a72", .8), "cam": ("f0fbff", "b8d8e8", "6e94b0", 1.0),
    "zumrut": ("b4ffb8", "2fbf5e", "0b6238", .9), "yaprak": ("d8f58c", "6fb83a", "2b6a22", .3),
    "orman": ("8cd07a", "357f3c", "123f26", .3), "mor": ("e8bcff", "9a4ee0", "451a86", .9),
    "pembe": ("ffd6ea", "f0689c", "96255e", .6), "kemik": ("fffdf0", "e6d8b8", "9a8462", .4),
    "parsomen": ("fff3d0", "e8c98c", "a67a40", .25), "ekmek": ("ffdf9e", "d99a48", "8a4f1c", .3),
    "kizarmis": ("f0a860", "b85a24", "642410", .6), "tugla": ("f0a078", "b8553a", "63261c", .25),
    "kum": ("ffeab0", "dcb060", "95682a", .25), "bulut": ("ffffff", "c4d2e8", "7488b0", .4),
    "golge": ("9a8fb8", "4f446c", "1e1730", .7),
}

def face(mouth):
    return ("M256 30A226 226 0 1 0 256 482 226 226 0 1 0 256 30ZM176 160A30 42 0 1 1 176 244 30 42 0 1 1 176 160Z"
            "M336 160A30 42 0 1 1 336 244 30 42 0 1 1 336 160Z" + mouth)


def medal(bars):
    top = 256 - (bars * 44 - 14) / 2
    cuts = "".join(f"M{top + i * 44} 190h30v180h-30z" for i in range(bars))
    return ("M120 20h110l60 110h-90zM392 20H282l-20 36 60 74z"
            "M256 120A160 160 0 1 0 256 440 160 160 0 1 0 256 120ZM256 144A136 136 0 1 1 256 416 136 136 0 1 1 256 144Z"
            "M256 158A122 122 0 1 0 256 402 122 122 0 1 0 256 158Z" + cuts)


# Kaynakta uygun karşılığı olmayan, bizim çizdiklerimiz.
OWN = {
    "oz-yuz1": face("M140 296Q256 420 372 296L350 284Q256 370 162 284Z"),
    "oz-yuz2": face("M130 284H382Q370 410 256 410 142 410 130 284Z"),
    "oz-yuz3": face("M160 318H352V348H160Z"),
    "oz-yuz4": face("M160 366Q220 300 290 334T356 316L352 290Q320 314 280 302 200 280 142 350Z"),
    "oz-yuz5": face("M150 384Q256 260 362 384L340 394Q256 306 172 394Z"),
    "oz-madalya1": medal(1), "oz-madalya2": medal(2), "oz-madalya3": medal(3),
    "oz-bulut": "M120 400A92 92 0 0 1 108 218 118 118 0 0 1 316 150 96 96 0 0 1 424 236 84 84 0 0 1 404 400Z",
}
OWN = {k: f'<path fill="currentColor" fill-rule="evenodd" d="{d}"/>' for k, d in OWN.items()}
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
yy, xx = np.mgrid[0:N, 0:N] / (N - 1)


def paint(name):
    """Renk geçişini tüm tuvale boyar: açık üst, doygun orta, koyu alt."""
    top, mid, low, gloss = PAL[name]
    t = np.clip(yy * .85 + xx * .15, 0, 1)[..., None]
    a = np.clip(t / .5, 0, 1)
    b = np.clip((t - .5) / .5, 0, 1)
    return rgb(top) * (1 - a) + rgb(mid) * (a - b) + rgb(low) * b, np.full((N, N), gloss)


def bevel(mask, width):
    """Şekli kenarlardan kabartır, ışık sol üstten gelir."""
    d = np.clip(nd.distance_transform_edt(mask > .5) / width, 0, 1)
    h = nd.gaussian_filter(np.sqrt(1 - (1 - d) ** 2), width * .16) * width
    gy, gx = np.gradient(h)
    n = np.dstack([-gx, -gy, np.full_like(h, .85)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    light = np.array([-.45, -.68, .58])
    half = light + [0, 0, 1]
    return n @ light / light[2], np.clip(n @ (half / np.linalg.norm(half)), 0, 1) ** 26


def draw(path, main, hole, boxes):
    # Çizim 512 birimdir. Dış çizgiye yer kalsın diye küçültülür, boşluğu kırpılıp ortalanır.
    def render(view):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" width="{N}" height="{N}">{path.replace("currentColor", "#fff")}</svg>'
        return np.asarray(Image.open(io.BytesIO(bytes(resvg_py.svg_to_bytes(svg_string=svg)))).convert("RGBA"), float)[..., 3] / 255
    ys, xs = np.nonzero(render("0 0 512 512") > .1)
    x0, x1, y0, y1 = (v * 512 / N for v in (xs.min(), xs.max(), ys.min(), ys.max()))
    side = max(x1 - x0, y1 - y0) * 1.13
    m = render(f"{(x0 + x1 - side) / 2} {(y0 + y1 - side) / 2} {side} {side}")
    solid = m > .5
    # İnce oyuklar ikinci renkle dolar, büyük boşluklar (halka içi gibi) oyuk rengi verilmediyse saydam kalır.
    r = N // 22
    pad = np.pad(solid, r * 2)
    disc = np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r
    body = nd.binary_closing(pad, disc)[r * 2:-r * 2, r * 2:-r * 2] | solid
    if hole:
        body = nd.binary_fill_holes(body)
    edge = np.clip(1.5 + N * .024 - nd.distance_transform_edt(~body), 0, 1)
    edge = nd.gaussian_filter(edge, .8)

    color, gloss = paint(main)
    for (a, b, c, d), name in boxes:
        w = np.ones((N, N))
        for lo, hi, v in ((a, c, xx), (b, d, yy)):
            if lo > 0: w *= np.clip((v * 100 - lo) / 3 + .5, 0, 1)
            if hi < 100: w *= np.clip((hi - v * 100) / 3 + .5, 0, 1)
        col, glo = paint(name)
        color = color * (1 - w[..., None]) + col * w[..., None]
        gloss = gloss * (1 - w) + glo * w

    dif, spec = bevel(m, N * .05)
    lit = color * np.clip(.35 + .65 * dif, .3, 1.25)[..., None] + (spec * gloss * .75)[..., None]
    under, _ = paint(hole or main)
    # Oyuk, üstteki parçanın gölgesinde kalır.
    shade = 1 - .5 * nd.gaussian_filter(np.roll(m, (N // 40, N // 60), (0, 1)), N / 70)
    low = under * ((.85 if hole else .32) * shade)[..., None]
    ink = (rgb(PAL[main][2]) * .28 + rgb("0c0714") * .72)
    # Parçaların çevresine ince mürekkep çizgisi: iki renk birbirinden ayrılır.
    line = np.clip(nd.gaussian_filter(m, N / 150) * 2.2, 0, 1)[..., None] * .75
    low = low * (1 - line) + ink * line
    body_a = nd.gaussian_filter(body.astype(float), .7)[..., None]
    out = ink * (1 - body_a) + low * body_a
    out = out * (1 - m[..., None]) + lit * m[..., None]
    alpha = np.maximum(np.maximum(edge, body_a[..., 0]), m)
    return Image.fromarray((np.clip(np.dstack([out, alpha]), 0, 1) * 255).round().astype("uint8"), "RGBA")


def read_list():
    rows = []
    for line in (HERE / "liste.txt").read_text("utf8").splitlines():
        if not line.strip() or line.startswith("#"): continue
        char, icon, main, *rest = line.split()
        hole, boxes = None, []
        for part in rest:
            key, name = part.split("=")
            if key == "oyuk": hole = name
            else: boxes.append((tuple(map(float, key.split(","))), name))
        rows.append((char, icon, main, hole, boxes))
    chars = [r[0].replace("\ufe0f", "") for r in rows]
    twice = {c for c in chars if chars.count(c) > 1}
    if twice: sys.exit(f"liste.txt içinde iki kez geçiyor: {' '.join(twice)}")
    return rows


def read_paths(rows, source):
    store = HERE / "cizimler.json"
    have = json.loads(store.read_text()) if store.exists() else {}
    if source:
        full = json.loads(Path(source).read_text())
        for r in rows:
            name = full["aliases"].get(r[1], {}).get("parent", r[1]) if "aliases" in full else r[1]
            if name in full["icons"]: have[r[1]] = full["icons"][name]["body"]
    names = {r[1] for r in rows} - OWN.keys()
    missing = sorted(names - have.keys())
    if missing: sys.exit("Çizimi bulunamayanlar: " + " ".join(missing))
    have = {k: have[k] for k in sorted(names)}
    store.write_text(json.dumps(have, indent=0) + "\n")
    return have | OWN


def strikes(job):
    # Değişmeyen simge yeniden boyanmaz.
    key = hashlib.sha256(repr((job, SIZES, Path(__file__).read_text("utf8"))).encode()).hexdigest()
    cache = Path(tempfile.gettempdir()) / "simgeler" / key
    if cache.exists(): return pickle.loads(cache.read_bytes())
    image = draw(*job)
    out = []
    for size in SIZES:
        small = image.convert("RGBa").resize((size, size), Image.LANCZOS).convert("RGBA")
        if size < 64:  # Yazı içinde koyu çizgiler ağır basar, renkler açılır.
            a = np.asarray(small, float) / 255
            a[..., :3] = a[..., :3] ** .8
            small = Image.fromarray((a * 255).round().astype("uint8"), "RGBA")
        buf = io.BytesIO()
        imagequant.quantize_pil_image(small, dithering_level=.9, max_colors=128, min_quality=0, max_quality=92).save(buf, "PNG", optimize=True)
        out.append(buf.getvalue())
    cache.parent.mkdir(exist_ok=True)
    cache.write_bytes(pickle.dumps(out))
    return out


def font(rows, pictures):
    from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    from fontTools.ttLib import newTable
    from fontTools.ttLib.tables.sbixGlyph import Glyph
    from fontTools.ttLib.tables.sbixStrike import Strike
    EM, ADV, DROP = 1000, 1180, 190  # Apple'ın simgeleriyle aynı yer: satırlar kaymasın
    names = [f"s{i}" for i in range(len(rows))]
    cmap, ligs, people = {0x200d: "zwj", 0xfe0f: "vs"}, [], {}
    for name, (char, *_) in zip(names, rows):
        codes = [ord(c) for c in char if c != "\ufe0f"]
        if len(codes) == 1: cmap[codes[0]] = name
        else: ligs.append((codes, name))
    for codes, name in ligs:
        for c in codes:
            if c not in cmap:  # Yalnızca birleşik simgede geçen parça, tek başına da bir resim göstersin.
                people[c] = f"p{c:x}"; cmap[c] = people[c]
    order = [".notdef", "zwj", "vs", *names, *people.values()]
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap, uvs=[(c, 0xfe0f, None) for c in cmap if c not in (0x200d, 0xfe0f)])
    def box():
        pen = TTGlyphPen(None)
        # Görünmeyen kutu: bazı motorlar boş şekilli simgeyi hiç çizmez.
        for x, y in ((0, -DROP), (ADV, ADV - DROP)):
            pen.moveTo((x, y)); pen.lineTo((x, y)); pen.closePath()
        return pen.glyph()
    empty = TTGlyphPen(None).glyph()
    fb.setupGlyf({g: empty if g in (".notdef", "zwj", "vs") else box() for g in order})
    fb.setupHorizontalMetrics({g: (0 if g in ("zwj", "vs") else ADV, 0) for g in order})
    fb.setupHorizontalHeader(ascent=950, descent=-250)
    fb.setupNameTable({"familyName": "Simgeler", "styleName": "Regular"})
    fb.setupOS2(sTypoAscender=950, sTypoDescender=-250, usWinAscent=950, usWinDescent=250)
    fb.setupPost()
    if ligs:
        rules = "\n".join("sub " + " ".join(cmap[c] for c in codes) + f" by {name};" for codes, name in ligs)
        addOpenTypeFeaturesFromString(fb.font, "feature ccmp {\n" + rules + "\n} ccmp;")
    sbix = newTable("sbix"); sbix.version = 1; sbix.flags = 1; sbix.strikes = {}
    first = dict(zip(names, pictures))
    for c, name in people.items():
        first[name] = next(first[n] for codes, n in ligs if c in codes)
    for k, size in enumerate(SIZES):
        ppem = round(size * EM / ADV)
        strike = Strike(ppem=ppem, resolution=72)
        for g in order:
            pic = first.get(g)
            strike.glyphs[g] = Glyph(glyphName=g, graphicType="png ", imageData=pic[k], originOffsetX=0, originOffsetY=0) if pic else Glyph(glyphName=g)
        sbix.strikes[ppem] = strike
    fb.font["sbix"] = sbix
    fb.font["head"].created = fb.font["head"].modified = 0
    fb.font.recalcTimestamp = False
    fb.save(OUT)
    print(f"{OUT.name}: {len(rows)} simge, {OUT.stat().st_size // 1024} KB")


def main():
    args = dict(zip(sys.argv[1::2], sys.argv[2::2]))
    rows = read_list()
    paths = read_paths(rows, args.get("--kaynak"))
    jobs = [(paths[r[1]], r[2], r[3], r[4]) for r in rows]
    with ProcessPoolExecutor() as pool:
        pictures = list(pool.map(strikes, jobs, chunksize=8))
    if "--tablo" in args:
        from PIL import ImageDraw
        cols, c = 18, 108
        sheet = Image.new("RGB", (cols * c, -(-len(rows) // cols) * c), "#efe6d2")
        pen = ImageDraw.Draw(sheet)
        for i, (r, p) in enumerate(zip(rows, pictures)):
            x, y = i % cols * c, i // cols * c
            if (i // cols) % 2: pen.rectangle((x, y, x + c, y + c), fill="#241840")
            big = Image.open(io.BytesIO(p[1])).convert("RGBA").resize((92, 92), Image.LANCZOS)
            sheet.paste(big, (x + 2, y), big)
            tiny = Image.open(io.BytesIO(p[0])).convert("RGBA").resize((24, 24), Image.LANCZOS)
            sheet.paste(tiny, (x + 82, y + 78), tiny)
            pen.text((x + 2, y + 94), f"{i} {r[1][:14]}", fill="#888")
        sheet.save(args["--tablo"])
    else:
        font(rows, pictures)


if __name__ == "__main__":
    main()
