import { COLORS } from "./palettes";

// Sprites are drawn in a 96-unit design space and rasterised at S px, so they stay crisp on high-DPI screens and in the PNG export.
const S = 192;
const U = S / 96;
const TAU = Math.PI * 2;
const cache = new Map();
const foliageCache = new Map();

function parse(c) {
  if (c[0] === "#") {
    const n = parseInt(c.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  return c.match(/\d+/g).map(Number);
}
function mix(c, toWhite, a) {
  const t = toWhite ? 255 : 0;
  return `rgb(${parse(c).map((v) => Math.round(v + (t - v) * a))})`;
}
function lerpC(a, b, t) {
  const A = parse(a), B = parse(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t))})`;
}
function rgba(c, a) {
  const [r, g, b] = parse(c);
  return `rgba(${r},${g},${b},${a})`;
}
// Small deterministic wobble so no two petals in a ring are exactly alike.
const vr = (i, s) => Math.sin(i * 12.9898 + s * 78.233);

// ---- Petal outlines (each returns a Path2D pointing up from the origin) ----

// Rounded petal with a frilled, scalloped rim (peony, rose).
function pathRuffle(len, wid, lobes, amp, i) {
  const p = new Path2D();
  const w = wid * 1.02;
  p.moveTo(0, 0);
  p.bezierCurveTo(-wid * 1.1, -len * 0.18, -wid * 1.4, -len * 0.7, -w, -len * 0.9);
  const steps = lobes * 8;
  for (let s = 1; s <= steps; s++) {
    const u = s / steps;
    const lobe = (u * lobes) % 1;
    const bump = Math.pow(Math.sin(Math.PI * lobe), 0.6); // round tops, soft cusps between frills
    const rim = 0.9 + 0.05 * Math.sin(Math.PI * u);
    p.lineTo(-w + 2 * w * u, -len * (rim + amp * bump * (1 + 0.4 * vr(i + Math.floor(u * lobes), 3))));
  }
  p.bezierCurveTo(wid * 1.4, -len * 0.7, wid * 1.1, -len * 0.18, 0, 0);
  return p;
}

// Long pointed petal whose tip curls to one side (lily).
function pathLance(len, wid, bend) {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(-wid * 0.9, -len * 0.12, -wid * 1.2, -len * 0.55, bend, -len);
  p.bezierCurveTo(wid * 1.2 + bend * 0.3, -len * 0.55, wid * 0.9, -len * 0.12, 0, 0);
  return p;
}

// Narrow cupped petal with a pointed tip (dahlia).
function pathQuill(len, wid) {
  const p = new Path2D();
  p.moveTo(-wid * 0.35, 0);
  p.bezierCurveTo(-wid * 1.15, -len * 0.3, -wid * 1.05, -len * 0.8, 0, -len);
  p.bezierCurveTo(wid * 1.05, -len * 0.8, wid * 1.15, -len * 0.3, wid * 0.35, 0);
  p.closePath();
  return p;
}

// Broad, smooth, egg-shaped petal that ends in a soft point (tulip).
function pathTulip(len, wid, bend) {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(-wid * 1.9, -len * 0.1, -wid * 1.15, -len * 0.7, bend, -len);
  p.bezierCurveTo(wid * 1.15 + bend * 0.4, -len * 0.7, wid * 1.9, -len * 0.1, 0, 0);
  p.closePath();
  return p;
}

// One petal: gradient body, cupped shading, tucked-under base shadow, veins, tip light and a fine edge.
function petal(ctx, K, len, wid, c1, c2, shape, i = 0, opt = {}) {
  const P =
    shape === "ruffle" ? pathRuffle(len, wid, opt.lobes || 4, opt.amp ?? 0.06, i)
      : shape === "lance" ? pathLance(len, wid, vr(i, 1) * wid * 0.35)
        : shape === "tulip" ? pathTulip(len, wid, vr(i, 2) * wid * 0.12)
          : pathQuill(len, wid);

  const g = ctx.createLinearGradient(0, 0, 0, -len);
  g.addColorStop(0, c1);
  g.addColorStop(0.5, lerpC(c1, c2, 0.55));
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fill(P); // the layer's soft drop shadow lands on the petals beneath
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;

  const sh = shape === "tulip" ? 0.55 : 1; // tulip petals are shaded more lightly so the colour stays bright
  ctx.save();
  ctx.clip(P);
  const cup = ctx.createLinearGradient(-wid * 1.4, 0, wid * 1.4, 0);
  cup.addColorStop(0, rgba(K.d, 0.34 * sh));
  cup.addColorStop(0.3, rgba(K.d, 0));
  cup.addColorStop(0.5, `rgba(255,255,255,${shape === "ruffle" ? 0.08 : 0.17})`);
  cup.addColorStop(0.7, rgba(K.d, 0));
  cup.addColorStop(1, rgba(K.d, 0.3 * sh));
  ctx.fillStyle = cup;
  ctx.fillRect(-wid * 1.6, -len * 1.2, wid * 3.2, len * 1.3);

  const base = ctx.createLinearGradient(0, 0, 0, -len * 0.55);
  base.addColorStop(0, rgba(K.d, 0.5 * sh));
  base.addColorStop(1, rgba(K.d, 0));
  ctx.fillStyle = base;
  ctx.fillRect(-wid * 1.6, -len * 0.6, wid * 3.2, len * 0.62);

  const tip = ctx.createLinearGradient(0, -len * 0.55, 0, -len * 1.05);
  tip.addColorStop(0, "rgba(255,255,255,0)");
  tip.addColorStop(1, `rgba(255,255,255,${shape === "tulip" ? 0.08 : 0.22})`);
  ctx.fillStyle = tip;
  ctx.fillRect(-wid * 1.6, -len * 1.2, wid * 3.2, len * 0.7);

  ctx.lineWidth = 0.55;
  ctx.strokeStyle = rgba(K.d, shape === "ruffle" ? 0.2 : 0.26);
  const veins = shape === "quill" || shape === "tulip" ? 1 : 2;
  for (let v = -veins; v <= veins; v++) {
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.06);
    ctx.quadraticCurveTo(v * wid * 0.55, -len * 0.5, v * wid * 0.4, -len * (shape === "ruffle" ? 0.86 : 0.9));
    ctx.stroke();
  }
  if (shape === "lance" || shape === "tulip") {
    ctx.strokeStyle = shape === "tulip" ? "rgba(255,240,200,.3)" : "rgba(255,255,255,.35)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.1);
    ctx.lineTo(0, -len * 0.82);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(255,255,255,${shape === "tulip" ? 0.12 : 0.28})`; // light catching the inside of the rim
  ctx.lineWidth = 2.2;
  ctx.stroke(P);
  ctx.restore();

  ctx.strokeStyle = K.edge;
  ctx.lineWidth = 0.7;
  ctx.stroke(P);
}

function layer(ctx, K, n, start, len, wid, c1, c2, off, shape, opt) {
  ctx.save();
  ctx.shadowColor = "rgba(30,0,10,.5)";
  ctx.shadowBlur = 3.5 * U;
  ctx.shadowOffsetY = 0.8 * U;
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.rotate(off + (i * TAU) / n + vr(i, off) * 0.05);
    ctx.translate(0, -start);
    petal(ctx, K, len * (1 + vr(i, len) * 0.05), wid * (1 + vr(i, wid) * 0.06), c1, c2, shape, i, opt);
    ctx.restore();
  }
  ctx.restore();
}

function dot(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function stamens(ctx, n, r, core) {
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n + 0.3;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    ctx.strokeStyle = rgba(core, 0.8);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(x * 0.3, y * 0.3);
    ctx.lineTo(x, y);
    ctx.stroke();
    dot(ctx, x, y, 1.5, core);
    dot(ctx, x - 0.4, y - 0.4, 0.5, "rgba(255,255,255,.7)");
  }
  dot(ctx, 0, 0, 2.3, core);
}

function draw(ctx, type, K) {
  const { l, m, d, core } = K;
  if (type === "Tulip") {
    // An open tulip seen from above: three pointed outer petals, three inner ones in the gaps between them,
    // a golden star at the base of the cup and a ring of dark stamens in the heart.
    layer(ctx, K, 3, 3, 46, 13, d, m, 0.5, "tulip");
    layer(ctx, K, 3, 3, 46, 13.5, m, l, 0.5 + Math.PI / 3, "tulip");
    layer(ctx, K, 3, 2, 39, 11.5, m, l, 0.5, "tulip");
    layer(ctx, K, 3, 2, 34, 10, l, l, 0.5 + Math.PI / 3, "tulip");
    // a pale, golden star at the base of the cup, like the throat of a real tulip
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12 + 0.5, r = i % 2 ? 4.5 : 12;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = rgba(core, 0.4);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + 0.9;
      ctx.strokeStyle = "rgba(240,235,200,.9)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7);
      ctx.stroke();
      ctx.save();
      ctx.translate(Math.cos(a) * 7.4, Math.sin(a) * 7.4);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.8, 1.2, 0, 0, TAU);
      ctx.fillStyle = "#2E2014";
      ctx.fill();
      ctx.restore();
    }
    dot(ctx, 0, 0, 2.2, core);
    dot(ctx, -0.6, -0.7, 0.7, "rgba(255,255,255,.7)");
  } else if (type === "Lily") {
    layer(ctx, K, 3, 3, 44, 14, d, l, 0, "lance");
    layer(ctx, K, 3, 3, 42, 14.5, d, l, Math.PI / 3, "lance");
    // freckles and the pale central stripe of each petal
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / 6 + (i % 2 ? Math.PI / 3 : 0) * 0);
      ctx.strokeStyle = d;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(0, -30);
      ctx.stroke();
      ctx.globalAlpha = 0.55;
      for (let k = 0; k < 9; k++)
        dot(ctx, vr(i * 9 + k, 5) * 3.4, -9 - k * 2.6 - vr(k, i) * 1.2, 0.7 + (k % 3) * 0.25, "rgba(70,0,20,.9)");
      ctx.restore();
    }
    dot(ctx, 0, 0, 7, rgba(core, 0.5)); // glow in the throat
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + 0.5;
      ctx.strokeStyle = "rgba(255,255,255,.75)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
      ctx.stroke();
      ctx.save();
      ctx.translate(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.rotate(a + 0.2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.6, 2.1, 0, 0, TAU);
      ctx.fillStyle = "#6B3A12";
      ctx.fill();
      dot(ctx, -1, -0.6, 0.8, "rgba(255,214,150,.8)");
      ctx.restore();
    }
    dot(ctx, 0, 0, 2.4, core);
  } else if (type === "Rose") {
    const R = { lobes: 3, amp: 0.05 };
    layer(ctx, K, 5, 8, 38, 17, d, m, 0, "ruffle", R);
    layer(ctx, K, 5, 6, 31, 15, d, l, 0.6, "ruffle", R);
    layer(ctx, K, 4, 4, 23, 13, d, m, 0.3, "ruffle", R);
    // the tightly rolled heart, a spiral of overlapping petals
    for (let i = 6; i >= 0; i--) {
      const a = i * 1.1, r = 2.5 + i * 2.6, x = Math.cos(a) * i * 0.9, y = Math.sin(a) * i * 0.9;
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
      g.addColorStop(0, l);
      g.addColorStop(1, i % 2 ? m : d);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = K.edge;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255,255,255,.3)";
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, a + 3.6, a + 4.8);
      ctx.stroke();
      ctx.strokeStyle = rgba(d, 0.4);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, a + 0.5, a + 1.6);
      ctx.stroke();
    }
  } else {
    layer(ctx, K, 16, 2, 44, 5.8, d, m, 0, "quill");
    layer(ctx, K, 14, 2, 37, 5.8, d, l, 0.2, "quill");
    layer(ctx, K, 12, 2, 30, 5.4, d, m, 0.1, "quill");
    layer(ctx, K, 10, 1, 23, 5, d, l, 0.3, "quill");
    layer(ctx, K, 8, 1, 16, 4.4, d, m, 0.15, "quill");
    layer(ctx, K, 6, 0, 10, 3.8, d, l, 0.4, "quill");
    dot(ctx, 0, 0, 3.2, rgba(d, 0.8));
    dot(ctx, 0, 0, 2.2, core);
  }
}

// ---- Foliage -----------------------------------------------------------------

// A veined leaf lying along +x from the origin. Options shape the margin: ruffle (frilled), serr (toothed),
// curve (arching), taper (where the widest point sits).
export function leaf(ctx, len, wid, c1, c2, o = {}) {
  const { ruffle = 0, serr = 0, curve = 0, taper = 0.8 } = o;
  const N = 56;
  const prof = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, taper)), 0.85);
  const yc = (t) => curve * len * t * t;
  const up = [], dn = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = wid * prof(t);
    const tooth = serr ? (t * 24) % 1 : 0;
    up.push([t * len, yc(t) - w * (1 + ruffle * Math.sin(t * 34 + 0.5) + serr * tooth)]);
    dn.push([t * len, yc(t) + w * (1 + ruffle * Math.sin(t * 31 + 2) + serr * (1 - tooth))]);
  }
  const P = new Path2D();
  P.moveTo(0, 0);
  for (const [x, y] of up) P.lineTo(x, y);
  for (let i = N; i >= 0; i--) P.lineTo(dn[i][0], dn[i][1]);
  P.closePath();

  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.save();
  ctx.shadowColor = "rgba(15,35,5,.35)";
  ctx.shadowBlur = 2.5 * U;
  ctx.fillStyle = g;
  ctx.fill(P);
  ctx.restore();

  ctx.save();
  ctx.clip(P);
  const half = ctx.createLinearGradient(0, -wid, 0, wid);
  half.addColorStop(0, "rgba(255,255,255,.16)");
  half.addColorStop(0.5, "rgba(255,255,255,0)");
  half.addColorStop(0.52, "rgba(10,40,0,0)");
  half.addColorStop(1, "rgba(10,40,0,.22)");
  ctx.fillStyle = half;
  ctx.fillRect(0, -wid * 2, len, wid * 4);
  const root = ctx.createLinearGradient(0, 0, len * 0.35, 0);
  root.addColorStop(0, "rgba(10,40,0,.3)");
  root.addColorStop(1, "rgba(10,40,0,0)");
  ctx.fillStyle = root;
  ctx.fillRect(0, -wid * 2, len * 0.4, wid * 4);

  ctx.lineWidth = 0.7;
  ctx.strokeStyle = "rgba(255,255,255,.3)";
  const nv = wid > 16 ? 5 : 3;
  ctx.beginPath();
  for (let k = 1; k <= nv; k++) {
    const t0 = 0.08 + (k * 0.8) / (nv + 1) * 0.9, t1 = Math.min(0.97, t0 + 0.16);
    const [x0, y0] = [t0 * len, yc(t0)];
    for (const s of [-1, 1]) {
      const w = wid * prof(t1) * 0.82;
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + len * 0.07, y0 + s * w * 0.35, t1 * len, yc(t1) + s * w);
    }
  }
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(235,255,190,.55)";
  ctx.beginPath();
  ctx.moveTo(len * 0.02, 0);
  for (let i = 1; i <= 24; i++) ctx.lineTo(((i / 24) * 0.94 + 0.02) * len, yc((i / 24) * 0.94 + 0.02));
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = "rgba(25,55,10,.4)";
  ctx.lineWidth = 0.9;
  ctx.stroke(P);
}

// A broad, deeply curled leaf lying along +x from the origin: a frilled margin with two wave sizes, dark creases
// where the blade folds over itself and light along the crests, so it reads as thick and rolled rather than flat.
export function curlyLeaf(ctx, len, wid, c1, c2, seed = 0) {
  const N = 140;
  const prof = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.55);
  const yc = (t) => 0.1 * len * t * t;
  const frill = (t, ph) => 1 + 0.2 * Math.sin(t * 31 + ph) + 0.11 * Math.sin(t * 58 + ph * 2.3) + 0.05 * Math.sin(t * 103 + ph * 0.7);
  const up = [], dn = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = wid * prof(t);
    up.push([t * len, yc(t) - w * frill(t, seed + 0.4)]);
    dn.push([t * len, yc(t) + w * frill(t, seed + 2.6)]);
  }
  const P = new Path2D();
  P.moveTo(0, 0);
  for (const [x, y] of up) P.lineTo(x, y);
  for (let i = N; i >= 0; i--) P.lineTo(dn[i][0], dn[i][1]);
  P.closePath();

  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.save();
  ctx.shadowColor = "rgba(10,35,0,.45)";
  ctx.shadowBlur = 3 * U;
  ctx.fillStyle = g;
  ctx.fill(P);
  ctx.restore();

  ctx.save();
  ctx.clip(P);
  // the blade is lit from above: its upper half is brighter, its lower half deeper
  const half = ctx.createLinearGradient(0, -wid * 1.3, 0, wid * 1.3);
  half.addColorStop(0, "rgba(220,255,140,.26)");
  half.addColorStop(0.5, "rgba(255,255,255,0)");
  half.addColorStop(1, "rgba(5,35,0,.34)");
  ctx.fillStyle = half;
  ctx.fillRect(0, -wid * 2, len, wid * 4);
  const root = ctx.createLinearGradient(0, 0, len * 0.4, 0);
  root.addColorStop(0, "rgba(5,35,0,.45)");
  root.addColorStop(1, "rgba(5,35,0,0)");
  ctx.fillStyle = root;
  ctx.fillRect(0, -wid * 2, len * 0.45, wid * 4);

  // folds: each is a deep crease with a bright crest just beside it
  ctx.lineCap = "round";
  const folds = 7;
  for (let k = 0; k < folds; k++) {
    const t0 = 0.1 + (k / folds) * 0.78 + 0.02 * Math.sin(k * 3 + seed);
    const t1 = Math.min(0.97, t0 + 0.17);
    for (const s of [-1, 1]) {
      const w = wid * prof(t1) * 0.92;
      const x0 = t0 * len, y0 = yc(t0);
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x0 + len * 0.08, y0 + s * w * 0.3, t1 * len, yc(t1) + s * w);
      };
      ctx.translate(0.9, 0.9 * s);
      path();
      ctx.strokeStyle = "rgba(235,255,170,.34)";
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.translate(-0.9, -0.9 * s);
      path();
      ctx.strokeStyle = "rgba(4,30,0,.42)";
      ctx.lineWidth = 2.3;
      ctx.stroke();
    }
  }

  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "rgba(235,255,190,.5)";
  ctx.beginPath();
  ctx.moveTo(len * 0.02, 0);
  for (let i = 1; i <= 24; i++) ctx.lineTo(((i / 24) * 0.94 + 0.02) * len, yc((i / 24) * 0.94 + 0.02));
  ctx.stroke();

  ctx.strokeStyle = "rgba(225,255,150,.4)"; // light catching the curled rim
  ctx.lineWidth = 2.6;
  ctx.stroke(P);
  ctx.restore();

  ctx.strokeStyle = "rgba(10,45,5,.55)";
  ctx.lineWidth = 0.9;
  ctx.stroke(P);
}

// The tulip, lily, rose and dahlia are shown without any foliage; the leaf drawing code stays in case one is wanted back.
const FOLIAGE = {
  // Tulips have no leaves at all, just blooms.
  Tulip: { noLeaves: true, bloomK: 0.85, tintK: 0.5 },
  Lily: { noLeaves: true, cols: [["#3F7D2B", "#86BE4B"], ["#4F8C32", "#9ACB59"]], len: 82, wid: [12, 13.5, 15], o: { curve: 0.1, taper: 0.9 }, cLen: 86, cWid: 15, cO: { curve: 0.14, taper: 0.9 } },
  Rose: { noLeaves: true, cols: [["#3E7527", "#7FB347"], ["#4E8A2E", "#97C85A"]], len: 80, wid: [17, 19, 21], o: { serr: 0.12, taper: 0.7 }, cLen: 84, cWid: 24, cO: { serr: 0.14, curve: 0.04, taper: 0.7 } },
  Dahlia: { noLeaves: true, cols: [["#56882B", "#9ECB52"], ["#6F9E36", "#B8DA68"]], len: 86, wid: [15, 17, 19], o: { serr: 0.18, taper: 0.85 }, cLen: 88, cWid: 21, cO: { serr: 0.2, curve: 0.06, taper: 0.85 } },
};

function buildFoliage(type) {
  if (foliageCache.has(type)) return foliageCache.get(type);
  const F = FOLIAGE[type] || FOLIAGE.Dahlia;
  if (F.noLeaves) {
    const none = { l: [], c: [] };
    foliageCache.set(type, none);
    return none;
  }
  let n = 0;
  const make = (len, wid, [c1, c2], o) => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const ctx = c.getContext("2d");
    ctx.translate(6 * U, S / 2);
    ctx.scale(U, U);
    if (F.curly) curlyLeaf(ctx, len, wid, c1, c2, n++ * 1.7);
    else leaf(ctx, len, wid, c1, c2, o);
    return c;
  };
  const l = [], c = [];
  for (const cols of F.cols) for (let v = 0; v < 3; v++) l.push(make(F.len, F.wid[v], cols, F.o));
  for (let v = 0; v < 4; v++) c.push(make(F.cLen, F.cWid * (0.9 + 0.1 * v), F.cols[v % 2], F.cO));
  const out = { l, c };
  foliageCache.set(type, out);
  return out;
}

// Returns { f: flower sprites, l: leaf sprites, c: larger collar leaves, p: single loose petals, tint: shading colour,
// noLeaves: no foliage at all, bare: skip the small leaves between blooms, bloomK / collarK: size multipliers for blooms and collar leaves }.
// Flower index = tone * 4 + rotation, tone 0 = normal, 1 = light, 2 = dark.
export function buildSprites(type, colorName) {
  const key = type + colorName;
  if (cache.has(key)) return cache.get(key);
  const { shades, core } = COLORS[colorName];
  const sets = [shades, shades.map((c) => mix(c, true, 0.22)), shades.map((c) => mix(c, false, 0.2))];
  const f = [];
  for (const set of sets)
    for (let v = 0; v < 4; v++) {
      const c = document.createElement("canvas");
      c.width = c.height = S;
      const ctx = c.getContext("2d");
      ctx.translate(S / 2, S / 2);
      ctx.scale(U, U);
      ctx.rotate(v * 0.4 + (v * TAU) / 12);
      const [l, m, d] = set;
      draw(ctx, type, { l, m, d, core, edge: rgba(mix(d, false, 0.55), 0.45) });
      f.push(c);
    }
  const p = [];
  const [pl, pm, pd] = shades;
  for (let v = 0; v < 3; v++) {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const ctx = c.getContext("2d");
    ctx.translate(S / 2, S / 2 + 20 * U);
    ctx.scale(U, U);
    ctx.rotate(v * 2.1);
    petal(ctx, { l: pl, m: pm, d: pd, core, edge: rgba(mix(pd, false, 0.55), 0.45) }, 40, type === "Tulip" ? 11 : 13, pd, pl, type === "Tulip" ? "tulip" : "ruffle", v, { lobes: 5, amp: 0.05 });
    p.push(c);
  }
  const { l, c } = buildFoliage(type);
  // The bouquet's shading takes its colour from the palette's darkest shade, so yellow stays golden and pink stays rosy.
  const tint = parse(mix(shades[2], false, (FOLIAGE[type] || FOLIAGE.Dahlia).tintK ?? 0.78)).join(",");
  const F = FOLIAGE[type] || FOLIAGE.Dahlia;
  const out = { f, l, c, p, tint, bare: !!F.bare, noLeaves: !!F.noLeaves, bloomK: F.bloomK ?? 1, collarK: F.collarK ?? 1 };
  cache.set(key, out);
  return out;
}