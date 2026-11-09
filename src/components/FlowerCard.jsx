import { useEffect, useRef } from "react";
import { W, H, buildScene, render } from "../lib/scene";
import { buildMatrix } from "../lib/qr";
import { buildSprites } from "../lib/sprites";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt";
const PW = 360; // preview resolution in px; shown at roughly a third of that so it stays sharp on high-DPI screens
const PH = Math.round((PW * H) / W);

// One small bouquet is shared by every preview, so the cards differ only by flower and colour.
let shared;
const previewScene = () => (shared ??= buildScene("bloomcode", buildMatrix("bloomcode")));

// A finished bouquet of one flower in one colour, drawn with the same renderer as the main stage.
export function BouquetPreview({ flower, color, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    render(ref.current.getContext("2d"), previewScene(), buildSprites(flower, color), 1, 0, PW / W);
  }, [flower, color]);
  return <canvas ref={ref} width={PW} height={PH} aria-hidden="true" className={`block h-auto w-full ${className}`} />;
}

// A selectable arrangement: its bouquet is the picture, its name sits underneath.
export default function FlowerCard({ name, color, selected, onSelect }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`group flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-2xl border bg-white p-1.5 pb-2.5 text-[15px] transition duration-300 motion-reduce:transition-none ${focus} ${
        selected
          ? "border-ink font-bold shadow-[0_10px_28px_rgba(20,23,31,.14)]"
          : "border-line font-medium hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-[0_10px_24px_rgba(20,23,31,.10)] motion-reduce:hover:translate-y-0"
      }`}
    >
      <span className="block w-full overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_50%_40%,#fcf7f8_0%,#ffffff_72%)]">
        <BouquetPreview flower={name} color={color} className="origin-[50%_52%] scale-[1.26] transition-transform duration-500 ease-out group-hover:scale-[1.32] motion-reduce:transition-none motion-reduce:group-hover:scale-[1.26]" />
      </span>
      {name}
    </button>
  );
}
