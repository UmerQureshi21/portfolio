import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import SceneArt, { MediaView, LABEL_PX, PILL_CLASS } from "./SceneArt";
import StopCardText from "./StopCardText";
import AboutBento from "./AboutBento";
import MobileView, { WorkList, EducationList, ProjectList, OpenSourceList, ContactIcons } from "./MobileView";
import { workDetails, educationDetails, projectDetails, openSourceDetails, outroLinks } from "../content/portfolioData";
import { SCENE_W, SCENE_H, FRAME_W, FRAME_H, isBoxless } from "./sceneConfig";
import { STOPS, type Stop } from "./journeyStops";

gsap.registerPlugin(ScrollTrigger);


// Text-only sections: one centred card under a centred title. The camera centres the
// section's map spot at this zoom (the frame fills this fraction of the viewport).
const ZOOM_FILL_W = 0.4;
const ZOOM_FILL_H = 0.55;
const PAD = 20; // card padding
const TITLE_SPACE = 90 + 2 * PAD; // room above the card for the centred section title

function stopLayout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min((vw * ZOOM_FILL_W) / FRAME_W, (vh * ZOOM_FILL_H) / FRAME_H);
  const height = FRAME_H * scale;
  const top = (vh - height + TITLE_SPACE) / 2;
  return { scale, top, focusX: vw / 2, focusY: top + height / 2 };
}

// Sections with a picture (About): a full-screen grid of tiles (see AboutBento).
//   ┌──────────┬───────────────────────┐
//   │ headshot │ bio                   │  r1 = headshot height (map-frame shape)
//   ├──────────┼─────────────┬─────────┤
//   │ facts    │ photos      │ hobbies │  r2 = the rest
//   └──────────┴─────────────┴─────────┘
// The headshot tile is exactly where the camera puts the zoomed map frame, so the tiles
// fade in around the picture the camera just flew to.
const BENTO_MAX_W = 1240;
const BENTO_SIDE = 48; // min margin left/right
const BENTO_TOP = 112; // room above for the centred section title
const BENTO_BOTTOM = 32;
const BENTO_GAP = 16;
function bentoLayout() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(BENTO_MAX_W, vw - 2 * BENTO_SIDE);
  const avail = vh - BENTO_TOP - BENTO_BOTTOM;
  const h = Math.min(avail, w * 0.6); // on very tall screens, don't stretch: centre instead
  const left = (vw - w) / 2;
  const top = BENTO_TOP + (avail - h) / 2;
  // Smaller screens get a tighter style for whichever row runs short (see index.css):
  // a short top row (its height follows the headshot's shape) also widens the headshot column.
  const r1Normal = (w * 0.36 * FRAME_H) / FRAME_W;
  const compactTop = r1Normal < 260;
  const c1 = w * (compactTop ? 0.38 : 0.36);
  const c3 = w * 0.25;
  const c2 = w - c1 - c3 - 2 * BENTO_GAP;
  const r1 = (c1 * FRAME_H) / FRAME_W;
  const r2 = h - r1 - BENTO_GAP;
  const compactBottom = r2 < 300;
  return { scale: c1 / FRAME_W, compactTop, compactBottom, left, top, w, h, c1, c2, c3, r1, r2, focusX: left + c1 / 2, focusY: top + r1 / 2 };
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
const hasMedia = (s: Stop) => s.media.kind !== "none";
const layoutFor = (s: Stop) => (hasMedia(s) ? bentoLayout() : stopLayout());
const focusStop = (s: Stop) => ({
  x: () => layoutFor(s).focusX - s.x * layoutFor(s).scale,
  y: () => layoutFor(s).focusY - s.y * layoutFor(s).scale,
  scale: () => layoutFor(s).scale,
});

// How a section's media looks before it's revealed / after the camera leaves it.
const HIDDEN_FRAME = { autoAlpha: 0, scale: 0.6, filter: "blur(12px)" };

// Push the card/title geometry into CSS variables on the section so the DOM matches the camera.
function applyStopLayout(el: HTMLElement) {
  el.style.setProperty("--row-top", `${stopLayout().top}px`);
  const b = bentoLayout();
  const px: Record<string, number> = {
    "--bento-left": b.left, "--bento-top": b.top, "--bento-w": b.w, "--bento-h": b.h, "--bento-gap": BENTO_GAP,
    "--bento-c1": b.c1, "--bento-c2": b.c2, "--bento-c3": b.c3, "--bento-r1": b.r1, "--bento-r2": b.r2,
  };
  for (const [k, v] of Object.entries(px)) el.style.setProperty(k, `${v}px`);
  el.style.setProperty("--stop-scale", String(b.scale)); // headshot drawn at map-frame size × this
  el.toggleAttribute("data-bento-compact-top", b.compactTop);
  el.toggleAttribute("data-bento-compact-bottom", b.compactBottom);
}

// The site leaves out Ayro (work), OSSD (education) and TrailSense (projects, for now),
// and adds RabbitMQ as its own Open Source section.
const mapWorkDetails = workDetails.filter((w) => w.meta !== "Ayro");
const mapEducationDetails = educationDetails.filter((e) => e.title !== "OSSD");
const mapProjectDetails = projectDetails.filter((p) => p.title !== "TrailSense");

// Quick info shown in each section's dropdown in the landing panel (same content as the phone layout).
const PANEL_CONTENT: Record<string, ReactNode> = {
  about: (
    <div className="text-[0.8rem] leading-relaxed opacity-80">
      {STOPS.find((s) => s.id === "about")!.body}
      <p className="mt-1 text-[0.65rem] opacity-60">Backend · Data · Cloud · Toronto, Ontario</p>
    </div>
  ),
  education: <EducationList entries={mapEducationDetails} compact />,
  work: <WorkList entries={mapWorkDetails} compact />,
  projects: <ProjectList entries={mapProjectDetails} />,
  opensource: <OpenSourceList entries={openSourceDetails} />,
  contact: <ContactIcons links={outroLinks} />,
};

// Pills fly from the panel to the map one after another: each starts STAGGER later (as a
// fraction of the whole flight) and the last one still arrives at the end.
const FLY_STAGGER = 0.06;
const flyEase = gsap.parseEase("power2.inOut");

function MapJourneyDesktop() {
  // Dropdowns: hovering a section opens it; clicking pins one open (and is how touch screens
  // use it). Leaving the panel falls back to the pinned one, or closes everything.
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  // A section closed by clicking stays closed while the mouse is still on it.
  const clickClosedId = useRef<string | null>(null);
  const openId = hoverId ?? pinnedId;
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  // Switch on mouse *movement* after a short pause, so sweeping across the list doesn't flick
  // every dropdown open, and rows sliding under a still cursor (as one closes) don't trigger it.
  const hoverSection = (id: string) => {
    if (id === clickClosedId.current) return;
    clickClosedId.current = null;
    if (id === hoverId) return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setHoverId(id), 120);
  };
  const leavePanel = () => {
    clickClosedId.current = null;
    window.clearTimeout(hoverTimer.current);
    setHoverId(null);
  };
  const pillSlotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pillRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sectionRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const nameWrapRef = useRef<HTMLDivElement>(null);
  const panelWrapRef = useRef<HTMLDivElement>(null);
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
      // Map labels: hidden on the landing view (the panel's pills stand in for them), shown on
      // the map overview once the pills have flown there, hidden while zoomed into a section.
      const labels = STOPS.map((s) => scene.querySelector<HTMLElement>(`[data-label="${s.id}"]`)!);
      gsap.set(labels, { autoAlpha: 0 });

      // Panel pills fly to their map label's on-screen spot as fly.p goes 0 -> 1. Positions are
      // measured every frame (pill slot vs map label), so a dropdown closing mid-flight or a
      // window resize can't throw the pills off target.
      const pills = pillRefs.current.filter(Boolean) as HTMLSpanElement[];
      const slots = pillSlotRefs.current.filter(Boolean) as HTMLDivElement[];
      // Everything in the panel except the pills fades away when the journey starts.
      const panelFades = [...section.querySelectorAll<HTMLElement>("[data-panel-fade]")];
      const fly = { p: 0 };
      const applyFly = () => {
        pills.forEach((pill, i) => {
          const q = gsap.utils.clamp(0, 1, (fly.p - i * FLY_STAGGER) / (1 - (pills.length - 1) * FLY_STAGGER));
          if (q === 0) {
            pill.style.transform = "";
            return;
          }
          const from = slots[i].getBoundingClientRect();
          const to = labels[i].getBoundingClientRect();
          const e = flyEase(q);
          pill.style.transform = `translate(${(to.left - from.left) * e}px, ${(to.top - from.top) * e}px)`;
        });
      };
      gsap.ticker.add(applyFly);
      cleanups.push(() => gsap.ticker.remove(applyFly));

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (STOPS.length + 3)}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          // inertia: false = settle on the nearest stop. With inertia, the instant scroll jump at the
          // end of a label-click flight can read as a fast flick and snap one section too far.
          snap: { snapTo: "labels", duration: { min: 0.2, max: 0.8 }, ease: "power1.inOut", inertia: false },
          // Any open dropdown closes as soon as the journey starts.
          onUpdate: (self) => {
            if (self.progress > 0) {
              window.clearTimeout(hoverTimer.current);
              setPinnedId(null);
              setHoverId(null);
            }
          },
        },
      });

      tl.set(scene, overview(), 0);
      tl.addLabel("start", 0);
      // 1) Before any zooming: the name and panel fade, and the pills fly onto the map,
      //    handing over to the real map labels on arrival.
      tl.to(introRef.current, { autoAlpha: 0, y: -30, duration: 0.4 }, 0);
      tl.to(panelFades, { autoAlpha: 0, duration: 0.4 }, 0);
      tl.to(fly, { p: 1, duration: 1.5, ease: "none" }, 0);
      // The panel's buttons stay in place while their pills are away, so switch them off.
      tl.set(panelWrapRef.current, { pointerEvents: "none" }, 0.01);
      tl.set(pills, { autoAlpha: 0 });
      tl.set(labels, { autoAlpha: 1 }, "<");
      tl.addLabel("map", "+=0.25");
      tl.to({}, { duration: 0.5 }); // hold on the labelled map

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

      // 2) Zoom back out to the labelled map, then the labels fly back into the panel and
      //    the name returns: exactly the opening state.
      tl.to(scene, { ...overview(), duration: 1 });
      tl.to(frames, { ...HIDDEN_FRAME, duration: 1, ease: "power2.in" }, "<");
      tl.to(labels, { autoAlpha: 1, duration: 0.5 }, "-=0.5");
      tl.addLabel("mapEnd", "+=0.25");
      tl.to({}, { duration: 0.5 });
      tl.set(labels, { autoAlpha: 0 });
      tl.set(pills, { autoAlpha: 1 }, "<");
      tl.to(fly, { p: 0, duration: 1.5, ease: "none" });
      tl.to(panelFades, { autoAlpha: 1, duration: 0.4 }, "-=0.4");
      tl.to(introRef.current, { autoAlpha: 1, y: 0, duration: 0.4 }, "<");
      tl.set(panelWrapRef.current, { pointerEvents: "auto" });
      tl.addLabel("end");

      // Entrance animation on page load: map fades in, then the panel's pills one by one, then the name.
      // It only touches elements/properties the scroll timeline doesn't (scene opacity, the pill
      // slots, and the outer wrappers of the name and panel), so the two never fight.
      const nameWrap = nameWrapRef.current!;
      const panelWrap = panelWrapRef.current!;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set([scene, nameWrap, panelWrap], { opacity: 1 });
      } else {
        gsap
          .timeline({ defaults: { ease: "power2.out" } })
          .to(scene, { opacity: 1, duration: 0.9 })
          .fromTo(nameWrap, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7 }, 0.4)
          .fromTo(panelWrap, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.5)
          .from(slots, { opacity: 0, x: 16, duration: 0.5, stagger: 0.07 }, 0.6);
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

        {/* Name written straight onto the map, middle-left (no box).
            The outer wrapper is faded in on load; the inner block is faded by the scroll timeline. */}
        <div
          ref={nameWrapRef}
          className="absolute left-[5vw] top-0 bottom-0 flex items-center pointer-events-none"
          style={{ opacity: 0 }}
        >
          <div ref={introRef} data-testid="name-block" className="map-ink">
            <h1 className="font-blackletter leading-none" style={{ fontSize: "clamp(3rem, 6vw, 5.5rem)" }}>
              Umer Qureshi
            </h1>
            <p className="mt-3 font-medium tracking-wide" style={{ fontSize: "clamp(1.1rem, 1.8vw, 1.6rem)" }}>
              Always learning and building
            </p>
          </div>
        </div>

        {/* Landing panel over the open sea on the right: the section pills, each with a dropdown of
            quick info (one open at a time). On scroll the pills fly onto the map as its labels,
            and everything else in the panel fades away. */}
        <div
          ref={panelWrapRef}
          className="absolute right-5 top-0 bottom-0 flex items-center"
          style={{ width: "min(420px, 30vw)", opacity: 0 }}
        >
          <div data-testid="info-panel" className="w-full" onMouseLeave={leavePanel}>
            {/* No backdrop: the pills and dropdown text sit straight on the map. */}
            <div className="px-6 py-5 flex flex-col gap-2.5">
              {STOPS.map((stop, i) => {
                const open = openId === stop.id;
                return (
                  <div key={stop.id} onMouseMove={() => hoverSection(stop.id)}>
                    <button
                      type="button"
                      data-pill-toggle={stop.id}
                      aria-expanded={open}
                      onClick={() => {
                        // Click toggles the pinned section; clearing the hover makes a close show at once.
                        window.clearTimeout(hoverTimer.current);
                        setHoverId(null);
                        setPinnedId(open ? null : stop.id);
                        clickClosedId.current = open ? stop.id : null;
                      }}
                      className="group flex w-full items-center gap-3 text-left cursor-pointer"
                    >
                      <div ref={(el) => { pillSlotRefs.current[i] = el; }} className="flex">
                        <span
                          ref={(el) => { pillRefs.current[i] = el; }}
                          data-pill={stop.id}
                          className={`${PILL_CLASS} group-hover:bg-[var(--leather)] ${open ? "!bg-[var(--leather)]" : ""}`}
                          style={{ fontSize: LABEL_PX }}
                        >
                          {stop.name}
                        </span>
                      </div>
                      <svg
                        data-panel-fade
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`ml-auto text-[var(--brown)] opacity-80 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>
                    {/* Dropdown: animates open by growing its grid row from 0fr to 1fr */}
                    <div
                      data-panel-fade
                      data-dropdown={stop.id}
                      className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                    >
                      <div className="overflow-hidden" inert={!open}>
                        {/* written straight onto the map in dark ink (see .panel-ink) */}
                        <div className="panel-ink pt-3 pb-2 pl-1">{PANEL_CONTENT[stop.id]}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
              <p
                data-panel-fade
                data-testid="panel-hint"
                className="ink-thin mt-2 text-center text-[0.65rem] font-semibold tracking-[0.2em] uppercase"
              >
                Scroll to explore
              </p>
            </div>
          </div>
        </div>

        {/* Centred section title above the card + media row */}
        {STOPS.map((stop) => (
          <div
            key={stop.id}
            data-heading={stop.id}
            className="absolute inset-x-0 flex justify-center pointer-events-none invisible"
            style={{ top: hasMedia(stop) ? "calc(var(--bento-top) - 80px)" : `calc(var(--row-top) - ${PAD}px - 76px)` }}
          >
            <span className="rounded-full px-6 py-1.5 font-blackletter text-4xl bg-[var(--bg)] text-[var(--fg)] border border-[var(--gold)] shadow-xl">
              {stop.name}
            </span>
          </div>
        ))}

        {/* One card per section. About: a full-screen grid of tiles around the headshot (bentoLayout).
            Everything else: a single centred text card with inline icons (stopLayout). */}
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
              className="absolute invisible"
              style={{ left: "var(--bento-left)", top: "var(--bento-top)", width: "var(--bento-w)", height: "var(--bento-h)" }}
            >
              <AboutBento
                headshot={
                  // Drawn at map-frame size and scaled by the camera scale, so it matches the frame exactly
                  <div
                    data-card-media={stop.id}
                    className="overflow-hidden rounded-2xl shadow-2xl"
                    style={{ background: isBoxless(stop.media) ? "color-mix(in srgb, var(--parchment) 45%, transparent)" : undefined }}
                  >
                    <div style={{ width: FRAME_W, height: FRAME_H, transform: "scale(var(--stop-scale))", transformOrigin: "0 0" }}>
                      <MediaView media={stop.media} />
                    </div>
                  </div>
                }
              />
            </div>
          ),
        )}
      </section>
    </div>
  );
}

// Below 1000px wide the site shows the phone layout instead of the map.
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
