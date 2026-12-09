import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import SceneArt, { MediaView } from "./SceneArt";
import StopCardText from "./StopCardText";
import MobileView from "./MobileView";
import { workDetails, educationDetails, projectDetails, openSourceDetails, outroLinks } from "../content/portfolioData";
import { SCENE_W, SCENE_H, FRAME_W, FRAME_H, isBoxless } from "./sceneConfig";
import { STOPS, type Stop } from "./journeyStops";

gsap.registerPlugin(ScrollTrigger);


// When zoomed in, a frame fills this fraction of the viewport (whichever fits first).
const ZOOM_FILL_W = 0.4;
const ZOOM_FILL_H = 0.55;
const TEXT_MAX_W = 420; // text column width
const GAP = 40; // between the text column and the media
const PAD = 20; // card padding around the text column and media
const TITLE_SPACE = 90 + 2 * PAD; // room above the card for the centred section title

// Section layout while zoomed in:
//                  [ Title ]                 <- centred
//   ┌──────────────────────────────────────┐
//   │  text column     │  media (inset)     │ <- one card, centred on screen
//   └──────────────────────────────────────┘
// The media slot sits exactly where the zoomed map frame lands (FRAME_W/H × camera scale),
// so the card fades in around the image the camera just flew to.
function stopLayout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min((vw * ZOOM_FILL_W) / FRAME_W, (vh * ZOOM_FILL_H) / FRAME_H);
  const mediaW = FRAME_W * scale;
  const height = FRAME_H * scale;
  const cardW = Math.min(TEXT_MAX_W, vw * 0.36);
  const left = (vw - (cardW + GAP + mediaW)) / 2;
  const top = (vh - height + TITLE_SPACE) / 2;
  return {
    scale,
    cardLeft: left,
    cardW,
    mediaW,
    top,
    height,
    focusX: left + cardW + GAP + mediaW / 2, // screen point the frame's centre lands on
    focusY: top + height / 2,
  };
}

// Camera math: transform-origin is 0 0, so to put world point (x, y) at screen point
// (sx, sy) we translate by screenPoint - worldPoint * scale.
// Values are functions so they recompute on resize (invalidateOnRefresh).
const overviewScale = () => Math.max(window.innerWidth / SCENE_W, window.innerHeight / SCENE_H);
const overview = () => ({
  x: () => window.innerWidth / 2 - (SCENE_W / 2) * overviewScale(),
  y: () => window.innerHeight / 2 - (SCENE_H / 2) * overviewScale(),
  scale: overviewScale,
});
// Sections with a picture (About) put it in the card's right-hand slot; the rest are a
// single centred card, so the camera just centres the section's map spot.
const hasMedia = (s: Stop) => s.media.kind !== "none";
const focusStop = (s: Stop) => ({
  x: () => (hasMedia(s) ? stopLayout().focusX : window.innerWidth / 2) - s.x * stopLayout().scale,
  y: () => stopLayout().focusY - s.y * stopLayout().scale,
  scale: () => stopLayout().scale,
});

// How a section's media looks before it's revealed / after the camera leaves it.
const HIDDEN_FRAME = { autoAlpha: 0, scale: 0.6, filter: "blur(12px)" };

// Push the card/title geometry into CSS variables on the section so the DOM matches the camera.
function applyStopLayout(el: HTMLElement) {
  const l = stopLayout();
  el.style.setProperty("--card-left", `${l.cardLeft}px`);
  el.style.setProperty("--card-w", `${l.cardW}px`);
  el.style.setProperty("--row-top", `${l.top}px`);
  el.style.setProperty("--row-h", `${l.height}px`);
  el.style.setProperty("--media-w", `${l.mediaW}px`);
  el.style.setProperty("--stop-scale", String(l.scale));
}

function MapJourneyDesktop() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const nameWrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const goToRef = useRef<(id: string) => void>(() => {});

  useEffect(() => {
    const lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const cleanups: (() => void)[] = [];
    const ctx = gsap.context(() => {
      const scene = sceneRef.current!;
      const cards = cardRefs.current.filter(Boolean) as HTMLDivElement[];

      // Card/title positions come from the same layout as the camera; refresh them on resize.
      const section = sectionRef.current!;
      applyStopLayout(section);
      const onRefreshInit = () => applyStopLayout(section);
      ScrollTrigger.addEventListener("refreshInit", onRefreshInit);
      cleanups.push(() => ScrollTrigger.removeEventListener("refreshInit", onRefreshInit));

      gsap.set(scene, { transformOrigin: "0 0" });
      // Cards only fade (no slide) so the media slot stays exactly over the map frame.
      gsap.set(cards, { autoAlpha: 0 });
      // Centred section titles, shown with their card.
      const headings = STOPS.map((s) => section.querySelector<HTMLElement>(`[data-heading="${s.id}"]`)!);
      gsap.set(headings, { autoAlpha: 0, y: 20 });

      // Frames start hidden; each one is unveiled while the camera travels to it, and only the
      // current section's frame is ever visible (the rest fade out so nothing can overlap).
      const frames = STOPS.map((s) => scene.querySelector<HTMLElement>(`[data-frame="${s.id}"]`)!);
      gsap.set(frames, { ...HIDDEN_FRAME, transformOrigin: "50% 50%" });
      // Map labels: all shown on the overview, all hidden while zoomed in (the centred title takes over).
      const labels = STOPS.map((s) => scene.querySelector<HTMLElement>(`[data-label="${s.id}"]`)!);

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (STOPS.length + 1)}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          snap: { snapTo: "labels", duration: { min: 0.2, max: 0.8 }, ease: "power1.inOut" },
        },
      });

      tl.set(scene, overview(), 0);
      tl.addLabel("start", 0);
      tl.to(introRef.current, { autoAlpha: 0, y: -30, duration: 0.3 }, 0);

      STOPS.forEach((stop, i) => {
        tl.to(scene, { ...focusStop(stop), duration: 1 });
        // "<" = start alongside the camera move, so it's fully revealed on arrival
        tl.to(frames[i], { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1, ease: "power2.out" }, "<");
        tl.to(frames.filter((_, j) => j !== i), { ...HIDDEN_FRAME, duration: 0.5, ease: "power2.in" }, "<");
        tl.to(labels, { autoAlpha: 0, duration: 0.4 }, "<");
        tl.to(headings[i], { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" }, "-=0.2");
        tl.to(cards[i], { autoAlpha: 1, duration: 0.3, ease: "power2.out" }, "<");
        tl.addLabel(stop.id, "+=0.25");
        tl.to({}, { duration: 0.5 }); // hold on the card
        tl.to(headings[i], { autoAlpha: 0, y: -40, duration: 0.3, ease: "power2.in" });
        tl.to(cards[i], { autoAlpha: 0, duration: 0.3, ease: "power2.in" }, "<");
      });

      // Zoom back out and return to exactly the opening state:
      // media hidden again (labels stay), name panel back.
      tl.to(scene, { ...overview(), duration: 1 });
      tl.to(frames, { ...HIDDEN_FRAME, duration: 1, ease: "power2.in" }, "<");
      tl.to(labels, { autoAlpha: 1, duration: 0.5 }, "-=0.5");
      tl.to(introRef.current, { autoAlpha: 1, y: 0, duration: 0.3 }, "-=0.3");
      tl.addLabel("end");

      // Entrance animation on page load: map fades in, then the section labels, then the name.
      // It only touches elements/properties the scroll timeline doesn't (scene opacity, the stop
      // wrappers, and the name card's outer wrapper), so the two never fight.
      const stops = scene.querySelectorAll<HTMLElement>("[data-stop]");
      const nameWrap = nameWrapRef.current!;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set([scene, nameWrap], { opacity: 1 });
      } else {
        gsap
          .timeline({ defaults: { ease: "power2.out" } })
          .to(scene, { opacity: 1, duration: 0.9 })
          .from(stops, { opacity: 0, y: 12, duration: 0.5, stagger: 0.08 }, 0.35)
          .fromTo(nameWrap, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6 }, 0.7);
      }

      // Clicking a map label flies the camera directly to that stop (instead of scrolling
      // through every stop in between), then syncs the scroll position to match.
      let flying = false;
      goToRef.current = (id) => {
        const i = STOPS.findIndex((s) => s.id === id);
        if (flying || i < 0) return;
        flying = true;
        const st = tl.scrollTrigger!;
        // Tweens record their start values the first time they render. Render the whole
        // timeline once (to the end and back, same frame, no paint) so none of them later
        // records the flight's end state as its start — otherwise scrolling back breaks.
        const p0 = tl.progress();
        tl.progress(1, true).progress(p0, true);
        lenis.stop(); // ignore wheel input during the flight
        // Finish any in-progress scrub catch-up instantly. (Don't kill it: ScrollTrigger
        // reuses that tween, and a killed one stops the page responding to scroll.)
        st.getTween()?.progress(1);

        gsap
          .timeline({
            defaults: { ease: "power2.inOut" },
            onComplete: () => {
              // Put the scroll timeline exactly at this stop *before* moving the scroll
              // position, so the scrub has nothing to catch up on and doesn't replay the path.
              tl.progress(tl.labels[id] / tl.duration());
              lenis.start();
              lenis.scrollTo(st.labelToScroll(id), { immediate: true, force: true });
              flying = false;
            },
          })
          .to(introRef.current, { autoAlpha: 0, y: -30, duration: 0.3 }, 0)
          .to([...cards, ...headings], { autoAlpha: 0, duration: 0.3 }, 0)
          .to(labels, { autoAlpha: 0, duration: 0.4 }, 0)
          .to(frames.filter((_, j) => j !== i), { ...HIDDEN_FRAME, duration: 0.5, ease: "power2.in" }, 0)
          .to(scene, { ...focusStop(STOPS[i]), duration: 1.6 }, 0)
          .to(frames[i], { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1.6, ease: "power2.out" }, 0)
          .to(headings[i], { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 1.3)
          .to(cards[i], { autoAlpha: 1, duration: 0.4, ease: "power2.out" }, 1.3);
      };
    });

    // Expose the camera scale as a CSS var so labels can counter-scale to a constant size.
    const syncLabelScale = () => {
      sceneRef.current?.style.setProperty("--cam-scale", String(gsap.getProperty(sceneRef.current, "scale")));
    };
    gsap.ticker.add(syncLabelScale);

    return () => {
      ctx.revert();
      cleanups.forEach((fn) => fn());
      gsap.ticker.remove(syncLabelScale);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="font-[Poppins,sans-serif] bg-[var(--bg)] text-[var(--fg)]">
      <section ref={sectionRef} className="relative w-full h-svh overflow-hidden bg-[var(--bg)]">
        {/* starts transparent; faded in by the entrance animation */}
        <div ref={sceneRef} className="absolute top-0 left-0" style={{ opacity: 0 }}>
          <SceneArt items={STOPS} onSelect={(id) => goToRef.current(id)} />
        </div>

        {/* Name as a map-legend block in the bottom-right corner (open sea), clear of the section labels.
            The outer wrapper is faded in on load; the inner block is faded by the scroll timeline. */}
        <div ref={nameWrapRef} className="absolute right-5 bottom-5 pointer-events-none" style={{ opacity: 0 }}>
          <div
            ref={introRef}
            data-testid="name-block"
            className="px-5 py-3 rounded-xl border border-[var(--card-3)] backdrop-blur-sm shadow-2xl"
            style={{ background: "color-mix(in srgb, var(--bg) 82%, transparent)" }}
          >
            <h1 className="name-glow font-blackletter text-4xl leading-tight">Umer Qureshi</h1>
            <p className="text-sm text-[var(--parchment)]">Always learning and building</p>
          </div>
        </div>

        {/* Centred section title above the card + media row */}
        {STOPS.map((stop) => (
          <div
            key={stop.id}
            data-heading={stop.id}
            className="absolute inset-x-0 flex justify-center pointer-events-none invisible"
            style={{ top: `calc(var(--row-top) - ${PAD}px - 76px)` }}
          >
            <span className="rounded-full px-6 py-1.5 font-blackletter text-4xl bg-[var(--bg)] text-[var(--fg)] border border-[var(--gold)] shadow-xl">
              {stop.name}
            </span>
          </div>
        ))}

        {/* One card per section (see stopLayout). About: text left, picture inset right.
            Everything else: a single centred text card with inline icons. */}
        {STOPS.map((stop, i) =>
          !hasMedia(stop) ? (
            <div
              key={stop.id}
              data-card={stop.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="absolute left-1/2 -translate-x-1/2 rounded-3xl bg-[var(--ivory)] px-12 py-10 shadow-2xl invisible"
              style={{ top: `calc(var(--row-top) - ${PAD}px)`, width: "min(560px, 90vw)" }}
            >
              <StopCardText stop={stop} />
            </div>
          ) : (
          <div
            key={stop.id}
            data-card={stop.id}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            className="absolute rounded-3xl bg-[var(--ivory)] shadow-2xl invisible"
            style={{
              left: `calc(var(--card-left) - ${PAD}px)`,
              top: `calc(var(--row-top) - ${PAD}px)`,
              width: `calc(var(--card-w) + ${GAP}px + var(--media-w) + ${2 * PAD}px)`,
              height: `calc(var(--row-h) + ${2 * PAD}px)`,
            }}
          >
            <div
              className="absolute flex flex-col justify-center overflow-hidden px-4"
              style={{ left: PAD, top: PAD, width: "var(--card-w)", height: "var(--row-h)" }}
            >
              <StopCardText stop={stop} />
            </div>
            {/* Media drawn at map-frame size and scaled by the camera scale, so it matches the frame exactly */}
            <div
              data-card-media={stop.id}
              className="absolute overflow-hidden rounded-2xl"
              style={{
                right: PAD,
                top: PAD,
                width: "var(--media-w)",
                height: "var(--row-h)",
                background: isBoxless(stop.media) ? "color-mix(in srgb, var(--parchment) 45%, transparent)" : undefined,
              }}
            >
              <div style={{ width: FRAME_W, height: FRAME_H, transform: "scale(var(--stop-scale))", transformOrigin: "0 0" }}>
                <MediaView media={stop.media} />
              </div>
            </div>
          </div>
          ),
        )}
      </section>
    </div>
  );
}

// Same breakpoint as the main site (App.tsx): below 1000px wide, show the same simple
// jot-note layout as the main site's mobile view (no map, no photo), in the /map colours.
// /map leaves out: Ayro (work), OSSD (education), TrailSense (projects, for now),
// and adds RabbitMQ as its own Open Source section.
const mapWorkDetails = workDetails.filter((w) => w.meta !== "Ayro");
const mapEducationDetails = educationDetails.filter((e) => e.title !== "OSSD");
const mapProjectDetails = projectDetails.filter((p) => p.title !== "TrailSense");
const MOBILE_QUERY = "(max-width: 999px)";

export default function MapJourney() {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!isMobile) return <MapJourneyDesktop />;
  return (
    <div data-testid="map-mobile">
      <MobileView
        name="Hi, I'm Umer Qureshi"
        subtitle="Always learning and building"
        workDetails={mapWorkDetails}
        educationDetails={mapEducationDetails}
        projectDetails={mapProjectDetails}
        openSourceDetails={openSourceDetails}
        outroLinks={outroLinks}
      />
    </div>
  );
}
