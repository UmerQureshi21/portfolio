import { test as base, expect, type Locator, type Page } from "@playwright/test";

// Every test fails if the page throws or logs a console error.
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await use(errors);
      expect(errors, "page errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

// Section ids, label names and card titles (null = the card has no big title), in journey order.
export const SECTIONS = [
  { id: "about", name: "About", title: "Umer Qureshi" },
  { id: "education", name: "Education", title: "B.Sc. Computer Science" },
  { id: "work", name: "Work", title: null },
  { id: "projects", name: "Projects", title: null },
  { id: "opensource", name: "Open Source", title: null },
  { id: "contact", name: "Contact", title: "Let's connect!" },
] as const;

// "Shown" = rendered and not faded out (GSAP autoAlpha sets visibility + opacity).
export const isShown = (loc: Locator) =>
  loc.evaluate((el) => {
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && Number(s.opacity) > 0.5;
  });

// Ids of the elements matching `[attr]` that are currently shown.
export const shownIds = (page: Page, attr: "data-frame" | "data-label" | "data-card" | "data-heading" | "data-pill") =>
  page.evaluate((a) => {
    return [...document.querySelectorAll<HTMLElement>(`[${a}]`)]
      .filter((el) => {
        const s = getComputedStyle(el);
        return s.visibility !== "hidden" && Number(s.opacity) > 0.5;
      })
      .map((el) => el.getAttribute(a)!);
  }, attr);
