// The desktop scene: background map image with a media frame (and clickable label) at each stop.
import { SCENE_BG, SCENE_W, SCENE_H, FRAME_W, FRAME_H, isBoxless, type Media, type SceneItem } from "./sceneConfig";

export function MediaView({ media }: { media: Media }) {
  if (media.kind === "video") {
    return <video src={media.src} className="w-full h-full object-cover" autoPlay muted loop playsInline />;
  }
  if (media.kind === "none") return null;

  return (
    <img
      src={media.src}
      alt=""
      draggable={false}
      className={`w-full h-full ${media.fit === "contain" ? "object-contain p-3 drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]" : "object-cover"}`}
      style={{ objectPosition: media.position }}
    />
  );
}


// On-screen label size in px. The scene is scaled by the camera, so the font size is
// divided by the current camera scale (--cam-scale, set by MapJourney) to keep it constant.
export const LABEL_PX = 26;

// Pill look shared by the map labels and the desktop panel's section pills (which fly onto
// the map and hand over to these labels, so the two must match exactly).
export const PILL_CLASS =
  "whitespace-nowrap rounded-full px-[0.7em] py-[0.2em] font-blackletter bg-[var(--bg)] text-[var(--fg)] border border-[var(--gold)] transition-colors duration-200";

export default function SceneArt({ items, onSelect }: { items: SceneItem[]; onSelect: (id: string) => void }) {
  return (
    <div
      className="relative"
      style={{
        width: SCENE_W,
        height: SCENE_H,
        backgroundImage: `url(${SCENE_BG})`,
        backgroundSize: "100% 100%",
      }}
    >
      {items.map((it) => (
        <div
          key={it.id}
          data-stop={it.id}
          className="absolute"
          style={{ left: it.x - FRAME_W / 2, top: it.y - FRAME_H / 2, width: FRAME_W }}
        >
          {/* clickable pill label: jumps straight to this section */}
          <button
            type="button"
            data-label={it.id}
            onClick={() => onSelect(it.id)}
            className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-[0.4em] cursor-pointer hover:bg-[var(--gold)] hover:text-[var(--bg)] ${PILL_CLASS}`}
            style={{ fontSize: `calc(${LABEL_PX}px / var(--cam-scale, 1))` }}
          >
            {it.name}
          </button>
          {/* data-frame = the part that's hidden until the camera arrives; the label above is faded by MapJourney */}
          <div
            data-frame={it.id}
            className={
              isBoxless(it.media)
                ? "" // icons/logos sit directly on the map, no box
                : "overflow-hidden rounded-xl border-[3px] border-[var(--gold)] bg-[var(--card-1)] shadow-2xl"
            }
            style={{ height: FRAME_H }}
          >
            <MediaView media={it.media} />
          </div>
        </div>
      ))}
    </div>
  );
}
