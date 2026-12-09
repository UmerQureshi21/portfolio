import type { Page } from "@playwright/test";
import { test, expect, SECTIONS, isShown, shownIds } from "./fixtures";

const ALL_IDS = SECTIONS.map((s) => s.id);

// One "notch" of scrolling: roughly one section's worth, then scroll-snap settles it.
async function scrollStep(page: Page, direction: 1 | -1) {
  await page.mouse.move(700, 450);
  for (let i = 0; i < 9; i++) {
    await page.mouse.wheel(0, 100 * direction);
    await page.waitForTimeout(40);
  }
}

// Wait until exactly this section's card is the one showing (null = no card).
async function expectCard(page: Page, id: string | null) {
  await expect.poll(() => shownIds(page, "data-card"), { timeout: 10_000 }).toEqual(id ? [id] : []);
}

async function expectOpeningView(page: Page) {
  await expect.poll(() => shownIds(page, "data-label")).toEqual(ALL_IDS);
  await expect.poll(() => shownIds(page, "data-frame")).toEqual([]);
  await expect.poll(() => shownIds(page, "data-card")).toEqual([]);
  await expect.poll(() => isShown(page.getByTestId("name-block"))).toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-label]")).toHaveCount(SECTIONS.length);
});

test("opening view shows the name and every label, but no images or cards", async ({ page }) => {
  await expectOpeningView(page);
  for (const s of SECTIONS) {
    await expect(page.locator(`[data-label="${s.id}"]`)).toHaveText(s.name);
  }
  await expect(page.getByTestId("name-block")).toContainText("Umer Qureshi");
});

test("scrolling once zooms into About: centred title, no map labels", async ({ page }) => {
  await scrollStep(page, 1);
  await expectCard(page, "about");
  await expect.poll(() => shownIds(page, "data-label")).toEqual([]);
  await expect.poll(() => shownIds(page, "data-heading")).toEqual(["about"]);
  await expect.poll(() => shownIds(page, "data-frame")).toEqual(["about"]);
  await expect.poll(() => isShown(page.getByTestId("name-block"))).toBe(false);
});

test("section layout: centred title above one card, text left, media inset right over the map image", async ({ page }) => {
  await scrollStep(page, 1);
  await expectCard(page, "about");
  // Let the camera settle fully before measuring.
  await expect
    .poll(async () => {
      const r = await page.evaluate(() => {
        const R = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
        const card = R('[data-card="about"]');
        const slot = R('[data-card-media="about"]');
        const frame = R('[data-frame="about"]'); // the zoomed map image underneath
        const text = R('[data-card="about"] h2');
        const title = R('[data-heading="about"] span');
        const near = (a: number, b: number) => Math.abs(a - b) <= 2;
        return {
          slotOverMapImage: near(slot.left, frame.left) && near(slot.top, frame.top) && near(slot.width, frame.width) && near(slot.height, frame.height),
          mediaInsideCard: slot.left >= card.left && slot.right <= card.right && slot.top >= card.top && slot.bottom <= card.bottom,
          textLeftOfMedia: text.right <= slot.left,
          cardCentred: near((card.left + card.right) / 2, innerWidth / 2),
          titleCentred: near((title.left + title.right) / 2, innerWidth / 2),
          titleAboveCard: title.bottom <= card.top,
        };
      });
      return Object.entries(r).filter(([, ok]) => !ok).map(([k]) => k);
    }, { timeout: 10_000 })
    .toEqual([]);
});

test("every section except About is one centred card with no picture", async ({ page }) => {
  for (const id of ["education", "work", "projects", "opensource", "contact"]) {
    await page.goto("/");
    await page.locator(`[data-label="${id}"]`).click();
    await expectCard(page, id);
    const r = await page.evaluate((id) => {
      const card = document.querySelector(`[data-card="${id}"]`)!.getBoundingClientRect();
      return {
        hasMediaSlot: !!document.querySelector(`[data-card-media="${id}"]`),
        centredOffset: Math.abs((card.left + card.right) / 2 - innerWidth / 2),
      };
    }, id);
    expect(r.hasMediaSlot, `${id} has a picture slot`).toBe(false);
    expect(r.centredOffset, `${id} card off-centre`).toBeLessThanOrEqual(2);
  }
});

test("card content: inline logos, project links, 2029 graduation, no TrailSense or Ayro", async ({ page }) => {
  const card = (id: string) => page.locator(`[data-card="${id}"]`);
  await expect(card("education")).toContainText("Expected April 2029");
  await expect(card("education").locator('img[src="/logos/maclogo.png"]')).toHaveCount(1);
  for (const logo of ["mpac_logo.jpeg", "osftutors_logo.jpeg", "morton-way.png"]) {
    await expect(card("work").locator(`img[src="/logos/${logo}"]`)).toHaveCount(1);
  }
  // Each job links to the company website (+ LinkedIn where there is one), like the deployed site.
  for (const href of ["https://mpac.ca/", "https://osftutors.com/", "https://mortonway.peelschools.org/"]) {
    await expect(card("work").locator(`a[aria-label="Website"][href="${href}"]`)).toHaveCount(1);
  }
  await expect(card("work").locator('a[aria-label="LinkedIn"]')).toHaveCount(2);
  await expect(page.getByText("Ayro")).toHaveCount(0);
  await expect(card("projects")).not.toContainText("TrailSense");
  await expect(card("projects").locator('a[href="https://tidier-azure.vercel.app/"]')).toHaveCount(1);
  await expect(card("projects").locator('a[href="https://karahi-hub.vercel.app/"]')).toHaveCount(1);
  await expect(card("projects").locator('a[aria-label="GitHub"]')).toHaveCount(2);
  // Open source is a list item like Work/Projects: logo + GitHub inline, "shipped a feature" description under it.
  await expect(card("opensource").locator('li img[src="/journey/rabbitmq.svg"]')).toHaveCount(1);
  await expect(card("opensource").locator('li a[aria-label="GitHub"]')).toHaveCount(1);
  await expect(card("opensource")).toContainText("Shipped a feature");
  await expect(card("opensource")).not.toContainText("Merged PR");
  // No small line at the top of a card repeating the section name.
  for (const s of SECTIONS) {
    const repeats = await card(s.id)
      .locator("p")
      .evaluateAll((ps, name) => ps.filter((p) => p.textContent!.trim().toLowerCase() === name.toLowerCase()).length, s.name);
    expect(repeats, `${s.id} card repeats its section name`).toBe(0);
  }
  await expect(card("education").locator('img[src="/logos/mcmaster-investments.png"]')).toHaveCount(0);
  await expect(card("contact").locator('a[href="https://x.com/qureshi2106"]')).toHaveCount(1);
});

test("scrolling visits every section in order, then returns to the opening view", async ({ page }) => {
  for (const s of SECTIONS) {
    await scrollStep(page, 1);
    await expectCard(page, s.id);
    // Cards only carry a big title where it adds something (no repeat of the section name).
    if (s.title) await expect(page.locator(`[data-card="${s.id}"] h2`)).toHaveText(s.title);
    else await expect(page.locator(`[data-card="${s.id}"] h2`)).toHaveCount(0);
    // Only the current section's media is visible; earlier ones fade out so nothing overlaps.
    await expect.poll(() => shownIds(page, "data-frame")).toEqual([s.id]);
  }
  await scrollStep(page, 1);
  await expectOpeningView(page);
});

test("clicking a label flies straight there without revealing the sections in between", async ({ page }) => {
  await page.locator('[data-label="contact"]').click();

  // Sample during the flight, stopping once the Contact card starts appearing (~1.3s).
  // Only Contact's image may be revealed on the way.
  for (let t = 0; t < 30; t++) {
    // A card counts as "starting" as soon as it's no longer visibility:hidden (opacity > 0).
    const cardStarting = await page.evaluate(() =>
      [...document.querySelectorAll("[data-card]")].some((el) => getComputedStyle(el).visibility !== "hidden"),
    );
    if (cardStarting) break;
    const frames = await shownIds(page, "data-frame");
    expect(frames.every((id) => id === "contact"), `frames shown mid-flight: ${frames}`).toBe(true);
    await page.waitForTimeout(50);
  }

  await expectCard(page, "contact");
  await expect.poll(() => shownIds(page, "data-frame")).toEqual(["contact"]);
  await expect.poll(() => shownIds(page, "data-label")).toEqual([]);
  await expect.poll(() => shownIds(page, "data-heading")).toEqual(["contact"]);

  // Scrolling continues normally from where the flight landed.
  await scrollStep(page, -1);
  await expectCard(page, "opensource");
});

test("after jumping back from the end view, scrolling still moves to the next section", async ({ page }) => {
  // Regression: the scroll stopped responding after a backwards jump.
  // Step to the end, letting each section settle so scroll-snap can't land one short.
  for (const s of SECTIONS) {
    await scrollStep(page, 1);
    await expectCard(page, s.id);
  }
  await scrollStep(page, 1);
  await expectOpeningView(page);

  await page.locator('[data-label="education"]').click();
  await expectCard(page, "education");
  await scrollStep(page, 1);
  await expectCard(page, "work");
});

test("contact icons link out and show their name on hover", async ({ page }) => {
  await page.locator('[data-label="contact"]').click();
  await expectCard(page, "contact");

  const icons = page.locator('[data-card="contact"] li');
  await expect(icons).toHaveCount(4);
  const hrefs = await page.locator('[data-card="contact"] a').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual([
    "https://github.com/UmerQureshi21",
    "https://linkedin.com/in/umerqureshi-m",
    "mailto:umerqis21@gmail.com",
    expect.stringMatching(/^https:\/\/x\.com\//),
  ]);

  // GitHub turns GitHub purple and pops up its name.
  await icons.nth(0).hover();
  await expect(icons.nth(0)).toHaveCSS("background-color", "rgb(110, 84, 148)");
  await expect(icons.nth(0).locator("span").first()).toHaveCSS("opacity", "1");
  await expect(icons.nth(0)).toContainText("GitHub");

  // X turns black.
  await icons.nth(3).hover();
  await expect(icons.nth(3)).toHaveCSS("background-color", "rgb(0, 0, 0)");
});

test("there is no dark/light theme toggle on this page", async ({ page }) => {
  await expect(page.locator("button.fixed")).toHaveCount(0);
});

test("narrowing the window switches to the mobile layout", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(page.getByTestId("map-mobile")).toBeVisible();
  await expect(page.locator("[data-label]")).toHaveCount(0);
});
