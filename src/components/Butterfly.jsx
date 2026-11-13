import { useEffect, useRef } from "react";

const WING = "M30 24 C26 8 8 4 5 14 C3 22 16 27 30 25 Z M30 25 C18 27 10 36 16 42 C22 46 29 37 30 25 Z";
const TAU = Math.PI * 2;

// The flight is worked out in the same units as the bouquet's canvas (520 x 580, see scene.js), so a butterfly can
// land on the dome the flowers sit on. DOME must match the one in scene.js.
const SW = 520;
const SH = 580;
const DOME = { cx: 260, cy: 266, rx: 190, ry: 158 };

// How the wings move in each phase: beats per second, how far they swing, and where they sit between open (1) and closed.
const BACK_R = DOME.rx + 45; // how far out to the side it goes before swinging round behind the bouquet

const FLAP = { freq: 3, amp: 0.34, mid: 0.66 }; // a burst of wingbeats
const GLIDE = { freq: 1, amp: 0.03, mid: 0.96 }; // wings held open
const REST = { freq: 0.55, amp: 0.3, mid: 0.68 }; // slowly opening and closing on a flower

// Is a spot on the canvas over the bouquet or its pot (with a margin for the flowers that stick out)?
const overBouquet = (x, y) =>
  ((x - DOME.cx) / (DOME.rx + 30)) ** 2 + ((y - DOME.cy) / (DOME.ry + 30)) ** 2 < 1 || (y > 360 && Math.abs(x - DOME.cx) < 70);

// Overall speed of the flying: 1 is the old pace, lower is slower and calmer.
const PACE = 0.75;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const turn = (to, from) => Math.atan2(Math.sin(to - from), Math.cos(to - from)); // shortest way round, in radians

// Where a spot on the dome (ux, uy, uz) is on the canvas once the bouquet has turned by `yaw`; z > 0 faces us.
const flowerAt = (f, yaw) => {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const x3 = f.ux * cs + f.uz * sn, z3 = -f.ux * sn + f.uz * cs;
  return { x: DOME.cx + DOME.rx * x3 * 0.95, y: DOME.cy - DOME.ry * f.uy * 0.95, z: z3 };
};

// One butterfly's flight, as a small state machine with no React in it:
//   fly      wanders on a drifting path (curving, doubling back, darting), flapping in bursts and gliding between them
//   approach heads for a flower on the front of the bouquet
//   rest     sits on that flower, wings slowly opening and closing, and turns with the bouquet
//   swing    flies out to one side of the bouquet, then
//   back     goes round behind it (hidden by the flowers for a few seconds) and comes out on the other side
// step(dt, t, yaw) moves it on by dt seconds and returns where it is and how it looks.
export function createFlight({ seed = 0, speed = 0.35, restiness = 0.5, canLand = true } = {}) {
  const sp = clamp(Math.abs(speed) / 0.3, 0.6, 1.5) * PACE;
  const s = {
    x: DOME.cx + 210 * Math.cos(seed),
    y: 220 + 110 * Math.sin(seed),
    vx: 0, vy: 0, heading: 0, scale: 1, front: true,
    mode: "fly", flower: null, restUntil: 0, restHeading: 0, giveUp: 0,
    nextLand: rand(5, 9), nextBack: rand(25, 35), dartAt: rand(1.5, 3),
    dir: 1, backY: 235, backDur: 6, u: 0, offX: 0, offY: 0,
    flapping: true, flapUntil: rand(1, 2.5), phase: rand(0, TAU), ...FLAP,
  };

  const depart = () => {
    const ox = s.x - DOME.cx, oy = s.y - DOME.cy - 40, d = Math.hypot(ox, oy) || 1;
    s.vx = (ox / d) * 70;
    s.vy = (oy / d) * 70 - 40; // pushes off outward and upward
    s.mode = "fly";
    s.flower = null;
    s.flapping = true;
    s.flapUntil = s.t + 2.5;
    s.nextLand = s.t + rand(9, 16) / (0.5 + restiness);
  };

  function step(dt, t, yaw) {
    s.t = t;
    let params;
    if (s.mode === "rest") {
      const f = flowerAt(s.flower, yaw);
      const k = clamp(dt * 10);
      s.x += (f.x - s.x) * k; // stays put on its flower as the bouquet turns
      s.y += (f.y - s.y) * k;
      s.vx = s.vy = 0;
      s.heading += turn(s.restHeading, s.heading) * clamp(dt * 3);
      s.front = true;
      s.scale += (0.95 - s.scale) * clamp(dt * 3);
      params = REST;
      if (t > s.restUntil || f.z < 0.15) depart();
    } else if (s.mode === "back") {
      s.u += dt / s.backDur;
      const u = Math.min(s.u, 1);
      s.offX *= Math.exp(-dt * 3); // melts away the small gap left over from arriving
      s.offY *= Math.exp(-dt * 3);
      const nx = DOME.cx - s.dir * BACK_R * Math.cos(Math.PI * u) + s.offX;
      const ny = s.backY + 30 * Math.sin(TAU * u) + s.offY;
      if (dt > 0) {
        s.vx = (nx - s.x) / dt;
        s.vy = (ny - s.y) / dt;
      }
      s.x = nx;
      s.y = ny;
      if (Math.hypot(s.vx, s.vy) > 10) s.heading += turn(Math.atan2(s.vy, s.vx) + Math.PI / 2, s.heading) * clamp(dt * 4.5);
      const behind = Math.abs(nx - DOME.cx) < DOME.rx + 25; // behind the bouquet: smaller, and the flowers hide it
      s.front = !behind;
      s.scale += ((behind ? 0.7 : 1) - s.scale) * clamp(dt * 3);
      s.flapping = true;
      params = FLAP;
      if (s.u >= 1) {
        s.mode = "fly";
        s.nextBack = t + rand(35, 55); // trips round the back are rare, so it spends most of its time in front
        s.nextLand = Math.max(s.nextLand, t + 3);
      }
    } else {
      let tx, ty, cruise = 95 * sp;
      if (s.mode === "approach") {
        const f = flowerAt(s.flower, yaw);
        tx = f.x;
        ty = f.y;
        const d = Math.hypot(tx - s.x, ty - s.y);
        cruise = clamp(d * 2, 40, 190) * PACE; // purposeful, then slows down as it arrives
        if (f.z < 0.2 || t > s.giveUp) {
          s.mode = "fly";
          s.nextLand = t + rand(4, 8);
        } else if (d < 12) {
          s.mode = "rest";
          s.restUntil = t + rand(6, 11) * (0.8 + restiness * 0.6); // stays on its flower for a good while
          s.restHeading = rand(-0.4, 0.4);
        }
      } else if (s.mode === "swing") {
        tx = DOME.cx - s.dir * BACK_R;
        ty = s.backY;
        const d = Math.hypot(tx - s.x, ty - s.y);
        cruise = clamp(d * 2, 60, 160) * PACE;
        if (d < 30) {
          s.mode = "back";
          s.u = 0;
          s.backDur = rand(5, 7) / PACE;
          s.offX = s.x - tx;
          s.offY = s.y - ty;
        } else if (t > s.giveUp) {
          s.mode = "fly";
          s.nextBack = t + rand(20, 30);
        }
      } else {
        // a slow, looping target that the butterfly chases and overshoots, so its path curves and doubles back
        tx = DOME.cx + 215 * Math.sin(t * 0.37 * sp + seed) + 60 * Math.sin(t * 1.1 * sp + seed * 2.3);
        ty = 235 + 150 * Math.sin(t * 0.29 * sp + seed * 1.7) + 40 * Math.sin(t * 0.93 * sp + seed * 3.1);
        if (t > s.nextBack) {
          // a trip round the back, starting from whichever side it is nearer to
          s.dir = s.x < DOME.cx ? 1 : -1;
          s.backY = rand(215, 260);
          s.mode = "swing";
          s.giveUp = t + 8;
        } else if (canLand && t > s.nextLand) {
          // choose a spot on the part of the dome that faces us right now
          const uy = rand(0.05, 0.8), rho = Math.sqrt(1 - uy * uy), th = rand(-1, -0.2); // left of centre: the bouquet turns toward the right, so it rides across the face longer
          const x3 = rho * Math.sin(th), z3 = rho * Math.cos(th);
          const cs = Math.cos(yaw), sn = Math.sin(yaw);
          s.flower = { ux: x3 * cs - z3 * sn, uy, uz: x3 * sn + z3 * cs };
          s.mode = "approach";
          s.giveUp = t + 9;
        }
      }

      if (s.mode !== "rest" && s.mode !== "back") {
        const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy) || 1;
        const wobble = Math.sin(t * 5.3 + seed * 3) * 0.35 + Math.sin(t * 2.1 + seed) * 0.4; // flutter off the straight line
        const ang = Math.atan2(dy, dx) + (s.mode === "fly" ? wobble : wobble * clamp(d / 90) * 0.5);
        const mul = s.flapping ? 0.85 + 0.25 * Math.sin(s.phase) : 1.15; // a push with each wingbeat, faster in a glide
        const k = clamp(dt * (s.mode === "approach" ? 4 : 2.2));
        s.vx += (Math.cos(ang) * cruise * mul - s.vx) * k;
        s.vy += (Math.sin(ang) * cruise * mul - s.vy) * k;
        if (s.mode === "fly" && t > s.dartAt) {
          const a = rand(0, TAU); // a sudden dart in a new direction
          s.vx += Math.cos(a) * 60 * PACE;
          s.vy += Math.sin(a) * 60 * PACE;
          s.dartAt = t + rand(2, 5);
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x < 20) { s.x = 20; s.vx = Math.abs(s.vx) * 0.4; }
        if (s.x > SW - 20) { s.x = SW - 20; s.vx = -Math.abs(s.vx) * 0.4; }
        if (s.y < 30) { s.y = 30; s.vy = Math.abs(s.vy) * 0.4; }
        if (s.y > 500) { s.y = 500; s.vy = -Math.abs(s.vy) * 0.4; }
        if (Math.hypot(s.vx, s.vy) > 10) s.heading += turn(Math.atan2(s.vy, s.vx) + Math.PI / 2, s.heading) * clamp(dt * 4.5);

        // Always in front while it is over the bouquet, or it would vanish into the flowers. It only slips behind
        // (smaller, as if farther away) while it is out in the open, where nothing can hide it.
        const front = s.mode === "approach" || overBouquet(s.x, s.y) || Math.sin(t * 0.42 + seed * 2) > -0.3;
        s.front = front;
        s.scale += ((front ? 1 : 0.8) * (0.92 + 0.08 * Math.sin(t * 0.9 + seed)) - s.scale) * clamp(dt * 2.5);

        if (s.mode === "approach" || s.mode === "swing") s.flapping = true;
        else if (t > s.flapUntil) {
          s.flapping = !s.flapping;
          s.flapUntil = t + (s.flapping ? rand(1.6, 3.2) : rand(0.5, 1.2));
        }
        params = s.flapping ? FLAP : GLIDE;
      }
    }

    params = params || (s.mode === "back" ? FLAP : REST); // it has just landed, or just started round the back
    const k2 = clamp(dt * 4);
    s.freq += (params.freq - s.freq) * k2;
    s.amp += (params.amp - s.amp) * k2;
    s.mid += (params.mid - s.mid) * k2;
    s.phase += TAU * s.freq * dt;
    const bob = s.mode === "fly" && s.flapping ? Math.sin(s.phase) * 3 : 0; // rises a little on each wingbeat
    return { x: s.x, y: s.y + bob, heading: s.heading, scale: s.scale, front: s.front, wing: s.mid + s.amp * Math.cos(s.phase), mode: s.mode };
  }

  return { step };
}

// One butterfly over the bouquet. Put it inside a positioned box the same size as the bouquet's canvas.
// `getYaw` returns how far the bouquet has turned, so the butterfly can land on a flower and turn with it (without it, it
// just wanders). `restiness` (0 to 1) is how often it stops to rest. With reduced motion it simply rests in place.
export default function Butterfly({ color, stroke, phase = 0, start, speed = 0.35, restiness = 0.5, getYaw }) {
  const box = useRef(null);
  const yawOf = useRef(getYaw);
  yawOf.current = getYaw;

  useEffect(() => {
    const el = box.current;
    const parent = el.parentElement;
    const wings = el.querySelector(".wings");
    wings.style.animation = "none"; // the wing beat is driven from here, not by the CSS animation
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (f) => {
      const w = parent.clientWidth, k = w / SW;
      el.style.transform = `translate(${f.x * k}px, ${f.y * k}px) translate(-50%, -50%) rotate(${f.heading}rad) scale(${f.scale * (w / 580)})`;
      wings.style.transform = `scaleX(${f.wing})`;
      el.style.zIndex = f.front ? 20 : 0;
    };

    if (reduce) {
      const rest = { x: 330, y: 215, heading: 0.4, scale: 1, front: true, wing: 1 };
      draw(rest);
      const onResize = () => draw(rest);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }

    const flight = createFlight({ seed: start ?? phase, speed, restiness, canLand: !!yawOf.current });
    const t0 = performance.now();
    let last = t0, raf;
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      draw(flight.step(dt, (now - t0) / 1000, yawOf.current ? yawOf.current() : 0));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, start, speed, restiness]);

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