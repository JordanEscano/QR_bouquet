import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Stage from "./components/Stage";
import Panel from "./components/Panel";
import Butterfly from "./components/Butterfly";
import Firefly from "./components/Firefly";
import { buildMatrix, decodeFile } from "./lib/qr";
import { buildScene } from "./lib/scene";
import { buildSprites } from "./lib/sprites";
import { COLORS, FLOWERS } from "./lib/palettes";

const readHash = () => Object.fromEntries(new URLSearchParams(location.hash.slice(1)));

// The lily logo. Its outlines are black, so in night mode it gets a thin light outline (see .logo-night in index.css)
// instead of a plate behind it. It stays a transparent sticker on the dark page.
function Logo() {
  return (
    <img
      src="/logo.png"
      alt="Bloomcode Logo"
      className="logo-night h-14 w-auto object-contain min-[1000px]:h-[4.5rem] [@media(max-height:700px)]:h-12"
    />
  );
}

// One round button: it shows the sun in light mode; click it and the sun turns into a half moon (and back again).
function ThemeToggle({ dark, onToggle }) {
  const icon = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const swap = "absolute size-[22px] transition-all duration-500 ease-out motion-reduce:transition-none";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={onToggle}
      className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-card text-sun transition-colors hover:bg-peach focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun"
    >
      <svg {...icon} className={`${swap} ${dark ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"}`}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
      </svg>
      <svg {...icon} className={`${swap} ${dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0"}`}>
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
      </svg>
    </button>
  );
}

// Fireflies for the night: each has its own loop, speed and blink so they never move or glow together.
// Spread by simple formulas so the pattern looks random but is the same on every load.
const ORBITING = Array.from({ length: 12 }, (_, i) => ({
  phase: (i * 2.399) % 6.283, // golden-angle spacing around the loop
  speed: (0.18 + ((i * 7) % 11) * 0.025) * (i % 2 ? -1 : 1),
  rx: 0.38 + ((i * 5) % 9) * 0.018,
  ry: 0.09 + ((i * 3) % 7) * 0.016,
  tilt: -0.28 + ((i * 4) % 8) * 0.04,
  cy: 0.3 + ((i * 3) % 8) * 0.025,
  blink: 2 + ((i * 5) % 7) * 0.35,
  delay: (i * 1.37) % 4,
  tone: [0, 1, 0, 2, 1, 0][i % 6],
}));
// Scattered ones wander over the whole stage; most drift in front of the flowers, a few behind.
const SCATTERED = Array.from({ length: 14 }, (_, i) => ({
  wander: true,
  front: i % 4 !== 3,
  phase: 0.7 + i * 1.913,
  ax: 0.3 + ((i * 3) % 5) * 0.04,
  ay: 0.3 + ((i * 2) % 5) * 0.05,
  fx: 0.12 + ((i * 7) % 9) * 0.02,
  fy: 0.1 + ((i * 5) % 8) * 0.022,
  blink: 2 + ((i * 3) % 7) * 0.4,
  delay: (i * 1.9) % 4,
  tone: [1, 0, 0, 1, 2, 0, 1][i % 7],
}));
const FIREFLIES = [...ORBITING, ...SCATTERED];

const readTheme = () => {
  try {
    const saved = localStorage.getItem("bloomcode-theme");
    if (saved === "dark" || saved === "light") return saved === "dark";
  } catch { /* storage can be blocked; fall through to the system setting */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

export default function App() {
  const init = useRef(readHash()).current;
  const [draft, setDraft] = useState(init.d || "https://example.com");
  const [value, setValue] = useState(draft);
  const [flower, setFlower] = useState(FLOWERS.includes(init.f) ? init.f : FLOWERS[0]);
  const [color, setColor] = useState(COLORS[init.c] ? init.c : "Marigold");
  const [mode, setMode] = useState(init.v === "qr" ? "qr" : "bouquet");
  const [dark, setDark] = useState(readTheme);
  const [toast, setToast] = useState("");
  const [fileError, setFileError] = useState("");
  const [drag, setDrag] = useState(false);
  const stage = useRef(null);
  const getYaw = () => stage.current?.getYaw?.() ?? 0;
  const fliers = useRef(null); // the box the butterflies / fireflies fly in (only there in the bouquet view)
  const good = useRef(null);
  const toastTimer = useRef();

  useEffect(() => {
    const id = setTimeout(() => setValue(draft.trim()), 300);
    return () => clearTimeout(id);
  }, [draft]);

  const matrix = useMemo(() => {
    if (!value) return { err: "Enter a link or some text to start." };
    try {
      return { m: buildMatrix(value) };
    } catch {
      return { err: "That is too long for a QR code. Shorten it and try again." };
    }
  }, [value]);

  const scene = useMemo(() => (matrix.m ? buildScene(value, matrix.m) : null), [value, matrix]);
  if (scene) good.current = scene;
  const sprites = useMemo(() => buildSprites(flower, color), [flower, color]);

  // The address bar always holds the current bouquet, so "Copy link" just copies it.
  useEffect(() => {
    history.replaceState(null, "", "#" + new URLSearchParams({ d: value, f: flower, c: color, v: mode }));
  }, [value, flower, color, mode]);

  // The theme is a class on <html>; index.css turns it into colours. It is applied before paint so there is no flash.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try { localStorage.setItem("bloomcode-theme", dark ? "dark" : "light"); } catch { /* ignore */ }
  }, [dark]);

  const say = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      say("Link copied");
    } catch {
      say("Couldn't copy. Copy the address bar instead.");
    }
  };

  const download = async () => {
    const blob = await stage.current?.exportPng(fliers.current);
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = mode === "bouquet" ? "bloomcode-bouquet.png" : "bloomcode-qr.png";
    a.click();
    URL.revokeObjectURL(a.href);
    say("Image saved");
  };

  const readFile = async (file) => {
    if (!file) return;
    setFileError("");
    try {
      const text = await decodeFile(file);
      if (text) {
        setDraft(text);
        setValue(text);
      } else setFileError("No QR code found in that image. Try a sharper, closer crop.");
    } catch {
      setFileError("That file couldn't be opened as an image.");
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-paper transition-colors duration-500 min-[1000px]:h-dvh min-[1000px]:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between px-6 pt-4 md:px-12">
        <Logo />
        <ThemeToggle dark={dark} onToggle={() => setDark((d) => !d)} />
      </header>

      <main className="flex flex-wrap items-start justify-center gap-8 px-6 pb-8 pt-2 md:px-12 min-[1000px]:min-h-0 min-[1000px]:flex-1 min-[1000px]:flex-nowrap min-[1000px]:items-stretch min-[1000px]:pb-6">
        <section
          className={`relative flex min-w-0 flex-1 basis-[480px] flex-col items-center rounded-3xl transition-shadow min-[1000px]:min-h-0 min-[1000px]:basis-0 min-[1000px]:justify-center ${drag ? "ring-4 ring-sun/40" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files?.[0]); }}
        >
          <div className="relative w-full max-w-[580px] min-[1000px]:aspect-[520/580] min-[1000px]:h-full min-[1000px]:max-h-[640px] min-[1000px]:w-auto min-[1000px]:max-w-full">
            <div className="relative z-10">
            <Stage ref={stage} scene={good.current} sprites={sprites} mode={mode} onToggle={() => setMode((m) => (m === "qr" ? "bouquet" : "qr"))} />
            </div>
            {mode === "bouquet" && (
              <div ref={fliers} key={dark ? "night" : "day"} className="pointer-events-none absolute inset-x-0 top-0 aspect-[520/580]" aria-hidden="true">
                {dark ? (
                  FIREFLIES.map((f, i) => <Firefly key={i} {...f} />)
                ) : (
                  <>
                    <Butterfly color={COLORS[color].dot} start={0.6} speed={0.34} restiness={0.35} getYaw={getYaw} />
                    <Butterfly color="#ffffff" stroke="#d9cec5" start={3.9} speed={-0.27} restiness={0.9} getYaw={getYaw} />
                  </>
                )}
              </div>
            )}
            <p className="pointer-events-none relative z-30 m-0 flex justify-center px-1 sm:absolute sm:inset-x-0 sm:bottom-1 sm:px-0">
              <span className="max-w-full rounded-full bg-card px-5 py-1.5 text-center font-code text-[13px] font-semibold leading-tight text-muted min-[380px]:text-sm sm:whitespace-nowrap sm:px-6 sm:py-2.5 sm:text-[15px] shadow-[0_4px_18px_rgba(80,50,20,.14)] dark:shadow-[0_4px_18px_rgba(0,0,0,.5)]">
                {mode === "qr" ? "Tap the code to gather a bouquet" : "Tap the bouquet to bloom a QR code"}
              </span>
            </p>
          </div>
        </section>

        <Panel
          draft={draft} onDraft={setDraft} problem={matrix.err || fileError}
          flower={flower} onFlower={setFlower} color={color} onColor={setColor}
          onFile={readFile} onCopy={copy} onDownload={download}
        />
      </main>

      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2">
        {toast && <div className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper shadow-lg">{toast}</div>}
      </div>
    </div>
  );
}