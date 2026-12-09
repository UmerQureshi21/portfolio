// Zoomed-in About section on desktop: a grid of tiles that fills the screen under the title.
//
//   ┌──────────┬────────────────────────┐
//   │ headshot │ bio                    │   row 1 (height = headshot at map-frame shape)
//   ├──────────┼───────────────┬────────┤
//   │ facts    │ photos        │ hobbies│   row 2 (the rest of the screen)
//   └──────────┴───────────────┴────────┘
//
// Sizes come from CSS variables set by MapJourney (see bentoLayout), so the headshot tile
// sits exactly where the camera puts the map frame. The headshot itself is passed in.
// On smaller screens MapJourney sets data-bento-compact-top / -bottom on the section when
// that row runs short, and the bento-* classes get a tighter style (see index.css).
import type { ReactNode } from "react";
import { aboutContent } from "../content/aboutContent";

// "[...]" = placeholder text still to be filled in: shown faded and italic.
function Fill({ text }: { text: string }) {
  return /^\[.*\]$/.test(text) ? <span className="italic opacity-45">{text}</span> : <>{text}</>;
}

function Tile({ title, className = "", children }: { title?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`min-h-0 overflow-hidden rounded-2xl bg-[var(--ivory)] p-6 bento-tile shadow-2xl flex flex-col ${className}`}>
      {title && <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-[var(--leather)]">{title}</p>}
      {children}
    </div>
  );
}

export default function AboutBento({ headshot }: { headshot: ReactNode }) {
  const { eyebrow, bio, facts, photos, hobbies } = aboutContent;
  return (
    <div
      className="grid h-full w-full text-[var(--brown)]"
      style={{
        gap: "var(--bento-gap)",
        gridTemplateColumns: "var(--bento-c1) var(--bento-c2) var(--bento-c3)",
        gridTemplateRows: "var(--bento-r1) var(--bento-r2)",
      }}
    >
      {headshot}

      <Tile className="col-span-2 justify-center !px-8">
        <p className={`text-xs font-medium uppercase tracking-[0.18em] text-[var(--leather)] bento-eyebrow`}>{eyebrow}</p>
        <h2 className={`mt-2 text-[2.5rem] font-semibold leading-[1.05] tracking-tight bento-name`}>Umer Qureshi</h2>
        <div className={`mt-3 flex flex-col gap-2 text-[15px] leading-relaxed bento-bio`}>
          {bio.map((p, i) => (
            <p key={i}>
              <Fill text={p} />
            </p>
          ))}
        </div>
      </Tile>

      <Tile title="Quick facts">
        <dl className={`flex flex-1 flex-col justify-evenly gap-2 text-[14px] bento-facts`}>
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-[var(--leather)]">{f.label}</dt>
              <dd className="font-medium leading-snug">
                <Fill text={f.value} />
              </dd>
            </div>
          ))}
        </dl>
      </Tile>

      <Tile title="Photos">
        <div className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${photos.length}, 1fr)` }}>
          {photos.map((p, i) => (
            <figure key={i} data-photo className="flex min-h-0 flex-col gap-1.5">
              {p.src ? (
                <img src={p.src} alt="" className="min-h-0 flex-1 w-full rounded-xl object-cover" />
              ) : (
                <div className="flex min-h-0 flex-1 items-center justify-center rounded-xl border-2 border-dashed border-[var(--gold)] bg-[color-mix(in_srgb,var(--parchment)_35%,transparent)] text-[var(--leather)]">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="9" cy="9" r="2" />
                    <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                  </svg>
                </div>
              )}
              {/* fixed two-line height, so photos line up whatever the caption length */}
              <figcaption className="h-[2.75em] overflow-hidden text-[12px] leading-snug">
                <Fill text={p.caption} />
              </figcaption>
            </figure>
          ))}
        </div>
      </Tile>

      <Tile title="Hobbies">
        <ul className="flex flex-1 flex-col justify-evenly gap-2 bento-hobbies">
          {hobbies.map((h, i) => (
            <li key={i} className="border-l-2 border-[var(--gold)] pl-3">
              <p className="text-[15px] font-semibold leading-tight">
                <Fill text={h.name} />
              </p>
              <p className="text-[13px] leading-snug opacity-80">
                <Fill text={h.note} />
              </p>
            </li>
          ))}
        </ul>
      </Tile>
    </div>
  );
}
