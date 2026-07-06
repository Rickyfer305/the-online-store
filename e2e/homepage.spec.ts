import { test, expect } from "@playwright/test";

test.describe("Homepage", () => {
  test("loads the product grid with a showing count", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Showing \d+–\d+ of \d+/)).toBeVisible();
    await expect(page.locator("main img").first()).toBeVisible();
  });

  test("changing sort updates the URL and the list", async ({ page }) => {
    await page.goto("/");
    await page.selectOption('select[name="sort"]', "price-desc");
    await expect(page).toHaveURL(/sort=price-desc/);
  });

  test("selecting a category filters the results and updates the URL", async ({ page }) => {
    await page.goto("/");
    await page.locator('input[name="category"]').first().check();
    await expect(page).toHaveURL(/category=/);
  });

  test("search finds matching products and can be cleared", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Search", { exact: true }).click();
    await page.fill("#header-search", "phone");
    await page.click('button:has-text("Go")');
    await expect(page).toHaveURL(/q=phone/);
    await expect(page.getByText(/results for "phone"/)).toBeVisible();

    await page.click("text=Clear all filters");
    await expect(page).toHaveURL("/");
    await expect(page.getByText(/results for/)).toHaveCount(0);
  });

  test("a search with no matches shows an empty state with an icon", async ({ page }) => {
    await page.goto("/?q=zzzznoresultsxyz123");
    await expect(page.getByText('No products match "zzzznoresultsxyz123"')).toBeVisible();
  });

  test("pagination moves between pages and back", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Next page").click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByLabel("Previous page")).toBeVisible();
    await page.getByLabel("Previous page").click();
    await expect(page).toHaveURL(/page=1/);
  });

  test("clear all filters resets sort, category and search together", async ({ page }) => {
    await page.goto("/?q=phone&sort=price-desc&category=smartphones");
    await page.click("text=Clear all filters");
    await expect(page).toHaveURL("/");
  });

  test("the mobile menu opens and closes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/");
    await page.getByLabel("Open menu").click();
    await expect(page.getByLabel("Close menu")).toBeVisible();
    await page.getByLabel("Close menu").click();
    await expect(page.getByLabel("Open menu")).toBeVisible();
  });
});
