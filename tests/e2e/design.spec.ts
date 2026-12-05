import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

test("search-first routes keep bookmarks, collections, filters and responsive navigation working", async ({ page }) => {
  test.skip(process.env.SAVORA_LIVE_GEOAPIFY === "1", "Use the regular run for the design checks.");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search places" }).fill("Good pizza near Indiranagar");
  await page.getByRole("button", { name: "Find places" }).click();
  await expect(page.getByRole("heading", { name: "Search results" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Remove locality filter Indiranagar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Toit", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Bookmark Toit" }).click();
  const bookmark = page.getByRole("button", { name: "Remove Toit from saved places" });
  await expect(bookmark).toHaveAttribute("aria-pressed", "true");
  await expect(bookmark).toBeEnabled();
  await page.reload();
  await expect(page.getByRole("button", { name: "Remove Toit from saved places" })).toBeVisible();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Saved" }).click();
  await expect(page.getByRole("heading", { name: "Your food library" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Toit", exact: true })).toBeVisible();
  await page.getByText("New playlist", { exact: true }).click();
  await page.getByLabel("Playlist name").fill("Friday table");
  await page.getByRole("button", { name: "Create playlist" }).click();
  await expect(page.getByText("Friday table", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Toit", exact: true }).click();
  await page.getByText("Add to a collection", { exact: true }).click();
  await page.getByRole("combobox", { name: "Playlist", exact: true }).selectOption({ label: "Friday table" });
  await page.getByRole("button", { name: "Save to playlist" }).click();
  await expect(page.getByRole("link", { name: "Friday table" })).toBeVisible();
  await page.goto("/explore?filters=1#filters");
  const city = page.getByRole("combobox", { name: "City", exact: true });
  await expect(city).toBeVisible();
  await city.selectOption("Bengaluru");
  await page.getByRole("combobox", { name: "Neighbourhood", exact: true }).selectOption("Indiranagar");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("link", { name: "Remove locality filter Indiranagar" })).toBeVisible();
  await page.goto("/recommend?mode=explore");
  await expect(page.getByRole("region", { name: "Your recommendations" })).toBeVisible();
  await page.goto("/search?search=savora-no-such-outlet-fixture");
  await expect(page.getByRole("heading", { name: "No matching places" })).toBeVisible();
  await page.goto("/places/savora-no-such-outlet-fixture");
  await expect(page.getByRole("heading", { name: "Place not found" })).toBeVisible();
});

test("rendered pages fit six viewport widths and support reduced motion", async ({ page }) => {
  test.skip(process.env.SAVORA_LIVE_GEOAPIFY === "1", "Use the regular run for the design checks.");
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const folder = process.env.SAVORA_SCREENSHOT_DIR;
  if (folder) await mkdir(folder, { recursive: true });
  const pages = [
    ["home", "/"], ["search", "/search?search=Good+pizza+near+Indiranagar"], ["explore", "/explore"],
    ["saved", "/saved"], ["restaurant", "/places/toit-indiranagar"], ["recommend", "/recommend"], ["add", "/places/new"],
  ];
  for (const width of [1440, 1280, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: width >= 768 ? 1000 : 844 });
    for (const [name, path] of pages) {
      await page.goto(path);
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (name === "home") await expect(page.getByRole("heading", { name: "Made for your taste." })).toBeVisible();
      const measured = await page.evaluate(async () => {
        await document.fonts.ready;
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          fontToken: getComputedStyle(document.documentElement).getPropertyValue("--font-space"),
          background: getComputedStyle(document.body).backgroundColor,
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        };
      });
      expect(measured.overflow, `${name} has horizontal overflow at ${width}px`).toBe(false);
      expect(measured.fontToken, `${name} is missing the font token`).toBeTruthy();
      expect(measured.background).toBe("rgb(246, 251, 222)");
      expect(measured.reduced).toBe(true);
      if (folder && (width === 1440 || width === 390 || (width === 768 && ["home", "explore"].includes(name)))) {
        await page.screenshot({ path: join(folder, `${name}-${width}.png`), fullPage: true, animations: "disabled" });
      }
    }
  }
});
