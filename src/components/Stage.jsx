import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { W, H, render } from "../lib/scene";

const DURATION = 2.4; // seconds for QR <-> bouquet
const IDLE_SPIN = 0.3; // radians per second the bouquet turns by itself
const DRAG_SPEED = 0.009; // radians of turn per pixel dragged
const TAU = Math.PI * 2;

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
    exportPng() {
      const k = 2;
      const off = document.createElement("canvas");
      off.width = W * k;
      off.height = H * k;
      render(off.getContext("2d"), live.current.scene, live.current.sprites, tRef.current, performance.now(), k, "#ffffff", yaw.current);
      return new Promise((res) => off.toBlob(res, "image/png"));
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
