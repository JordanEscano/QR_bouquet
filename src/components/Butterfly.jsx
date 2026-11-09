import { useEffect, useRef } from "react";

const WING = "M30 24 C26 8 8 4 5 14 C3 22 16 27 30 25 Z M30 25 C18 27 10 36 16 42 C22 46 29 37 30 25 Z";
const TAU = Math.PI * 2;

// One butterfly circling the bouquet. It flies a tilted ellipse around the dome's centre: on the near half of the
// loop it passes in front of the bouquet (and looks a little bigger), on the far half it slips behind it.
// `layer` is the stacking level of the bouquet itself; the butterfly sits just above it in front and below it behind.
// Put it inside a positioned box the same size as the bouquet's canvas. With reduced motion it simply rests.
export default function Butterfly({ color, stroke, phase = 0, speed = 0.35, rx = 0.46, ry = 0.14, tilt = -0.14 }) {
  const box = useRef(null);

  useEffect(() => {
    const el = box.current;
    const parent = el.parentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf;
    const place = (t) => {
      const w = parent.clientWidth, h = parent.clientHeight;
      const a = phase + t * speed;
      const ex = rx * w * Math.cos(a), ey = ry * h * Math.sin(a);
      const x = w * 0.5 + ex * Math.cos(tilt) - ey * Math.sin(tilt);
      const y = h * 0.4 + ex * Math.sin(tilt) + ey * Math.cos(tilt) + Math.sin(t * 2.1 + phase * 3) * h * 0.012;
      // heading: the direction of travel along the loop (the artwork points up, so add a quarter turn)
      const dx = -rx * w * Math.sin(a) * Math.sign(speed), dy = ry * h * Math.cos(a) * Math.sign(speed);
      const hx = dx * Math.cos(tilt) - dy * Math.sin(tilt), hy = dx * Math.sin(tilt) + dy * Math.cos(tilt);
      const heading = Math.atan2(hy, hx) + Math.PI / 2;
      const front = Math.sin(a) >= 0;
      const scale = (front ? 1 : 0.8) * (w / 580) * (0.9 + 0.1 * Math.sin(a));
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${heading}rad) scale(${scale})`;
      el.style.zIndex = front ? 20 : 0;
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
  }, [phase, speed, rx, ry, tilt]);

  return (
    <div ref={box} className="butterfly pointer-events-none absolute left-0 top-0" aria-hidden="true">
      <svg viewBox="0 0 60 48" width="74" height="59" style={{ overflow: "visible", filter: "drop-shadow(0 2px 3px rgba(80,50,20,.22))" }}>
        <g className="wings" fill={color} stroke={stroke} strokeWidth={stroke ? 0.9 : 0} strokeLinejoin="round">
          <path d={WING} />
          <path d={WING} transform="translate(60 0) scale(-1 1)" />
        </g>
        <ellipse cx="30" cy="25" rx="1.6" ry="9" fill="#5a3418" />
        <path d="M29 16 C27 11 25 9 23 8 M31 16 C33 11 35 9 37 8" stroke="#5a3418" strokeWidth="0.9" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}
