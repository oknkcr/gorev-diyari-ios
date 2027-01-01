// Yükleme ve giriş ekranının arka planı. Her katman bir kez tuvale çizilir, sonra yalnızca transform ile kayar:
// böylece derinlik duygusu verirken telefonu ısıtmaz. Kaymanın ölçüsü giris.css içindeki --d (derinlik) değeridir.
const OVER = 1.24; // Katmanlar kayarken kenar görünmesin diye ekrandan geniş çizilir.

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fade = (g, x0, y0, x1, y1, stops) => {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, color]) => f.addColorStop(at, color));
  return f;
};
const glow = (g, x, y, r, stops) => {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, color]) => f.addColorStop(at, color));
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};

/** Orta nokta kaydırma ile dağ sırtı: soldan sağa y değerleri. */
function ridge(R, from, to, rough, steps = 7) {
  let list = [from, to];
  for (let i = 0; i < steps; i++) {
    const next = [list[0]];
    for (let j = 1; j < list.length; j++) next.push((list[j - 1] + list[j]) / 2 + (R() - 0.5) * rough, list[j]);
    list = next;
    rough *= 0.54;
  }
  return list;
}
function land(g, w, h, ys) {
  g.beginPath();
  g.moveTo(0, h);
  ys.forEach((y, i) => g.lineTo((i / (ys.length - 1)) * w, y));
  g.lineTo(w, h);
  g.closePath();
}

function sky(g, w, h, R) {
  g.fillStyle = fade(g, 0, 0, 0, h * 0.66, [[0, "#070a22"], [0.3, "#1b1750"], [0.55, "#54307e"], [0.78, "#b4507b"], [0.92, "#f08a5d"], [1, "#ffc878"]]);
  g.fillRect(0, 0, w, h);
  for (const [x, y, r, c] of [[0.15, 0.16, 0.5, "90,70,200"], [0.85, 0.3, 0.55, "190,70,150"], [0.4, 0.34, 0.45, "70,90,210"]])
    glow(g, x * w, y * h, r * w, [[0, `rgba(${c},.28)`], [1, `rgba(${c},0)`]]);
  for (let i = 0; i < 190; i++) {
    const y = R() ** 1.5 * h * 0.46, big = R() < 0.1;
    g.globalAlpha = (0.35 + R() * 0.65) * (1 - y / (h * 0.5));
    g.fillStyle = R() < 0.25 ? "#ffe2b8" : "#dfe6ff";
    g.beginPath(); g.arc(R() * w, y, big ? 1.5 : 0.75, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  const x = w * 0.66, y = h * 0.265, r = Math.min(w * 0.13, 62);
  glow(g, x, y, r * 4.6, [[0, "rgba(255,226,180,.6)"], [0.25, "rgba(255,190,150,.25)"], [1, "rgba(255,160,150,0)"]]);
  g.fillStyle = fade(g, x - r, y - r, x + r, y + r, [[0, "#fffaf0"], [1, "#ffdca6"]]);
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = "rgba(214,160,120,.25)";
  for (const [a, b, c] of [[-0.35, -0.2, 0.24], [0.25, 0.28, 0.3], [0.38, -0.34, 0.14], [-0.2, 0.45, 0.16]]) { g.beginPath(); g.arc(x + a * r, y + b * r, c * r, 0, 7); g.fill(); }
  for (let i = 0; i < 17; i++) { // ince bulut şeritleri
    const cx = R() * w, cy = h * (0.33 + R() * 0.24), cw = w * (0.18 + R() * 0.3), ch = 3 + R() * 8;
    g.save(); g.translate(cx, cy); g.scale(cw / 2, ch);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    f.addColorStop(0, i % 3 ? "rgba(255,190,150,.34)" : "rgba(80,40,110,.42)"); f.addColorStop(1, "rgba(255,170,150,0)");
    g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  }
}

function mountains(g, w, h, R) {
  for (const [base, rough, top, bottom, snow] of [[0.5, 0.19, "#8d5590", "#e08a78", 0.5], [0.55, 0.17, "#5b3a7c", "#a8597f", 0.34]]) {
    const ys = ridge(R, h * (base - R() * 0.05), h * (base - 0.06), h * rough);
    const high = Math.min(...ys);
    land(g, w, h, ys);
    g.fillStyle = fade(g, 0, high, 0, h * 0.66, [[0, top], [1, bottom]]);
    g.fill();
    g.save(); g.clip(); // doruklarda kar, sağ yüzlerde ay ışığı
    for (let i = 1; i < ys.length - 1; i++) {
      const x = (i / (ys.length - 1)) * w, y = ys[i];
      if (ys[i - 1] < y || ys[i + 1] < y) continue;
      const s = Math.max(0, h * (base - 0.005) - y) * snow;
      if (s < 4) continue;
      g.fillStyle = "rgba(255,232,220,.5)";
      g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x + s * 0.55, y + s * 0.8); g.lineTo(x + s * 0.2, y + s * 0.62); g.lineTo(x + s * 0.08, y + s); g.lineTo(x - s * 0.12, y + s * 0.5); g.lineTo(x - s * 0.3, y + s * 0.62); g.closePath(); g.fill();
    }
    g.restore();
  }
}

function castle(g, w, h, R) {
  const cx = w * 0.69, base = h * 0.535, u = Math.min(w / 490, 1.5) * 1.12;
  const rock = ridge(R, 0, 0, 0.05 * h, 6);
  const shape = rock.map((n, i) => {
    const x = (i / (rock.length - 1)) * w, k = Math.exp(-(((x - cx) / (120 * u)) ** 4));
    return h * 0.64 + n * (1 - k * 0.8) - (h * 0.64 - base) * k;
  });
  land(g, w, h, shape);
  g.fillStyle = fade(g, 0, base - 10, 0, h * 0.75, [[0, "#3a2560"], [1, "#6d3a70"]]);
  g.fill();
  const wall = fade(g, cx - 110 * u, 0, cx + 110 * u, 0, [[0, "#1f1540"], [0.55, "#3b2563"], [1, "#6a3f78"]]);
  const tower = (dx, tw, th, roof) => {
    const x = cx + dx * u, W = tw * u, T = base - th * u;
    g.fillStyle = wall; g.fillRect(x - W / 2, T, W, th * u + 14);
    g.fillRect(x - W * 0.62, T - 5 * u, W * 1.24, 6 * u);
    for (let i = -2; i <= 2; i++) g.fillRect(x + (i * W) / 4 - W * 0.07, T - 9 * u, W * 0.14, 5 * u);
    if (roof) {
      g.fillStyle = fade(g, x - W, 0, x + W, 0, [[0, "#1a1038"], [0.6, "#4b2a68"], [1, "#a25a80"]]);
      g.beginPath(); g.moveTo(x - W * 0.72, T - 6 * u); g.quadraticCurveTo(x - W * 0.15, T - roof * u * 0.5, x, T - roof * u); g.quadraticCurveTo(x + W * 0.15, T - roof * u * 0.5, x + W * 0.72, T - 6 * u); g.fill();
      g.strokeStyle = "#2a1a4c"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, T - roof * u); g.lineTo(x, T - roof * u - 15 * u); g.stroke();
      g.fillStyle = "#e2554f"; g.beginPath(); g.moveTo(x, T - roof * u - 15 * u); g.quadraticCurveTo(x - 8 * u, T - roof * u - 15 * u, x - 15 * u, T - roof * u - 10 * u); g.lineTo(x, T - roof * u - 7 * u); g.fill();
    }
    for (let y = T + 10 * u, n = 0; y < base - 8 * u; y += 15 * u, n++) {
      if (R() < 0.25) continue;
      const wx = x + (n % 2 ? 1 : -1) * W * 0.16;
      glow(g, wx, y, 9 * u, [[0, "rgba(255,190,90,.55)"], [1, "rgba(255,170,80,0)"]]);
      g.fillStyle = "#ffdf94"; g.beginPath(); g.arc(wx, y, 1.7 * u, Math.PI, 0); g.rect(wx - 1.7 * u, y, 3.4 * u, 4.5 * u); g.fill();
    }
  };
  g.fillStyle = wall; g.fillRect(cx - 88 * u, base - 30 * u, 176 * u, 46 * u);
  for (let i = -8; i < 9; i++) g.fillRect(cx + i * 10.6 * u - 3 * u, base - 36 * u, 6 * u, 7 * u);
  tower(-36, 26, 84, 46); tower(34, 28, 72, 42); tower(0, 36, 128, 62); tower(-84, 24, 52, 34); tower(84, 24, 58, 36); tower(58, 15, 98, 32); tower(-17, 13, 142, 30);
  g.fillStyle = "#150d2c"; g.beginPath(); g.arc(cx, base - 8 * u, 11 * u, Math.PI, 0); g.rect(cx - 11 * u, base - 8 * u, 22 * u, 24 * u); g.fill();
  glow(g, cx, base - 2 * u, 34 * u, [[0, "rgba(255,170,80,.5)"], [1, "rgba(255,150,80,0)"]]);
}

function pine(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y - s);
  for (let i = 1; i <= 5; i++) { const q = i / 5; g.lineTo(x + s * 0.23 * q, y - s + s * q * 0.94); g.lineTo(x + s * 0.1 * q, y - s + s * q * 0.9); }
  for (let i = 5; i >= 1; i--) { const q = i / 5; g.lineTo(x - s * 0.1 * q, y - s + s * q * 0.9); g.lineTo(x - s * 0.23 * q, y - s + s * q * 0.94); }
  g.closePath(); g.fill(); g.fillRect(x - s * 0.03, y - s * 0.1, s * 0.06, s * 0.16);
}
function forest(g, w, h, R) {
  for (const [base, size, color, low] of [[0.625, 40, "#3a2459", "#4d2c62"], [0.68, 62, "#21163f", "#170f30"]]) {
    const ys = ridge(R, h * (base + 0.01), h * (base - 0.015), h * 0.05, 6);
    land(g, w, h, ys);
    g.fillStyle = fade(g, 0, h * base - size, 0, h * (base + 0.14), [[0, color], [1, low]]);
    g.fill();
    for (let x = -10; x < w + 10; x += size * (0.2 + R() * 0.3)) {
      const y = ys[Math.max(0, Math.min(ys.length - 1, Math.round((x / w) * (ys.length - 1))))];
      pine(g, x, y + 7, size * (0.55 + R() * 0.75));
    }
  }
}

function hero(g, x, y, s) { // kılıcını kayaya dayamış, pelerini rüzgârda bir kahraman
  const P = (list) => { g.beginPath(); list.forEach((q, i) => (q.length === 2 ? g[i ? "lineTo" : "moveTo"](x + q[0] * s, y + q[1] * s) : g.quadraticCurveTo(x + q[0] * s, y + q[1] * s, x + q[2] * s, y + q[3] * s))); g.closePath(); g.fill(); };
  g.fillStyle = fade(g, x - 60 * s, 0, x + 6 * s, 0, [[0, "#7c2440"], [1, "#2c1030"]]);
  P([[-7, -78], [-30, -66, -40, -44], [-50, -32, -66, -30], [-58, -24, -50, -24], [-60, -14, -72, -12], [-44, -2, -20, -10], [6, -20], [8, -76]]);
  g.fillStyle = "#0d0920";
  P([[-9, -46], [-13, -22], [-14, 0], [-4, 0], [-1, -30], [4, -30], [8, -14], [8, 0], [18, 0], [15, -22], [10, -46]]);
  P([[-12, -80], [-10, -44], [11, -44], [13, -80], [6, -84], [-6, -84]]);
  P([[-16, -82], [-20, -76, -14, -71], [-6, -74], [-5, -84]]); P([[16, -82], [20, -76, 14, -71], [6, -74], [5, -84]]);
  P([[-5, -98], [-7, -90, -4, -84], [5, -84], [8, -90, 6, -98], [0, -104, -5, -98]]);
  P([[-3, -101], [-12, -110, -18, -104], [-12, -103, -5, -95]]);
  P([[13, -78], [22, -66], [25, -52], [20, -50], [15, -62], [9, -70]]);
  g.fillStyle = "#1a1232"; P([[21.5, -58], [24.5, -58], [24.5, -44], [21.5, -44]]); P([[14, -46], [32, -46], [32, -43], [14, -43]]);
  g.fillStyle = fade(g, x + 20 * s, 0, x + 26 * s, 0, [[0, "#fff3d6"], [1, "#9fa6d8"]]); P([[20.6, -43], [25.4, -43], [24.6, -6], [23, 1], [21.4, -6]]);
  g.strokeStyle = "rgba(255,206,150,.85)"; g.lineWidth = 1.5 * s; g.lineCap = "round"; // ay ışığı alan kenarlar
  g.beginPath(); g.moveTo(x + 6.5 * s, y - 97 * s); g.quadraticCurveTo(x + 8 * s, y - 90 * s, x + 5 * s, y - 85 * s); g.moveTo(x + 8 * s, y - 83 * s); g.quadraticCurveTo(x + 18 * s, y - 81 * s, x + 17 * s, y - 75 * s); g.lineTo(x + 24 * s, y - 62 * s); g.moveTo(x + 12 * s, y - 40 * s); g.lineTo(x + 16 * s, y - 20 * s); g.lineTo(x + 17.5 * s, y - 3 * s); g.stroke();
}
function front(g, w, h, R) {
  const hx = w * 0.25, hy = h * 0.475, s = Math.min(h / 852, w / 440, 1.25) * 1.15;
  const ys = ridge(R, 0, 0, h * 0.035, 7).map((n, i, all) => {
    const x = (i / (all.length - 1)) * w, flat = Math.abs(x - hx) < 40 * s;
    const t = Math.max(0, Math.min(1, (x - hx - 34 * s) / (w * 0.27)));
    return flat ? hy : hy + h * 0.335 * t * t * (3 - 2 * t) + n * (t || 0.5);
  });
  land(g, w, h, ys);
  g.fillStyle = fade(g, 0, hy, 0, h * 0.86, [[0, "#1d1238"], [0.35, "#120b28"], [1, "#0b0719"]]);
  g.fill();
  g.strokeStyle = "rgba(255,180,130,.38)"; g.lineWidth = 1.4; g.beginPath();
  ys.forEach((y, i) => { const x = (i / (ys.length - 1)) * w; if (x > hx - 20 * s) g[g.started ? "lineTo" : "moveTo"](x, y); g.started = x > hx - 20 * s; });
  g.stroke();
  g.fillStyle = "#0b0719"; pine(g, w * 0.03, hy + 26, 150 * s); pine(g, w * 0.97, h * 0.86, 170 * s); pine(g, w * 0.88, h * 0.87, 105 * s);
  hero(g, hx, hy + 1, s);
}

const LAYERS = [[sky, 6, 0], [mountains, 14, 0.3], [castle, 26, 0.52], [forest, 44, 0.75], [front, 74, 1]];
const DRAGON = '<svg viewBox="-70 -50 140 70" aria-hidden="true"><g fill="#1b1136"><path class="kn" d="M2 0L-10 -34Q-30 -46 -56 -40Q-44 -32 -44 -20Q-34 -26 -30 -13Q-20 -18 -14 -4Z"/><path class="kn" d="M6 0L10 -38Q28 -50 50 -42Q40 -34 42 -22Q32 -27 29 -14Q21 -18 16 -3Z"/><path d="M-66 10L-58 3Q-40 10 -18 0Q0 -8 18 -2Q30 0 36 -9Q40 -16 48 -15L64 -8L63 -5L52 -5Q46 4 34 8L36 14L30 9Q14 12 -2 8L-4 14L-9 7Q-34 14 -58 9ZM44 -14L36 -20L47 -17Z"/></g></svg>';

/** Arka planı kurar. Dönen stop() dinleyicileri kaldırır. */
export function makeScene(box) {
  const w = innerWidth * OVER, h = Math.max(innerHeight, 480), ratio = Math.min(devicePixelRatio || 1, 2);
  const scene = document.createElement("div");
  scene.className = "gs";
  const moving = [];
  LAYERS.forEach(([draw, depth, near], i) => {
    const outer = document.createElement("div"), cv = document.createElement("canvas");
    outer.className = "gk";
    outer.style.setProperty("--d", depth + "px");
    cv.width = w * ratio; cv.height = h * ratio;
    const g = cv.getContext("2d");
    g.scale(ratio, ratio);
    draw(g, w, h, random(41 + i * 17));
    outer.append(cv);
    scene.append(outer);
    moving.push([outer, near]);
    if (i === 1) { const d = document.createElement("div"); d.className = "gej"; d.innerHTML = DRAGON; scene.append(d); }
    if (i === 2 || i === 3) { const mist = document.createElement("div"); mist.className = "gsis s" + i; scene.append(mist); }
  });
  const R = random(5);
  for (let i = 0; i < 14; i++) { // rüzgârda uçan korlar
    const e = document.createElement("i");
    e.className = "gkor";
    e.style.cssText = `left:${R() * 100}%;--s:${(1.5 + R() * 3).toFixed(1)}px;--x:${(20 + R() * 90).toFixed()}px;animation-duration:${(7 + R() * 8).toFixed(1)}s;animation-delay:${(-R() * 15).toFixed(1)}s`;
    scene.append(e);
  }
  const shade = document.createElement("div");
  shade.className = "ggo";
  scene.append(shade);
  box.prepend(scene);
  // Parmak ya da fare gezince yakın katman uzaktakinden çok kayar.
  const move = (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    for (const [el, near] of moving) el.style.transform = `translate3d(${(-x * near * innerWidth * 0.1).toFixed(1)}px,${(-y * near * 14).toFixed(1)}px,0)`;
  };
  box.addEventListener("pointermove", move);
  box.addEventListener("pointerdown", move);
  return () => { box.removeEventListener("pointermove", move); box.removeEventListener("pointerdown", move); };
}
