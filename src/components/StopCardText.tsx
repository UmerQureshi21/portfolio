// Text of a section card on the /map desktop journey:
//   EYEBROW · small caps (optional)
//   body
//   Title (large, optional)
//   FOOTNOTE · small caps (optional)
import type { Stop } from "./journeyStops";

export default function StopCardText({ stop }: { stop: Stop }) {
  return (
    <div className="flex flex-col gap-4 text-[var(--brown)]">
      {stop.eyebrow && (
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--leather)]">{stop.eyebrow}</p>
      )}
      <div className="text-[15px] leading-relaxed">{stop.body}</div>
      {stop.title && <h2 className="text-[2.5rem] font-semibold leading-[1.05] tracking-tight">{stop.title}</h2>}
      {stop.footnote && (
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--leather)]">{stop.footnote}</p>
      )}
    </div>
  );
}
