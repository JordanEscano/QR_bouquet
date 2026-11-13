import { hash, mulberry32 } from "./rng";

export const W = 520;
export const H = 580;
const QR = { x: 40, y: 70, s: 440 };
const D = { cx: 260, cy: 266, rx: 190, ry: 158 }; // cy: how low the bouquet sits; raise it to show more of the pot, lower it to hide more
const SHELLS = [1, 0.9, 0.8]; // three layers of flowers, so the dome is deep and full
const VASE_COLS = 16; // motifs around the vase (a multiple of 4: the middle row carries the four flower marks)
const VASE_EXTRA = 8; // extra pot height in pixels (0 = the old short pot); keep it small so the base stays clear of the caption pill under the canvas
const VASE_K = (76 + VASE_EXTRA) / 76; // stretches the lace pattern rows to fit the taller pot
const vy = (y) => 394 + (y - 394) * VASE_K;
const COBALT = "#2f5be0";
const BLUE = "#5C7DB8"; // the lace colour
const TAU = Math.PI * 2;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const outBack = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);

// Every dark QR module becomes a flower that travels to a spot on the dome.
export function buildScene(text, { size, data }) {
  const rand = mulberry32(hash(text));
  const cell = QR.s / size;
  const isFinder = (x, y) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);

  const mods = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (data[y * size + x] && !isFinder(x, y)) mods.push([QR.x + (x + 0.5) * cell, QR.y + (y + 0.5) * cell]);
  for (let i = mods.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [mods[i], mods[j]] = [mods[j], mods[i]];
  }

  // Fewer, much bigger blooms: each one is large enough to show its petals. The points cover the whole
  // sphere (not just the side facing you) so the bouquet looks full from every angle as it turns.
  const per = clamp(Math.ceil(mods.length / 3), 90, 130);
  const pts = [];
  SHELLS.forEach((sf, s) => {
    for (let i = 0; i < per; i++) {
      const z = 1 - ((i + 0.5) / per) * 2;
      const r = Math.sqrt(1 - z * z);
      const a = i * 2.39996 + s * 1.7 + rand() * 0.15;
      const y = r * Math.sin(a);
      if (y < -0.78) continue;
      pts.push([r * Math.cos(a), y, z, sf]);
    }
  });

  // The bouquet builds from the bottom up (and un-builds from the top down).
  const rise = (p) => clamp((p[1] + 0.8) / 1.8) * 0.28;
  // Flowers beyond the visible shells (long texts) nestle deep inside the bouquet instead of stacking on top.
  const deep = () => {
    const z = rand() * 2 - 1, a = rand() * TAU, r = Math.sqrt(1 - z * z);
    return [r * Math.cos(a), Math.max(r * Math.sin(a), -0.7), z, 0.45 + rand() * 0.3];
  };
  const total = Math.max(mods.length, pts.length);
  const items = [];
  for (let k = 0; k < total; k++) {
    const m = mods[k];
    const p = pts[k] || deep();
    items.push({
      kind: 0,
      sx: m ? m[0] : QR.x + rand() * QR.s,
      sy: m ? m[1] : QR.y + rand() * QR.s,
      ss: m ? cell * 1.15 : 0,
      p,
      delay: rise(p) + rand() * 0.1,
      ox: (rand() - 0.5) * 160,
      oy: (rand() - 0.5) * 160,
      rot: rand() * TAU,
      spin: (rand() - 0.5) * 3,
      n: rand() * 2 - 1,
      v: Math.floor(rand() * 4),
      sz: 72 + rand() * 16,
    });
  }
  // Small leaves peeking out between the flowers.
  for (let i = 0; i < 90; i++) {
    const p = pts[Math.floor(rand() * pts.length)];
    items.push({
      kind: 1,
      sx: QR.x + rand() * QR.s,
      sy: QR.y + rand() * QR.s,
      ss: 0,
      p,
      delay: rise(p) + 0.04 + rand() * 0.06,
      ox: (rand() - 0.5) * 160,
      oy: (rand() - 0.5) * 160,
      rot: rand() * TAU,
      spin: (rand() - 0.5) * 3,
      n: rand() * 2 - 1,
      v: Math.floor(rand() * 3),
      sz: 46 + rand() * 20,
    });
  }

  // Loose petals that drift down beside the finished bouquet.
  const fall = Array.from({ length: 16 }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    off: rand(),
    ph: rand(),
    sp: 0.5 + rand() * 0.6,
    sz: 9 + rand() * 6,
    v: i % 3,
  }));

  // A frill of larger leaves around the base of the dome, like a florist's collar. Added last so the
  // flowers, leaves and petals above keep exactly the same layout for the same text.
  const collar = 32;
  for (let i = 0; i < collar; i++) {
    const a = (i / collar) * TAU + (rand() - 0.5) * 0.12;
    const uy = -0.6 - rand() * 0.14;
    const r = Math.sqrt(1 - uy * uy);
    const p = [r * Math.cos(a), uy, r * Math.sin(a), 1.02];
    items.push({
      kind: 1,
      col: true,
      sx: QR.x + rand() * QR.s,
      sy: QR.y + rand() * QR.s,
      ss: 0,
      p,
      delay: rise(p) + 0.08 + rand() * 0.05,
      ox: (rand() - 0.5) * 160,
      oy: (rand() - 0.5) * 160,
      rot: rand() * TAU,
      spin: (rand() - 0.5) * 3,
      n: rand() * 2 - 1,
      v: Math.floor(rand() * 4),
      sz: 62 + rand() * 14,
    });
  }

  // A second, higher ring of leaves for flowers that show nothing but collar leaves (the lotus). Added after
  // everything else, and skipped by every other flower, so their layouts are unchanged.
  const ring2 = 26;
  for (let i = 0; i < ring2; i++) {
    const a = (i / ring2) * TAU + (rand() - 0.5) * 0.2;
    const uy = -0.4 - rand() * 0.16;
    const r = Math.sqrt(1 - uy * uy);
    const p = [r * Math.cos(a), uy, r * Math.sin(a), 1.0];
    items.push({
      kind: 1,
      col: true,
      col2: true,
      sx: QR.x + rand() * QR.s,
      sy: QR.y + rand() * QR.s,
      ss: 0,
      p,
      delay: rise(p) + 0.1 + rand() * 0.05,
      ox: (rand() - 0.5) * 160,
      oy: (rand() - 0.5) * 160,
      rot: rand() * TAU,
      spin: (rand() - 0.5) * 3,
      n: rand() * 2 - 1,
      v: Math.floor(rand() * 4),
      sz: 54 + rand() * 12,
    });
  }

  return { size, cell, items, fall };
}

function finders(ctx, sc, alpha) {
  const { size, cell } = sc;
  ctx.fillStyle = COBALT;
  for (const [cx, cy] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
    const s = 7 * cell;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(QR.x + cx * cell + s / 2, QR.y + cy * cell + s / 2);
    ctx.scale(0.6 + 0.4 * alpha, 0.6 + 0.4 * alpha);
    ctx.translate(-s / 2, -s / 2);
    ctx.beginPath();
    ctx.rect(0, 0, s, s);
    ctx.rect(cell, cell, 5 * cell, 5 * cell);
    ctx.fill("evenodd");
    ctx.fillRect(2 * cell, 2 * cell, 3 * cell, 3 * cell);
    ctx.restore();
  }
}

function vasePath(ctx) {
  ctx.beginPath();
  ctx.moveTo(208, 372);
  ctx.lineTo(206, 486 + VASE_EXTRA);
  ctx.quadraticCurveTo(260, 508 + VASE_EXTRA, 314, 486 + VASE_EXTRA);
  ctx.lineTo(312, 372);
  ctx.closePath();
}

// One lace diamond with a smaller diamond inside it, drawn at the origin (the caller squeezes them as they roll round).
function diamond(ctx) {
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 6);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.save();
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(4.2, 0);
  ctx.lineTo(0, 3);
  ctx.lineTo(-4.2, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, 1.1, 0, TAU);
  ctx.fill();
}

// Calls draw(ctx, i) for `count` evenly spaced spots round the pot, each moved to its place on the cylinder at height y
// and squeezed as it rolls toward the edge. offset shifts the spots by that many spacings; spots on the far side are skipped.
function around(ctx, yaw, count, offset, y, draw) {
  const step = TAU / count;
  for (let i = 0; i < count; i++) {
    const a = (i + offset) * step + yaw; // angle round the pot; 0 = facing you
    const c = Math.cos(a);
    if (c <= 0.03) continue;
    ctx.save();
    ctx.translate(260 + 53 * Math.sin(a), y);
    ctx.scale(c, 1);
    ctx.globalAlpha = clamp(c * 2.2);
    draw(ctx, i);
    ctx.restore();
  }
}

// The four flower marks on the pot, in the same order as FLOWERS: Tulip, Lily, Rose, Dahlia.
// Each is drawn at the origin, about 18px tall, in the same blue as the lace.
function tulipMark(ctx) {
  ctx.beginPath();
  ctx.moveTo(-5.5, -7);
  ctx.bezierCurveTo(-5.5, 0, -3.5, 3, 0, 3);
  ctx.bezierCurveTo(3.5, 3, 5.5, 0, 5.5, -7);
  ctx.lineTo(2.8, -4.5);
  ctx.lineTo(0, -8);
  ctx.lineTo(-2.8, -4.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.lineTo(0, 9);
  ctx.stroke();
}

function lilyMark(ctx) {
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 6);
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.3, 8.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = COBALT;
  ctx.beginPath();
  ctx.arc(0, 0, 1.9, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#5C7DB8";
}

function roseMark(ctx) {
  ctx.beginPath();
  ctx.arc(0, 0, 7.5, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 4.4, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = COBALT;
  ctx.beginPath();
  ctx.arc(0, 0, 1.8, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#5C7DB8";
}

function dahliaMark(ctx) {
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 8);
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.7, 8.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = COBALT;
  ctx.beginPath();
  ctx.arc(0, 0, 2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#5C7DB8";
}

const FLOWER_MARKS = [tulipMark, lilyMark, roseMark, dahliaMark];

// A short cylinder vase: blue bands top and bottom, a lace-like blue-and-white pattern between.
// The pattern wraps around the cylinder and turns with `yaw`; the light stays put, so it really looks like it rotates.
function vase(ctx, yaw = 0) {
  const floor = ctx.createRadialGradient(260, 503 + VASE_EXTRA, 4, 260, 503 + VASE_EXTRA, 100);
  floor.addColorStop(0, "rgba(20,23,31,.16)");
  floor.addColorStop(1, "rgba(20,23,31,0)");
  ctx.save();
  ctx.translate(0, 503 + VASE_EXTRA);
  ctx.scale(1, 0.12);
  ctx.translate(0, -(503 + VASE_EXTRA));
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.arc(260, 503 + VASE_EXTRA, 100, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(20,23,31,.16)";
  ctx.beginPath();
  ctx.ellipse(260, 500 + VASE_EXTRA, 58, 5, 0, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#E8EDF7";
  ctx.beginPath();
  ctx.ellipse(260, 372, 52, 6, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#9DB2DA";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  vasePath(ctx);
  const body = ctx.createLinearGradient(206, 0, 314, 0);
  body.addColorStop(0, "#C9D3E6");
  body.addColorStop(0.25, "#FFFFFF");
  body.addColorStop(0.6, "#F2F5FB");
  body.addColorStop(1, "#BCC8DE");
  ctx.fillStyle = body;
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = COBALT;
  ctx.fillRect(200, 382, 120, 12);
  ctx.fillRect(200, 470 + VASE_EXTRA, 120, 14);

  // fine white edge lines and a string of pearls along both cobalt bands
  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.lineWidth = 0.8;
  for (const y of [383.6, 392.4, 479.6, 490.4]) {
    ctx.beginPath();
    ctx.moveTo(200, y);
    ctx.lineTo(320, y);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,.92)";
  for (const y of [388, 485]) {
    around(ctx, yaw, VASE_COLS * 2, 0, y, (c) => {
      c.beginPath();
      c.arc(0, 0, 1.5, 0, TAU);
      c.fill();
    });
  }

  // hairline rules between the bands
  ctx.strokeStyle = "#8CA3CF";
  ctx.lineWidth = 0.8;
  for (const y of [403, vy(420), vy(440), vy(460)]) {
    ctx.beginPath();
    ctx.moveTo(200, y);
    ctx.lineTo(320, y);
    ctx.stroke();
  }

  ctx.strokeStyle = BLUE;
  ctx.fillStyle = BLUE;
  ctx.lineWidth = 1.1;

  // a scalloped fringe hanging from the top band
  around(ctx, yaw, VASE_COLS, 0, 394.5, (c) => {
    c.beginPath();
    c.moveTo(-6.5, 0);
    c.quadraticCurveTo(0, 11, 6.5, 0);
    c.stroke();
    c.beginPath();
    c.arc(0, 2.2, 1, 0, TAU);
    c.fill();
  });

  // lotus petals standing on the bottom band
  ctx.fillStyle = "rgba(92,125,184,.2)";
  around(ctx, yaw, VASE_COLS, 0, 478, (c) => {
    c.beginPath();
    c.moveTo(-6.5, 0);
    c.quadraticCurveTo(-6.5, -7, 0, -10);
    c.quadraticCurveTo(6.5, -7, 6.5, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(0, -1.5);
    c.lineTo(0, -6.5);
    c.stroke();
  });

  // three rows of lace: diamonds with a bead between each, and the four flower marks (each in a ring) in the middle row
  ctx.strokeStyle = BLUE;
  ctx.fillStyle = BLUE;
  ctx.lineWidth = 1.4;
  [410, 430, 450].map(vy).forEach((y, row) => {
    around(ctx, yaw, VASE_COLS, (row % 2) * 0.5 + 0.5, y, (c) => {
      c.beginPath();
      c.arc(0, 0, 1.2, 0, TAU);
      c.fill();
    });
    around(ctx, yaw, VASE_COLS, (row % 2) * 0.5, y, (c, i) => {
      if (row === 1 && i % 4 === 0) {
        c.save();
        c.strokeStyle = "#8CA3CF";
        c.lineWidth = 0.9;
        c.beginPath();
        c.arc(0, 0, 10.5, 0, TAU);
        c.stroke();
        c.restore();
        FLOWER_MARKS[i / 4](c);
      } else diamond(c);
    });
  });

  const shade = ctx.createLinearGradient(206, 0, 314, 0);
  shade.addColorStop(0, "rgba(20,40,110,.28)");
  shade.addColorStop(0.22, "rgba(255,255,255,.28)");
  shade.addColorStop(0.4, "rgba(255,255,255,0)");
  shade.addColorStop(0.78, "rgba(20,40,110,0)");
  shade.addColorStop(1, "rgba(20,40,110,.32)");
  ctx.fillStyle = shade;
  ctx.fillRect(200, 372, 120, 140 + VASE_EXTRA);

  // glaze: a soft vertical highlight, a faint kicker on the far side, and shading toward the foot
  const gloss = ctx.createLinearGradient(222, 0, 238, 0);
  gloss.addColorStop(0, "rgba(255,255,255,0)");
  gloss.addColorStop(0.45, "rgba(255,255,255,.6)");
  gloss.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gloss;
  ctx.fillRect(222, 380, 16, 104 + VASE_EXTRA);
  const kick = ctx.createLinearGradient(290, 0, 300, 0);
  kick.addColorStop(0, "rgba(255,255,255,0)");
  kick.addColorStop(0.5, "rgba(255,255,255,.28)");
  kick.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = kick;
  ctx.fillRect(290, 384, 10, 96 + VASE_EXTRA);
  const foot = ctx.createLinearGradient(0, 466 + VASE_EXTRA, 0, 500 + VASE_EXTRA);
  foot.addColorStop(0, "rgba(20,40,110,0)");
  foot.addColorStop(1, "rgba(20,40,110,.24)");
  ctx.fillStyle = foot;
  ctx.fillRect(200, 466 + VASE_EXTRA, 120, 40);
  ctx.restore();

  vasePath(ctx);
  ctx.strokeStyle = "#B9C3DB";
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

// The flowers are drawn on their own layer so soft light and shade can be laid over just the flowers.
let LAY;
function layerCtx(w, h) {
  if (!LAY) LAY = document.createElement("canvas");
  if (LAY.width !== w || LAY.height !== h) {
    LAY.width = w;
    LAY.height = h;
  }
  const c = LAY.getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  return c;
}

function lighting(lc, k, amount, tint = "55,6,20") {
  lc.setTransform(k, 0, 0, k, 0, 0);
  lc.globalCompositeOperation = "source-atop";
  lc.globalAlpha = amount;
  const g = lc.createRadialGradient(D.cx - D.rx * 0.35, D.cy - D.ry * 0.45, 0, D.cx - D.rx * 0.35, D.cy - D.ry * 0.45, D.rx * 1.5);
  g.addColorStop(0, "rgba(255,238,232,.30)");
  g.addColorStop(0.5, "rgba(255,255,255,0)");
  g.addColorStop(1, `rgba(${tint},.45)`);
  lc.fillStyle = g;
  lc.fillRect(0, 0, W, H);
  lc.save();
  lc.translate(D.cx, D.cy);
  lc.scale(1, D.ry / D.rx);
  const e = lc.createRadialGradient(0, 0, D.rx * 0.6, 0, 0, D.rx * 1.02);
  e.addColorStop(0, `rgba(${tint},0)`);
  e.addColorStop(1, `rgba(${tint},.28)`);
  lc.fillStyle = e;
  lc.fillRect(-W, -W, W * 2, W * 2);
  lc.restore();
  lc.globalAlpha = 1;
  lc.globalCompositeOperation = "source-over";
}

// t: 0 = QR code, 1 = bouquet. k: pixel scale. bg: optional background colour. yaw: how far the whole bouquet
// (flowers, leaves and vase) has been turned about its vertical axis, in radians.
export function render(ctx, sc, sp, t, time, k, bg, yaw = 0) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W * k, H * k);
  } else ctx.clearRect(0, 0, W * k, H * k);
  if (!sc) return;
  ctx.setTransform(k, 0, 0, k, 0, 0);

  const fa = 1 - clamp(t * 2.4);
  if (fa > 0) finders(ctx, sc, fa);

  // The vase rises into place first; the flowers then build up over its rim.
  const qv = inOut(clamp(t / 0.4));

  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const rec = [];
  for (const it of sc.items) {
    if (sp.noLeaves && it.kind) continue; // flowers shown without any foliage
    if (sp.bare && it.kind && !it.col) continue; // this flower keeps only its collar leaves
    if (it.col2 && !sp.bare) continue; // the second ring is for those flowers only
    const p = clamp((t - it.delay) / 0.6);
    const pe = inOut(p);
    const grow = Math.max(0, outBack(p));
    const [ux, uy, uz, sf] = it.p;
    const x3 = ux * cs + uz * sn;
    const z3 = -ux * sn + uz * cs;
    const ex = D.cx + D.rx * x3 * sf + Math.sin(time * 0.0013 + uy * 4 + it.n) * 1.2 * pe;
    const ey = D.cy - D.ry * uy * sf;
    const es = it.sz * (it.col ? sp.collarK : it.kind ? 1 : sp.bloomK) * (0.62 + 0.38 * Math.max(z3, 0)) * (1 + 0.035 * Math.sin(time * 0.002 + it.v * 1.7 + it.n * 4) * pe);
    const size = it.ss + (es - it.ss) * grow;
    if (size < 0.5) continue;
    const bend = Math.sin(Math.PI * pe);
    const x = it.sx + (ex - it.sx) * pe + bend * it.ox;
    const y = it.sy + (ey - it.sy) * pe + bend * it.oy;
    const depth = pe * z3 * sf;
    if (it.col) {
      const aim = Math.atan2(0.45 + 0.18 * it.n, x3 * 1.25 + it.n * 0.2);
      rec.push([depth + 0.55 * pe, x, y, size, aim + (1 - pe) * (it.rot + it.spin * 2), 0, it.v, z3 > -0.15 ? 3 : 2]);
    } else if (it.kind) {
      rec.push([depth + it.n * 0.05, x, y, size, it.rot + (1 - pe) * it.spin * 2, 0, (it.n > 0 ? 0 : 3) + it.v, 1]);
    } else {
      const L = (1 - pe) * (it.n * 0.5 + 0.5) + pe * clamp(0.35 + 0.45 * z3 + uy * 0.12 - (1 - sf) * 3 + it.n * 0.2);
      if (sp.tilt) {
        // Tulips: every cup points straight out of the bouquet, so it is seen down its length in the middle of the dome
        // and side-on near the edges; pick the sprite drawn from the nearest angle.
        const ang = Math.acos(clamp(z3, -1, 1));
        let lv = 0;
        for (let q = 1; q < sp.tilt.length; q++) if (Math.abs(ang - sp.tilt[q]) < Math.abs(ang - sp.tilt[lv])) lv = q;
        rec.push([depth, x, y, size, Math.atan2(x3, uy) * pe + (1 - pe) * (it.rot + it.spin * 2), (L < 0.3 ? 2 : L > 0.75 ? 1 : 0) + 3 * lv, it.v, 0]);
      } else rec.push([depth, x, y, size, it.rot + pe * it.spin, L < 0.3 ? 2 : L > 0.75 ? 1 : 0, it.v, 0]);
    }
  }
  rec.sort((a, b) => a[0] - b[0]);

  // Collar leaves at the front are drawn after the shading pass, so they stay fresh green rather than
  // taking on the dome's shadow; the ones behind the dome go through the shading with the flowers.
  const paintLayer = (list) => {
    const lc = layerCtx(W * k, H * k);
    lc.imageSmoothingQuality = k < 1 ? "high" : "low"; // small static previews get the slower, smoother downscale
    for (const [, x, y, s, r, tone, v, kind] of list) {
      if (kind === 3) continue;
      const c = Math.cos(r) * k, n = Math.sin(r) * k;
      lc.setTransform(c, n, -n, c, x * k, y * k);
      if (kind === 2) lc.drawImage(sp.c[v], -s * 0.06, -s / 2, s, s);
      else lc.drawImage(kind ? sp.l[v] : sp.f[tone * 4 + v], -s / 2, -s / 2, s, s);
    }
    if (t > 0.02) lighting(lc, k, clamp(t * 1.5), sp.tint);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(LAY, 0, 0);
  };
  // The flowers on the far side of the bouquet go down first, then the vase, then everything on the near side,
  // so the vase stands in the heart of the bouquet instead of looking tucked away behind all of it.
  const far = (r) => r[7] === 0 && r[0] < 0;
  paintLayer(rec.filter(far));
  if (qv > 0) {
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.save();
    ctx.globalAlpha = qv;
    ctx.translate(0, (1 - qv) * 50);
    vase(ctx, yaw);
    ctx.restore();
  }
  paintLayer(rec.filter((r) => !far(r)));
  for (const [, x, y, s, r, , v, kind] of rec) {
    if (kind !== 3) continue;
    const c = Math.cos(r) * k, n = Math.sin(r) * k;
    ctx.setTransform(c, n, -n, c, x * k, y * k);
    ctx.drawImage(sp.c[v], -s * 0.06, -s / 2, s, s);
  }
  ctx.setTransform(k, 0, 0, k, 0, 0);

  if (t > 0.92) {
    for (const f of sc.fall) {
      const u = (time * 0.00004 * f.sp + f.ph) % 1;
      const x = D.cx + f.side * (150 + f.off * 80) + Math.sin(time * 0.0011 + f.ph * 6) * 14;
      const y = 250 + u * 310;
      const r = time * 0.0015 * f.side + f.ph * 6;
      const c = Math.cos(r) * k, s = Math.sin(r) * k;
      const size = f.sz * 3.2;
      ctx.globalAlpha = clamp((t - 0.92) * 12) * 0.9 * Math.sin(Math.PI * u);
      ctx.setTransform(c, s, -s, c, x * k, y * k);
      ctx.drawImage(sp.p[f.v], -size / 2, -size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(k, 0, 0, k, 0, 0);
  }
}