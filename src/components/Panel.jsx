import { FLOWERS, COLORS } from "../lib/palettes";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun";
const label = "text-[13px] font-semibold uppercase tracking-[0.08em] text-muted";

const icon = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };

// Fallback for any flower that has no drawing of its own below.
function BloomIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" {...icon} strokeWidth={1.7}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="12" cy="6.2" rx="2.2" ry="3.2" transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="1.6" />
    </svg>
  );
}

const FLOWER_DRAWINGS = {
  Tulip: (
    <>
      <path d="M6.5 6.5c0 6 2 9.5 5.5 9.5s5.5-3.5 5.5-9.5l-2.8 2.2L12 5 9.3 8.7z" />
      <path d="M12 16v5" />
    </>
  ),
  Lily: (
    <>
      {[0, 60, 120].map((a) => (
        <ellipse key={a} cx="12" cy="12" rx="2.4" ry="8" transform={`rotate(${a} 12 12)`} />
      ))}
    </>
  ),
  Rose: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="5.2" />
      <path d="M12 12m-1.8 0a1.8 1.8 0 1 1 1.8 1.8" />
    </>
  ),
  Dahlia: (
    <>
      {[0, 45, 90, 135].map((a) => (
        <ellipse key={a} cx="12" cy="12" rx="1.8" ry="8.5" transform={`rotate(${a} 12 12)`} />
      ))}
    </>
  ),
};

function FlowerIcon({ name }) {
  const drawing = FLOWER_DRAWINGS[name];
  if (!drawing) return <BloomIcon />;
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" {...icon} strokeWidth={1.7}>
      {drawing}
    </svg>
  );
}

const LinkIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...icon} strokeWidth={1.8}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </svg>
);
const CopyIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...icon} strokeWidth={2}>
    <rect x="9" y="9" width="11" height="11" rx="3" />
    <path d="M5 15V7a3 3 0 0 1 3-3h8" />
  </svg>
);
const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...icon} strokeWidth={1.9}>
    <path d="M12 4v11" />
    <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
    <path d="M5 19.5h14" />
  </svg>
);
const ImageIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" {...icon}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m4 17 5-4.5 3.5 3L15 13l5 4.5" />
  </svg>
);
const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" {...icon} strokeWidth={1.9}>
    <rect x="5" y="11" width="14" height="9" rx="3" />
    <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
  </svg>
);

const accentText = "text-[#9a4f08] dark:text-sun";
const primary = `flex min-h-14 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[18px] border-0 bg-[#a85a0c] px-2 text-[17px] font-bold text-white transition-[filter] hover:brightness-110 dark:bg-sun dark:text-paper ${focus}`;
const outline = `flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[18px] border border-line bg-paper px-2 text-base font-semibold text-ink transition-colors hover:bg-peach/60 sm:text-[16px] ${focus}`;

export default function Panel({ draft, onDraft, problem, flower, onFlower, color, onColor, onFile, onCopy, onDownload }) {
  return (
    <aside className="flex w-full max-w-[460px] flex-col gap-7 rounded-[32px] border border-line bg-card p-6 shadow-[0_24px_60px_rgba(80,50,20,.12)] sm:p-7 min-[1000px]:max-h-full min-[1000px]:self-center min-[1000px]:overflow-y-auto [@media(min-width:1000px)_and_(max-height:820px)]:gap-4 [@media(min-width:1000px)_and_(max-height:820px)]:p-5">
      <div className="flex flex-col gap-2.5">
        <label htmlFor="source" className={label}>Link or text</label>
        <div
          className={`flex h-14 items-center gap-3 rounded-[18px] border bg-paper pl-[18px] pr-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sun ${problem ? "border-danger" : "border-line"}`}
        >
          <span className="shrink-0 text-muted"><LinkIcon /></span>
          <input
            id="source"
            type="text"
            value={draft}
            maxLength={1000}
            placeholder="Paste a link or text"
            onChange={(e) => onDraft(e.target.value)}
            aria-invalid={!!problem}
            aria-describedby={problem ? "problem" : undefined}
            className="min-w-0 flex-1 border-0 bg-transparent text-[17px] font-medium text-ink outline-none placeholder:text-muted"
          />
          <label
            title="Read from a QR image"
            className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-[14px] bg-peach transition-[filter] hover:brightness-95 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-sun ${accentText}`}
          >
            <ImageIcon />
            <span className="sr-only">Read from a QR image</span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        {problem ? (
          <p id="problem" role="alert" className="m-0 text-sm text-danger">{problem}</p>
        ) : (
          <p className="m-0 text-sm text-muted">Paste a link, type some text, or add a QR image.</p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className={label}>Flower</div>
        <div role="group" aria-label="Flower" className="grid grid-cols-4 gap-2.5">
          {FLOWERS.map((f) => {
            const on = f === flower;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => onFlower(f)}
                className={`flex h-[84px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border-2 text-[15px] transition-colors ${focus} ${
                  on
                    ? `border-sun bg-peach font-bold ${accentText}`
                    : "border-transparent bg-line/70 font-semibold text-ink/75 hover:text-ink"
                }`}
              >
                <FlowerIcon name={f} />
                {f}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3.5">
        <div className="flex items-baseline justify-between">
          <div className={label}>Colour</div>
          <div className={`text-base font-bold ${accentText}`}>{color}</div>
        </div>
        <div role="group" aria-label="Color" className="grid grid-cols-7">
          {Object.entries(COLORS).map(([name, c]) => {
            const on = name === color;
            return (
              <button
                key={name}
                type="button"
                aria-label={name}
                aria-pressed={on}
                title={name}
                onClick={() => onColor(name)}
                className={`group flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border-0 bg-transparent p-0 ${focus}`}
              >
                <span
                  aria-hidden="true"
                  className="size-8 rounded-full transition-transform group-hover:scale-110 sm:size-10"
                  style={{
                    background: c.dot,
                    boxShadow: on ? `0 0 0 3px var(--color-card), 0 0 0 5px ${c.dot}` : undefined,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <button type="button" onClick={onCopy} className={primary}><CopyIcon />Copy link</button>
        <button type="button" onClick={onDownload} className={outline}><DownloadIcon />Download image</button>
      </div>

      <p className="m-0 flex items-center justify-center gap-2 text-sm text-muted">
        <LockIcon />
        Runs in your browser. Nothing is uploaded.
      </p>
    </aside>
  );
}