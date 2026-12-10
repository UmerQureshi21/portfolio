import { test, expect } from "./fixtures";

// On phones the site shows the same simple jot-note layout as the old site's mobile view,
// in the /map colour theme, with Ayro, OSSD and TrailSense left out and an Open Source section added.

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("map-mobile")).toBeVisible();
});

test("shows the simple list layout, not the map, and no photo", async ({ page }) => {
  await expect(page.locator("[data-label], [data-frame], [data-card]")).toHaveCount(0);
  const usesMapImage = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("*")].some((el) => getComputedStyle(el).backgroundImage.includes("image.png")),
  );
  expect(usesMapImage).toBe(false);
  await expect(page.locator('img[src="/headshot.jpg"]')).toHaveCount(0);
});

test("uses the /map colour theme", async ({ page }) => {
  const root = page.getByTestId("map-mobile").locator(":scope > div");
  await expect(root).toHaveCSS("background-color", "rgb(33, 27, 23)"); // #211B17
  await expect(root).toHaveCSS("color", "rgb(232, 221, 197)"); // #E8DDC5
});

test("shows the name and each section in order", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hi, I'm Umer Qureshi");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Experience", "Education", "Projects", "Open Source"]);
});

test("experience lists MPAC, One Step Forward and Morton Way, but not Ayro", async ({ page }) => {
  for (const text of ["Municipal Property Assessment Corporation", "One Step Forward", "Morton Way Public School"]) {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
  await expect(page.getByText("Ayro", { exact: true })).toHaveCount(0);
  await expect(page.locator('img[src="/logos/ayro.png"]')).toHaveCount(0);
});

test("education shows the 2029 graduation and never mentions OSSD", async ({ page }) => {
  await expect(page.getByText("McMaster University, Expected April 2029")).toBeVisible();
  const text = await page.getByTestId("map-mobile").innerText();
  expect(text).not.toMatch(/OSSD|Brampton Centennial/);
});

test("projects show KarahiHub and TripSlice with GitHub and live links, and no TrailSense", async ({ page }) => {
  for (const project of ["KarahiHub", "TripSlice"]) {
    await expect(page.getByText(project, { exact: true })).toBeVisible();
  }
  await expect(page.getByText("TrailSense")).toHaveCount(0);
  await expect(page.locator('a[href="https://karahi-hub.vercel.app/"]')).toBeAttached();
  await expect(page.locator('a[href="https://tidier-azure.vercel.app/"]')).toBeAttached();
});

test("open source is its own section with RabbitMQ", async ({ page }) => {
  await expect(page.getByText("RabbitMQ Java Client", { exact: true })).toBeVisible();
  await expect(page.locator('img[src="/journey/rabbitmq.svg"]')).toBeVisible();
  await expect(page.locator('a[href*="rabbitmq-java-client/pulls"]')).toBeAttached();
});

test("contact links are all there", async ({ page }) => {
  for (const href of [
    "https://github.com/UmerQureshi21",
    "https://linkedin.com/in/umerqureshi-m",
    "mailto:umerqis21@gmail.com",
    "https://x.com/qureshi2106",
  ]) {
    await expect(page.locator(`a[href="${href}"]`).first()).toBeAttached();
  }
});

test("all images load", async ({ page }) => {
  await page.mouse.wheel(0, 5000);
  const broken = await page.locator("img").evaluateAll((imgs) =>
    (imgs as HTMLImageElement[]).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute("src")),
  );
  expect(broken).toEqual([]);
});

test("nothing overflows sideways", async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
