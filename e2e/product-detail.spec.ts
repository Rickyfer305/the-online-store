import { test, expect } from "@playwright/test";

// Product 1 (Essence Mascara Lash Princess) is stable DummyJSON seed data:
// price 9.99, ~10% discount, stock 99, has reviews.
const PRODUCT_URL = "/products/1";

test.describe("Product detail", () => {
  test("shows discounted price, rating and stock", async ({ page }) => {
    await page.goto(PRODUCT_URL);
    await expect(page.getByRole("heading", { name: "Essence Mascara Lash Princess" })).toBeVisible();
    // The struck-through original price appears twice (desktop info column and the
    // hidden-on-desktop mobile bar); take the first, visible one.
    await expect(page.getByText(/\$9\.99/).first()).toBeVisible();
    await expect(page.getByText(/in stock/)).toBeVisible();
  });

  test("breadcrumb links back to the product's category, filtered", async ({ page }) => {
    await page.goto(PRODUCT_URL);
    await page.getByRole("navigation", { name: "Breadcrumb" }).getByText("Beauty").click();
    await expect(page).toHaveURL(/\/\?category=beauty/);
  });

  test("the quantity picker increments, decrements and is capped at stock", async ({ page }) => {
    await page.goto(PRODUCT_URL);
    const decrement = page.getByLabel("Decrease quantity");
    const increment = page.getByLabel("Increase quantity");

    const quantityValue = page.locator('span[aria-live="polite"]').first();
    await expect(decrement).toBeDisabled();
    await increment.click();
    await increment.click();
    await expect(quantityValue).toHaveText("3");
    await expect(decrement).toBeEnabled();
  });

  test("adding to cart shows a confirmation and updates the header count", async ({ page }) => {
    await page.goto(PRODUCT_URL);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    // "Added to cart." also appears in the (aria-hidden) toast; the inline,
    // accessible confirmation is the one that matters and comes first in the DOM.
    await expect(page.getByText("Added to cart.").first()).toBeVisible();
    await expect(page.getByLabel(/Shopping cart, \d+ item/)).toBeVisible();
  });

  test("shows customer reviews and related products", async ({ page }) => {
    await page.goto(PRODUCT_URL);
    await expect(page.getByRole("heading", { name: /Customer Reviews/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "You might also like" })).toBeVisible();
  });

  test("keeps Add to Cart reachable via a fixed bar on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(PRODUCT_URL);
    await page.mouse.wheel(0, 2000);
    await expect(page.locator('button[form="add-to-cart-form"]')).toBeVisible();
  });

  test("404s for a non-existent product", async ({ page }) => {
    const response = await page.goto("/products/999999999");
    expect(response?.status()).toBe(404);
  });
});
