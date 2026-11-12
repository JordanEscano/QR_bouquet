import { useEffect, useRef } from "react";

// Real fireflies glow somewhere between lime, yellow and amber, so each one gets a "tone" (0, 1 or 2).
// Every tone is [core, mid, rim]: a near-white hot centre, a saturated body, and a soft coloured halo.
const TONES = [
  ["#f6ffd6", "#b9ff4f", "#5fe02b"], // lime
  ["#fffbd2", "#ffe65e", "#f2b31f"], // golden yellow
  ["#fff1d6", "#ffc247", "#ff8a1f"], // warm amber
];

// A firefly (a tiny glowing light) at night. It flies the same kind of tilted ellipse as <Butterfly />: on the near
// half of the loop it passes in front of the bouquet (a little bigger), on the far half it slips behind it. With
// `wander` it instead drifts lazily all over the stage. It glows and pulses on its own rhythm (`blink` is the length
// of one pulse in seconds, `delay` offsets it so a group never blinks in unison). Put it inside a positioned box the
// same size as the bouquet's canvas. With reduced motion it simply rests and glows steadily.
export default function Firefly({ phase = 0, speed = 0.3, rx = 0.46, ry = 0.14, tilt = -0.14, cy = 0.4, blink = 2.6, delay = 0, wander = false, front = true, ax = 0.4, ay = 0.4, fx = 0.2, fy = 0.17, tone = 0 }) {
  const box = useRef(null);

  useEffect(() => {
    const el = box.current;
    const parent = el.parentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf;
    const place = (t) => {
      const w = parent.clientWidth, h = parent.clientHeight;
      if (wander) {
        // Scattered fireflies drift lazily all over the stage, over the flowers or behind them (`front`), not on a loop.
        // Two slow sines per axis, plus a quick little jitter so the flight looks hovering and darting, not gliding.
        const x = w * (0.5 + ax * Math.sin(t * fx + phase) * 0.8 + ax * 0.2 * Math.sin(t * fx * 2.7 + phase * 3))
          + Math.sin(t * 2.3 + phase * 4) * w * 0.006;
        const y = h * (0.46 + ay * Math.sin(t * fy + phase * 1.7) * 0.8 + ay * 0.2 * Math.sin(t * fy * 3.1 + phase * 2))
          + Math.sin(t * 1.9 + phase * 6) * h * 0.008;
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${(w / 580) * (0.75 + 0.25 * Math.sin(t * 0.6 + phase))})`;
        el.style.zIndex = front ? 20 : 0;
        return;
      }
      // The speed breathes a little (`a` is the angle round the loop), so the firefly speeds up and dawdles as it goes.
      const a = phase + t * speed + 0.3 * Math.sin(t * 0.7 + phase * 3);
      const ex = rx * w * Math.cos(a), ey = ry * h * Math.sin(a);
      // a lazy drift on top of the loop, so the path wanders like a real firefly instead of tracing a perfect ellipse
      const wob = Math.sin(t * 1.3 + phase * 5) * h * 0.018;
      const x = w * 0.5 + ex * Math.cos(tilt) - ey * Math.sin(tilt) + Math.cos(t * 0.9 + phase * 2) * w * 0.006;
      const y = h * cy + ex * Math.sin(tilt) + ey * Math.cos(tilt) + wob;
      // (named `inFront`, not `front`, so it doesn't shadow the prop above)
      const inFront = Math.sin(a) >= 0;
      const scale = (inFront ? 1 : 0.8) * (w / 580) * (0.9 + 0.1 * Math.sin(a));
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
      el.style.zIndex = inFront ? 20 : 0;
    };
    if (reduce) {
      place(2.2);
      const onResize = () => place(2.2);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
    const t0 = performance.now();
    const tick = (now) => {
      place((now - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, speed, rx, ry, tilt, cy, wander, front, ax, ay, fx, fy]);

  const id = useRef(`fg${Math.random().toString(36).slice(2, 8)}`).current;
  const pulse = { animationDuration: `${blink}s`, animationDelay: `${-delay}s` };
  const [core, mid, rim] = TONES[tone % TONES.length];

  return (
    <div ref={box} className="firefly pointer-events-none absolute left-0 top-0" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" style={{ overflow: "visible" }}>
        <defs>
          <radialGradient id={`${id}h`}>
            <stop offset="0" stopColor={rim} stopOpacity="0.35" />
            <stop offset="0.5" stopColor={rim} stopOpacity="0.12" />
            <stop offset="1" stopColor={rim} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}g`}>
            <stop offset="0" stopColor={core} stopOpacity="1" />
            <stop offset="0.25" stopColor={mid} stopOpacity="0.75" />
            <stop offset="0.6" stopColor={rim} stopOpacity="0.25" />
            <stop offset="1" stopColor={rim} stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* a wide, faint halo that lights up the flowers around it, a brighter glow inside it, and a hot little lamp */}
        <circle className="fg-halo" cx="12" cy="12" r="22" fill={`url(#${id}h)`} style={pulse} />
        <circle className="fg-glow" cx="12" cy="12" r="11" fill={`url(#${id}g)`} style={pulse} />
        <circle className="fg-lamp" cx="12" cy="12" r="2.4" fill={core} style={pulse} />
      </svg>
    </div>
  );
}