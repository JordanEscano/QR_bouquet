import { useEffect, useMemo, useRef, useState } from "react";
import Stage from "./components/Stage";
import Panel from "./components/Panel";
import Butterfly from "./components/Butterfly";
import { buildMatrix, decodeFile } from "./lib/qr";
import { buildScene } from "./lib/scene";
import { buildSprites } from "./lib/sprites";
import { COLORS, FLOWERS } from "./lib/palettes";

const readHash = () => Object.fromEntries(new URLSearchParams(location.hash.slice(1)));

function Logo() {
  return (
    <svg width="32" height="32" viewBox="-50 -50 100 100" aria-hidden="true">
      <g fill="#D9822B">
        {[[0, -26], [25, -8], [15, 21], [-15, 21], [-25, -8]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="20" />
        ))}
      </g>
      <circle r="14" fill="#F2C46D" />
      <circle r="6" fill="#B8862B" />
    </svg>
  );
}

export default function App() {
  const init = useRef(readHash()).current;
  const [draft, setDraft] = useState(init.d || "https://example.com");
  const [value, setValue] = useState(draft);
  const [flower, setFlower] = useState(FLOWERS.includes(init.f) ? init.f : FLOWERS[0]);
  const [color, setColor] = useState(COLORS[init.c] ? init.c : "Marigold");
  const [mode, setMode] = useState(init.v === "qr" ? "qr" : "bouquet");
  const [toast, setToast] = useState("");
  const [fileError, setFileError] = useState("");
  const [drag, setDrag] = useState(false);
  const stage = useRef(null);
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
    const blob = await stage.current?.exportPng();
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
    <div className="min-h-screen bg-white">
      <header className="flex items-center px-6 pt-6 md:px-12">
        <div className="flex items-center gap-2.5 text-lg font-bold"><Logo />Bloomcode</div>
      </header>

      <main className="flex flex-wrap items-start justify-center gap-10 px-6 pb-16 pt-2 md:px-12">
        <section
          className={`relative flex min-w-0 flex-1 basis-[480px] flex-col items-center rounded-3xl transition-shadow ${drag ? "ring-4 ring-sun/40" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files?.[0]); }}
        >
          <div className="relative w-full max-w-[580px]">
            <div className="relative z-10">
            <Stage ref={stage} scene={good.current} sprites={sprites} mode={mode} onToggle={() => setMode((m) => (m === "qr" ? "bouquet" : "qr"))} />
            </div>
            {mode === "bouquet" && (
              <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[520/580]" aria-hidden="true">
                <Butterfly color={COLORS[color].dot} start={0.6} speed={0.34} />
                <Butterfly color="#ffffff" stroke="#d9cec5" start={3.9} speed={-0.27} />
              </div>
            )}
            <p className="pointer-events-none absolute inset-x-0 bottom-1 z-30 m-0 flex justify-center">
              <span className="whitespace-nowrap rounded-full bg-white px-5 py-1.5 font-hand text-xl leading-tight text-muted sm:px-6 sm:py-2 sm:text-[22px] shadow-[0_4px_18px_rgba(80,50,20,.14)]">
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
        {toast && <div className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-lg">{toast}</div>}
      </div>
    </div>
  );
}