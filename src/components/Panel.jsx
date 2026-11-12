import { FLOWERS, COLORS } from "../lib/palettes";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun";
const rule = "mx-0.5 my-3 h-px border-0 bg-line";

const icon = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };

function BloomIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" {...icon}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="12" cy="6.2" rx="2.2" ry="3.2" transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="1.6" />
    </svg>
  );
}
const LinkIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...icon}>
    <path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.2 1.2" />
    <path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 12 21.1l1.2-1.2" />
  </svg>
);
const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...icon}>
    <path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5" />
    <path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17" />
  </svg>
);
const ImageIcon = () => (
  <svg viewBox="0 0 24 24" width="19" height="19" {...icon}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m4 17 5-4.5 3.5 3L15 13l5 4.5" />
  </svg>
);
const outline = `flex min-h-14 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-line bg-card px-2 text-base sm:gap-2.5 sm:text-[17px] font-medium text-ink transition-colors hover:bg-peach/60 ${focus}`;

export default function Panel({ draft, onDraft, problem, flower, onFlower, color, onColor, onFile, onCopy, onDownload }) {
  return (
    <aside className="flex w-full min-[1000px]:mt-20 max-w-[460px] flex-col rounded-[28px] border border-line bg-card p-3.5 shadow-[0_10px_36px_rgba(80,50,20,.12)]">
      <div className="relative">
        <label htmlFor="source" className="sr-only">Link or text</label>
        <input
          id="source"
          type="text"
          value={draft}
          maxLength={1000}
          placeholder="Paste a link or text"
          onChange={(e) => onDraft(e.target.value)}
          aria-invalid={!!problem}
          aria-describedby={problem ? "problem" : undefined}
          className={`min-h-12 w-full rounded-full border border-line bg-paper pl-5 pr-14 text-[17px] text-ink placeholder:text-muted ${focus}`}
        />
        <label
          title="Read from a QR image"
          className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-peach hover:text-sun focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-sun"
        >
          <ImageIcon />
          <span className="sr-only">Read from a QR image</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      {problem && <p id="problem" role="alert" className="mx-4 mt-2 text-sm text-danger">{problem}</p>}

      <hr className={rule} />

      <div role="group" aria-label="Flower" className="flex flex-wrap gap-1">
        {FLOWERS.map((f) => {
          const on = f === flower;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={on}
              onClick={() => onFlower(f)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[17px] transition-colors ${focus} ${on ? "bg-peach font-bold text-sun" : "font-medium text-muted hover:text-ink"}`}
            >
              <BloomIcon />
              {f}
            </button>
          );
        })}
      </div>

      <hr className={rule} />

      <div role="group" aria-label="Color" className="flex flex-wrap gap-x-1 gap-y-1.5">
        {Object.entries(COLORS).map(([name, c]) => {
          const on = name === color;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => onColor(name)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-base transition-colors ${focus} ${on ? "bg-peach font-bold text-ink" : "font-medium text-muted hover:text-ink"}`}
            >
              <span className="size-3.5 rounded-full" style={{ background: c.dot }} aria-hidden="true" />
              {name}
            </button>
          );
        })}
      </div>

      <hr className={rule} />

      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onCopy} className={outline}><LinkIcon />Copy link</button>
        <button type="button" onClick={onDownload} className={outline}><DownloadIcon />Download image</button>
      </div>
      <p className="m-0 mt-3 text-center text-[13px] text-muted">Runs in your browser. Nothing is uploaded.</p>
    </aside>
  );
}