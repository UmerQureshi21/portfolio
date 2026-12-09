import type { Page } from "@playwright/test";
import { test, expect, SECTIONS, isShown, shownIds } from "./fixtures";

const ALL_IDS = SECTIONS.map((s) => s.id);

// One "notch" of scrolling: roughly one section's worth, then scroll-snap settles it.
async function scrollStep(page: Page, direction: 1 | -1, at = { x: 700, y: 450 }) {
  await page.mouse.move(at.x, at.y);
  for (let i = 0; i < 9; i++) {
    await page.mouse.wheel(0, 100 * direction);
    await page.waitForTimeout(40);
  }
}

// Wait for smooth scrolling and scroll-snap to come to rest.
async function waitForScrollRest(page: Page) {
  let last = -1;
  await expect
    .poll(async () => {
      const y = await page.evaluate(() => scrollY);
      const still = y === last;
      last = y;
      return still;
    }, { intervals: [150], timeout: 10_000 })
    .toBe(true);
}

// Wait until exactly this section's card is the one showing (null = no card).
async function expectCard(page: Page, id: string | null) {
  await expect.poll(() => shownIds(page, "data-card"), { timeout: 10_000 }).toEqual(id ? [id] : []);
}

// Landing view: name + panel of section pills, no labels on the map.
async function expectOpeningView(page: Page) {
  await expect.poll(() => shownIds(page, "data-pill"), { timeout: 10_000 }).toEqual(ALL_IDS);
  await expect.poll(() => shownIds(page, "data-label")).toEqual([]);
  await expect.poll(() => shownIds(page, "data-frame")).toEqual([]);
  await expect.poll(() => shownIds(page, "data-card")).toEqual([]);
  await expect.poll(() => isShown(page.getByTestId("name-block"))).toBe(true);
  await expect.poll(() => isShown(page.getByTestId("panel-hint"))).toBe(true);
}

// Labelled map: the pills have flown onto the map as its labels; panel and name are gone.
async function expectLabelledMap(page: Page) {
  await expect.poll(() => shownIds(page, "data-label"), { timeout: 10_000 }).toEqual(ALL_IDS);
  await expect.poll(() => shownIds(page, "data-pill")).toEqual([]);
  await expect.poll(() => shownIds(page, "data-card")).toEqual([]);
  await expect.poll(() => isShown(page.getByTestId("name-block"))).toBe(false);
  await expect.poll(() => isShown(page.getByTestId("panel-hint"))).toBe(false);
}

async function toLabelledMap(page: Page) {
  await scrollStep(page, 1);
  await expectLabelledMap(page);
  await waitForScrollRest(page);
}

const dropdownHeight = (page: Page, id: string) =>
  page.locator(`[data-dropdown="${id}"]`).evaluate((el) => el.getBoundingClientRect().height);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-label]")).toHaveCount(SECTIONS.length);
});

test("landing view: name middle-left, section pills in the right panel, no labels on the map", async ({ page }) => {
  await expectOpeningView(page);
  for (const s of SECTIONS) {
    await expect(page.locator(`[data-pill="${s.id}"]`)).toHaveText(s.name);
    await expect(page.locator(`[data-label="${s.id}"]`)).toHaveText(s.name);
  }
  await expect(page.getByTestId("name-block")).toContainText("Umer Qureshi");
  await expect(page.getByTestId("name-block")).toContainText("Always learning and building");
  // The name isn't repeated in the panel.
  await expect(page.getByTestId("info-panel")).not.toContainText("Umer Qureshi");
  await expect(page.getByTestId("panel-hint")).toHaveText("Scroll to explore");

  const r = await page.evaluate(() => {
    const R = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
    const panel = R('[data-testid="info-panel"]');
    const name = R('[data-testid="name-block"]');
    return {
      panelOnRight: panel.left > innerWidth * 0.65,
      panelFits: panel.top >= 0 && panel.bottom <= innerHeight,
      nameLeft: name.left < innerWidth * 0.1,
      nameVerticallyCentred: Math.abs((name.top + name.bottom) / 2 - innerHeight / 2) < 40,
      nameClearOfPanel: name.right < panel.left,
    };
  });
  expect(r).toEqual({ panelOnRight: true, panelFits: true, nameLeft: true, nameVerticallyCentred: true, nameClearOfPanel: true });
});

test("panel dropdowns start collapsed and open one at a time", async ({ page }) => {
  for (const id of ALL_IDS) expect(await dropdownHeight(page, id), `${id} collapsed`).toBe(0);

  await page.locator('[data-pill-toggle="work"]').click();
  await expect.poll(() => dropdownHeight(page, "work")).toBeGreaterThan(50);
  const panel = page.getByTestId("info-panel");
  await expect(panel.locator('[data-dropdown="work"]')).toContainText("Municipal Property Assessment Corporation");
  await expect(page.locator('[data-pill-toggle="work"]')).toHaveAttribute("aria-expanded", "true");

  // Opening another closes the first.
  await page.locator('[data-pill-toggle="projects"]').click();
  await expect.poll(() => dropdownHeight(page, "projects")).toBeGreaterThan(30);
  await expect.poll(() => dropdownHeight(page, "work")).toBe(0);
  await expect(panel.locator('[data-dropdown="projects"]')).toContainText("TripSlice");

  // Clicking the open one closes it.
  await page.locator('[data-pill-toggle="projects"]').click();
  await expect.poll(() => dropdownHeight(page, "projects")).toBe(0);

  // Each section has its quick info.
  const expected: Record<string, string> = {
    about: "full-stack applications",
    education: "B.Sc. Computer Science",
    opensource: "RabbitMQ Java Client",
  };
  for (const [id, text] of Object.entries(expected)) {
    await expect(panel.locator(`[data-dropdown="${id}"]`)).toContainText(text);
  }
  await expect(panel.locator('[data-dropdown="contact"] a[href="mailto:umerqis21@gmail.com"]')).toHaveCount(1);
});

test("hovering a section opens its dropdown; leaving the panel closes it unless it was clicked open", async ({ page }) => {
  await page.locator('[data-pill-toggle="education"]').hover();
  await expect.poll(() => dropdownHeight(page, "education")).toBeGreaterThan(30);

  // Hovering another section switches to it.
  await page.locator('[data-pill-toggle="contact"]').hover();
  await expect.poll(() => dropdownHeight(page, "contact")).toBeGreaterThan(10);
  await expect.poll(() => dropdownHeight(page, "education")).toBe(0);

  // Leaving the panel closes a hover-opened dropdown.
  await page.mouse.move(300, 450);
  await expect.poll(() => dropdownHeight(page, "contact")).toBe(0);

  // A clicked-open one stays open after the mouse leaves.
  await page.locator('[data-pill-toggle="work"]').click();
  await page.mouse.move(300, 450);
  await page.waitForTimeout(400);
  expect(await dropdownHeight(page, "work")).toBeGreaterThan(50);

  // Clicking an open section closes it, and nudging the mouse doesn't reopen it by hover.
  await page.locator('[data-pill-toggle="work"]').click();
  const box = (await page.locator('[data-pill-toggle="work"]').boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10);
  await page.mouse.move(box.x + 30, box.y + 12);
  await page.waitForTimeout(400);
  expect(await dropdownHeight(page, "work")).toBe(0);
});

test("first scroll flies the pills onto the map as its labels, before any zooming", async ({ page }) => {
  await page.locator('[data-pill-toggle="work"]').click();
  await expect.poll(() => dropdownHeight(page, "work")).toBeGreaterThan(50);
  await toLabelledMap(page);
  // Still the overview: no section has been zoomed into, and the open dropdown closed.
  await expect.poll(() => shownIds(page, "data-frame")).toEqual([]);
  await expect.poll(() => dropdownHeight(page, "work")).toBe(0);

  // The panel's (now empty) buttons can't be clicked while the pills are on the map.
  const toggle = (await page.locator('[data-pill-toggle="work"]').boundingBox())!;
  await page.mouse.click(toggle.x + toggle.width / 2, toggle.y + toggle.height / 2);
  await page.waitForTimeout(400);
  expect(await dropdownHeight(page, "work")).toBe(0);
});

test("scrolling with the mouse over the panel still starts the journey", async ({ page }) => {
  const box = (await page.getByTestId("info-panel").boundingBox())!;
  await scrollStep(page, 1, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await expectLabelledMap(page);
});

test("the second scroll zooms into About: centred title, no map labels", async ({ page }) => {
  await toLabelledMap(page);
  await scrollStep(page, 1);
  await expectCard(page, "about");
  await expect.poll(() => shownIds(page, "data-label")).toEqual([]);
  await expect.poll(() => shownIds(page, "data-heading")).toEqual(["about"]);
  await expect.poll(() => shownIds(page, "data-frame")).toEqual(["about"]);
});

test("About layout: a full-screen grid of tiles under the title, headshot tile over the map image", async ({ page }) => {
  await toLabelledMap(page);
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
        const title = R('[data-heading="about"] span');
        const near = (a: number, b: number) => Math.abs(a - b) <= 2;
        const tiles = [...document.querySelectorAll('[data-card="about"] > div > div')];
        return {
          slotOverMapImage: near(slot.left, frame.left) && near(slot.top, frame.top) && near(slot.width, frame.width) && near(slot.height, frame.height),
          headshotTopLeft: near(slot.left, card.left) && near(slot.top, card.top),
          gridCentred: near((card.left + card.right) / 2, innerWidth / 2),
          gridFillsWidth: card.width >= Math.min(1240, innerWidth - 96) - 2,
          gridReachesBottom: innerHeight - card.bottom <= 40,
          titleCentred: near((title.left + title.right) / 2, innerWidth / 2),
          titleAboveGrid: title.bottom <= card.top,
          fiveTiles: tiles.length === 5,
          nothingCutOff: tiles.every((t) => t.scrollHeight <= t.clientHeight + 1 && t.scrollWidth <= t.clientWidth + 1),
        };
      });
      return Object.entries(r).filter(([, ok]) => !ok).map(([k]) => k);
    }, { timeout: 10_000 })
    .toEqual([]);
  const about = page.locator('[data-card="about"]');
  for (const text of ["Quick facts", "Photos", "Hobbies", "Toronto, Ontario"]) await expect(about).toContainText(text);
  await expect(about.locator("[data-photo]")).toHaveCount(3);
});

test("every section except About is one centred card with no picture", async ({ page }) => {
  for (const id of ["education", "work", "projects", "opensource", "contact"]) {
    await page.goto("/");
    await toLabelledMap(page);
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
  await expect(page.getByText("TrailSense")).toHaveCount(0);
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

test("scrolling visits every section in order, then flies the labels back into the panel", async ({ page }) => {
  await toLabelledMap(page);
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
  await expectLabelledMap(page);
  await scrollStep(page, 1);
  await expectOpeningView(page);
  // And back up again: labels fly out onto the map once more.
  await scrollStep(page, -1);
  await expectLabelledMap(page);
});

test("scrolling back up from the labelled map returns to the landing view", async ({ page }) => {
  await toLabelledMap(page);
  await scrollStep(page, -1);
  await expectOpeningView(page);
});

test("clicking a map label flies straight there without revealing the sections in between", async ({ page }) => {
  await toLabelledMap(page);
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
  await expect.poll(() => shownIds(page, "data-pill")).toEqual([]);

  // Scrolling continues normally from where the flight landed.
  await scrollStep(page, -1);
  await expectCard(page, "opensource");
});

test("after jumping back from the end of the journey, scrolling still moves to the next section", async ({ page }) => {
  // Regression: the scroll stopped responding after a backwards jump.
  // Step to the end, letting each section settle so scroll-snap can't land one short.
  await toLabelledMap(page);
  for (const s of SECTIONS) {
    await scrollStep(page, 1);
    await expectCard(page, s.id);
  }
  await scrollStep(page, 1);
  await expectLabelledMap(page);
  await waitForScrollRest(page);

  await page.locator('[data-label="education"]').click();
  await expectCard(page, "education");
  await scrollStep(page, 1);
  await expectCard(page, "work");
});

test("contact icons link out and show their name on hover", async ({ page }) => {
  await toLabelledMap(page);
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
