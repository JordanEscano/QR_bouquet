import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { W, H, render } from "../lib/scene";

const DURATION = 2.4; // seconds for QR <-> bouquet
const IDLE_SPIN = 0.18; // radians per second the bouquet turns by itself
const DRAG_SPEED = 0.009; // radians of turn per pixel dragged
const TAU = Math.PI * 2;

const SVG_NS = "http://www.w3.org/2000/svg";

// Turns the butterflies or fireflies that are flying over the stage right now into pictures, so the saved image can show
// them exactly where they are on screen. Each one is a little <svg>; it is copied with its animation frozen at the
// current moment (wing flap, firefly glow) and drawn later onto the export canvas.
async function snapshotFliers(box, width) {
  if (!box) return [];
  const pr = box.getBoundingClientRect();
  if (!pr.width) return [];
  const f = width / pr.width; // CSS pixels of the page -> pixels of the saved image
  const list = await Promise.all(
    [...box.children].map(async (el) => {
      const svg = el.querySelector("svg");
      if (!svg) return null;
      const cs = getComputedStyle(el);
      const r = svg.getBoundingClientRect();
      const m = new DOMMatrixReadOnly(cs.transform === "none" ? undefined : cs.transform);
      const glow = el.classList.contains("firefly");
      const vb = svg.viewBox.baseVal;
      const u = svg.width.baseVal.value / vb.width; // CSS pixels per unit of the svg's own drawing
      const pad = glow ? 14 : 0; // a firefly's halo reaches past its box, and an image would clip it
      const w = vb.width + 2 * pad, h = vb.height + 2 * pad;

      const copy = svg.cloneNode(true);
      copy.setAttribute("xmlns", SVG_NS);
      copy.removeAttribute("style");
      copy.setAttribute("viewBox", `${vb.x - pad} ${vb.y - pad} ${w} ${h}`);
      copy.setAttribute("width", w * u);
      copy.setAttribute("height", h * u);
      // freeze whatever the CSS animations are doing right now
      const sel = ".wings, .fg-halo, .fg-glow, .fg-lamp";
      const live = svg.querySelectorAll(sel), frozen = copy.querySelectorAll(sel);
      live.forEach((node, i) => {
        const c = getComputedStyle(node);
        frozen[i].setAttribute("style", `transform:${c.transform};transform-origin:${c.transformOrigin};opacity:${c.opacity}`);
      });

      const img = await new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
      });
      if (!img) return null;
      return {
        img, w, h, glow,
        x: (r.left + r.width / 2 - pr.left) * f,
        y: (r.top + r.height / 2 - pr.top) * f,
        rot: Math.atan2(m.b, m.a),
        s: Math.hypot(m.a, m.b) * u * f,
        alpha: Number.isFinite(parseFloat(cs.opacity)) ? parseFloat(cs.opacity) : 1,
        front: (parseInt(cs.zIndex, 10) || 0) > 0, // in front of the bouquet, or slipping behind it
      };
    })
  );
  return list.filter(Boolean);
}

const paintFliers = (ctx, list) => {
  for (const l of list) {
    ctx.save();
    ctx.globalAlpha = l.alpha;
    ctx.globalCompositeOperation = l.glow ? "screen" : "source-over"; // fireflies add light, like on screen
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rot);
    ctx.scale(l.s, l.s);
    ctx.drawImage(l.img, -l.w / 2, -l.h / 2, l.w, l.h);
    ctx.restore();
  }
};

const Stage = forwardRef(function Stage({ scene, sprites, mode, onToggle }, ref) {
  const canvas = useRef(null);
  const live = useRef({});
  const tRef = useRef(mode === "bouquet" ? 1 : 0);
  const yaw = useRef(0.5); // how far the whole bouquet has been turned
  const spin = useRef(IDLE_SPIN); // current turning speed (rad/s); a flick adds to it and it settles back
  const drag = useRef(null);
  const dirty = useRef(true);
  const lastDrag = useRef(0);
  const reduceRef = useRef(false);
  live.current = { scene, sprites, mode };

  useImperativeHandle(ref, () => ({
    // `fliers` is the box the butterflies or fireflies fly in (App.jsx passes it in the bouquet view).
    // The saved image follows the current theme: the page colour behind it, and whichever fliers are out.
    // how far the bouquet has turned, so a butterfly can land on a flower and turn with it
    getYaw: () => yaw.current,
    async exportPng(fliers) {
      const k = 2;
      const bg = getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim() || "#ffffff";
      const scene = document.createElement("canvas");
      scene.width = W * k;
      scene.height = H * k;
      render(scene.getContext("2d"), live.current.scene, live.current.sprites, tRef.current, performance.now(), k, undefined, yaw.current);

      const out = document.createElement("canvas");
      out.width = W * k;
      out.height = H * k;
      const ctx = out.getContext("2d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, out.width, out.height);
      const list = await snapshotFliers(fliers, out.width);
      paintFliers(ctx, list.filter((l) => !l.front)); // behind the bouquet first,
      ctx.drawImage(scene, 0, 0);
      paintFliers(ctx, list.filter((l) => l.front)); // then the ones in front of it
      return new Promise((res) => out.toBlob(res, "image/png"));
    },
  }));

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reduceRef.current = reduce;
    let last = performance.now(), raf, seenScene, seenSprites;

    const tick = (now) => {
      const { scene, sprites, mode } = live.current;
      const target = mode === "bouquet" ? 1 : 0;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      let t = tRef.current;
      if (t !== target) {
        t = reduce ? target : target > t ? Math.min(target, t + dt / DURATION) : Math.max(target, t - dt / DURATION);
        tRef.current = t;
        dirty.current = true;
      }
      if (scene !== seenScene || sprites !== seenSprites) {
        seenScene = scene;
        seenSprites = sprites;
        dirty.current = true;
      }
      // Turn by itself when nobody is holding it; a flick fades back to the slow idle turn.
      if (!drag.current && t > 0) {
        const idle = reduce ? 0 : IDLE_SPIN;
        spin.current += (idle - spin.current) * Math.min(1, dt * 1.2);
        if (Math.abs(spin.current) > 1e-3) {
          yaw.current = (yaw.current + spin.current * dt) % TAU;
          dirty.current = true;
        }
      }
      if (dirty.current || (t > 0 && !reduce)) {
        render(ctx, scene, sprites, t, now, dpr, undefined, yaw.current);
        dirty.current = false;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const canTurn = () => live.current.mode === "bouquet";

  const onPointerDown = (e) => {
    if (!canTurn() || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { id: e.pointerId, x0: e.clientX, x: e.clientX, ts: e.timeStamp, v: 0, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved && Math.abs(e.clientX - d.x0) < 5) return; // still a tap
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.style.cursor = "grabbing";
    }
    const dx = (e.clientX - d.x) * (W / e.currentTarget.getBoundingClientRect().width); // in canvas pixels
    const dtm = Math.max(0.001, (e.timeStamp - d.ts) / 1000);
    yaw.current = (yaw.current + dx * DRAG_SPEED) % TAU;
    d.v = d.v * 0.5 + ((dx * DRAG_SPEED) / dtm) * 0.5; // smoothed speed, for the flick
    d.x = e.clientX;
    d.ts = e.timeStamp;
    dirty.current = true;
  };

  const endDrag = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    e.currentTarget.style.cursor = canTurn() ? "grab" : "pointer";
    if (d.moved) {
      lastDrag.current = performance.now(); // the click that follows a drag must not scatter the bouquet
      const stale = e.timeStamp - d.ts > 80; // finger stopped before lifting: no flick
      spin.current = reduceRef.current || stale ? 0 : Math.max(-5, Math.min(5, d.v));
    }
  };

  const onKeyDown = (e) => {
    if (!canTurn() || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    yaw.current = (yaw.current + (e.key === "ArrowRight" ? 0.3 : -0.3)) % TAU;
    dirty.current = true;
  };

  const onClick = () => {
    if (performance.now() - lastDrag.current < 350) return;
    onToggle();
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      style={{ touchAction: "pan-y", cursor: mode === "bouquet" ? "grab" : "pointer", userSelect: "none" }}
      aria-label={
        mode === "qr"
          ? "Gather the QR code into a bouquet"
          : "Scatter the bouquet back into a QR code. Drag, or use the left and right arrow keys, to turn the bouquet."
      }
      className="block w-full rounded-3xl bg-transparent transition-transform duration-300 hover:scale-[1.01] motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun"
    >
      <canvas ref={canvas} className="block h-auto w-full" style={{ aspectRatio: `${W} / ${H}` }} />
    </button>
  );
});

export default Stage;