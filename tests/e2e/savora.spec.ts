import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

const live = process.env.SAVORA_LIVE_GEOAPIFY === "1";
const pune = { latitude: 18.5367, longitude: 73.8939 };
const api = "http://127.0.0.1:4100";

async function usePuneLocation(page: Page) {
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation(pune);
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByText(/Location ready/u)).toBeVisible();
}

test("add a place, find its pin, save a source and record a visit", async ({ page }) => {
  test.skip(live, "Use the mocked run for the regular suite.");
  await page.goto("/places/new");
  await page.getByRole("searchbox", { name: "Search existing restaurants" }).fill("Browser Library Bistro");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText(/No catalog matches/u)).toBeVisible();
  await page.getByLabel("Type", { exact: true }).fill("Bistro");
  await page.getByLabel("City", { exact: true }).filter({ visible: true }).fill("Nashik");
  await page.getByLabel("Neighbourhood", { exact: true }).filter({ visible: true }).fill("New Nashik");
  await page.getByLabel("Outlet address").fill("11 Browser Lane");
  await page.getByLabel("Latitude (optional)").fill("19.99");
  await page.getByLabel("Longitude (optional)").fill("73.77");
  await page.getByRole("button", { name: "Add to Discover" }).click();
  await expect(page.getByRole("heading", { name: "Browser Library Bistro" })).toBeVisible();
  const detail = page.url();

  await page.getByText("Save place", { exact: true }).filter({ visible: true }).click();
  await page.getByLabel("Why save it? (optional)").fill("Try the lunch special");
  await page.getByLabel("Original link (optional)").fill("https://example.com/discovered-bistro");
  await page.getByRole("button", { name: "Save place", exact: true }).click();
  await expect(page.getByRole("link", { name: "example.com" })).toBeVisible();
  await page.getByRole("button", { name: "Like", exact: true }).click();
  await expect(page.getByRole("button", { name: "Like", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Mark visited" }).click();
  await expect(page.getByRole("heading", { name: /Quick feedback/u })).toBeVisible();
  await page.getByText("Loved it", { exact: true }).click();
  await page.getByRole("button", { name: "Save feedback" }).click();
  await expect(page.getByText("Saved.", { exact: true }).last()).toBeVisible();

  await page.goto("/saved?filter=visited");
  await expect(page.getByRole("link", { name: "Browser Library Bistro" })).toBeVisible();
  await page.goto(detail);
  const history = page.getByText("Visit history", { exact: true });
  await history.click();
  await expect(history.locator("..").getByText(/Loved it/u)).toBeVisible();
  await page.goto("/");
  await page.getByRole("searchbox").fill("Browser Library Bistro");
  await page.getByRole("button", { name: "Find places" }).click();
  await expect(page.getByRole("link", { name: "Browser Library Bistro" })).toBeVisible();
  await expect(page).toHaveURL(/\/search\?search=Browser\+Library\+Bistro/u);
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await expect(page.getByTitle("Browser Library Bistro, New Nashik")).toBeVisible();
});

test("compare three outlets, rotate picks and confirm a dining plan later", async ({ page, request }) => {
  test.skip(live, "Use the mocked run for the regular suite.");
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [index, name] of ["Decision Noodles", "Decision Bakery", "Decision Counter", "Decision Diner"].entries()) {
    const response = await request.post(`${api}/restaurants`, { data: {
      name, type: "Restaurant", city: "Decision City", locality: "Test Market", address: `${index} Test Street`,
      description: "Good for a quick lunch", cuisines: [index === 0 ? "Chinese" : "Continental"], latitude: null, longitude: null,
    } });
    expect(response.status()).toBe(201);
  }
  await page.goto("/recommend");
  await page.getByText(/What are you in the mood for/u).click();
  await page.getByLabel("City", { exact: true }).fill("Decision City");
  await page.getByRole("button", { name: "Recommend something for me" }).click();
  const compare = page.getByRole("button", { name: /Compare Decision/u });
  for (const name of ["Decision Noodles", "Decision Bakery", "Decision Counter"]) {
    await page.getByRole("button", { name: `Compare ${name}` }).click();
  }
  const comparison = page.getByRole("region", { name: "Restaurant comparison" });
  await expect(comparison.getByRole("article")).toHaveCount(3);
  await expect(comparison.getByText("Unrated")).toHaveCount(3);
  await expect(compare.filter({ hasText: "Decision Diner" })).toBeDisabled();
  const pick = page.getByRole("region", { name: "Savora’s pick" });
  await page.getByRole("button", { name: "Pick for me" }).click();
  const seen = new Set<string>();
  for (let index = 0; index < 4; index++) {
    if (index) await pick.getByRole("button", { name: "Suggest another" }).click();
    const name = await pick.getByRole("heading", { level: 2 }).innerText();
    expect(seen.has(name)).toBe(false);
    seen.add(name);
  }
  await pick.getByRole("button", { name: "Suggest another" }).click();
  await expect(page.getByText(/seen every pick/u)).toBeVisible();
  await pick.getByRole("button", { name: "Let’s go here" }).click();
  await expect(pick.getByText(/Dining plan saved/u)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Did you visit/u)).toHaveCount(0);

  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    expect((await db.query("UPDATE dining_intentions SET prompt_after = NOW() - INTERVAL '1 minute' WHERE status = 'PENDING'")).rowCount).toBe(1);
  } finally {
    await db.end();
  }
  await page.goto("/");
  await expect(page.getByText(/Did you visit Decision/u)).toBeVisible();
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await page.getByRole("link", { name: "Add optional feedback" }).click();
  await expect(page.getByRole("heading", { name: /Quick feedback/u })).toBeVisible();
  await expect(page.getByText("Visited · 1 visit", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Like", exact: true })).toHaveAttribute("aria-pressed", "false");
});

test("recommend a nearby Pune outlet beyond 3 km, then review and import it before planning", async ({ page }) => {
  test.skip(live, "Use the mocked run for the regular suite.");
  await page.goto("/recommend");
  await page.getByText(/What are you in the mood for/u).click();
  await usePuneLocation(page);
  await page.getByLabel(/Maximum distance/u).fill("8");
  await page.getByLabel(/Include Geoapify/u).check();
  await page.getByRole("button", { name: "Recommend something for me" }).click();
  await expect(page.getByRole("heading", { name: "Browser Test Coffee House" })).toBeVisible();
  const pick = page.getByRole("region", { name: "Savora’s pick" });
  await page.getByRole("button", { name: "Pick for me" }).click();
  await expect(pick.getByRole("heading", { name: "Browser Test Coffee House" })).toBeVisible();
  await pick.getByRole("button", { name: "Let’s go here" }).click();
  await expect(pick.getByLabel("City", { exact: true })).toHaveValue("Pune");
  await pick.getByLabel("Outlet address").fill("4 Coffee Lane, reviewed");
  await pick.getByLabel("Save to my library").check();
  await pick.getByRole("button", { name: "Import and save dining plan" }).click();
  await expect(page.getByText(/Place imported and dining plan saved/u)).toBeVisible();
  await expect(page.getByText("4 Coffee Lane, reviewed")).toBeVisible();
  await page.goto("/saved");
  await expect(page.getByRole("link", { name: "Browser Test Coffee House" })).toBeVisible();
});

test("@live Geoapify nearby search, map pin and reviewed import in Pune", async ({ page }) => {
  test.skip(!live, "Enable with SAVORA_LIVE_GEOAPIFY=1 and configure GEOAPIFY_API_KEY.");
  await page.goto("/places/new");
  await page.getByText("Search outside Savora", { exact: true }).filter({ visible: true }).click();
  await usePuneLocation(page);
  await page.getByRole("button", { name: "Search outside Savora" }).click();
  const result = page.getByRole("listitem").filter({ hasText: /Pune/u }).filter({ has: page.getByRole("button", { name: "Review for import" }) }).first();
  await expect(result).toContainText(/km straight-line distance/u);
  const name = await result.locator("strong").innerText();
  await page.getByRole("button", { name: "Show results on map" }).click();
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
  await result.getByRole("button", { name: "Review for import" }).click();
  const review = page.getByRole("heading", { name: `Review ${name}`, exact: true }).locator("..");
  await expect(review.getByLabel("City", { exact: true })).toHaveValue("Pune");
  await page.getByRole("button", { name: "Import place" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your library" })).toBeVisible();
  await page.goto(`/?search=${encodeURIComponent(name)}`);
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
});
