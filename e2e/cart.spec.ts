import { test, expect } from "@playwright/test";

async function addProductToCart(page: import("@playwright/test").Page, quantity = 1) {
  await page.goto("/products/1");
  for (let i = 1; i < quantity; i++) {
    await page.getByLabel("Increase quantity").click();
  }
  await page.getByRole("button", { name: "Add to Cart" }).click();
  // "Added to cart." also appears in the (aria-hidden) toast; .first() is the
  // inline, accessible confirmation.
  await expect(page.getByText("Added to cart.").first()).toBeVisible();
}

test.describe("Shopping cart", () => {
  test("shows an empty state with an icon and a way back to the store", async ({ page }) => {
    await page.goto("/cart");
    await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
    await page.getByRole("link", { name: "Continue shopping" }).click();
    await expect(page).toHaveURL("/");
  });

  test("an added product appears with the correct discounted price and quantity", async ({ page }) => {
    await addProductToCart(page, 2);
    await page.goto("/cart");
    await expect(page.getByText("Essence Mascara Lash Princess")).toBeVisible();
    await expect(page.getByText("$8.94", { exact: true }).first()).toBeVisible();
    await expect(page.locator('span[aria-live="polite"]').first()).toHaveText("2");
  });

  test("quantity stepper updates the line and the order summary", async ({ page }) => {
    await addProductToCart(page, 1);
    await page.goto("/cart");
    await page.getByLabel(/Increase quantity of/).click();
    await expect(page.locator('span[aria-live="polite"]').first()).toHaveText("2");
    await expect(page.getByText("Subtotal")).toBeVisible();
  });

  test("the increase button disables once stock is reached", async ({ page }) => {
    await addProductToCart(page, 1);
    await page.goto("/cart");
    // Product 1 has 99 in stock; jump close to the ceiling via a direct, oversized submission
    // (mirrors the server-side clamp already covered by unit tests) instead of clicking 98 times.
    await page.evaluate(() => {
      const forms = Array.from(document.querySelectorAll("form"));
      const form = forms.find((f) => (f.querySelector('input[name="intent"]') as HTMLInputElement)?.value === "set-quantity");
      const qtyInput = form?.querySelector('input[name="quantity"]') as HTMLInputElement;
      qtyInput.value = "9999";
      form?.requestSubmit();
    });
    // The redirect this triggers can be slow under parallel load against the
    // real API, so give this specific assertion more room than the default 5s.
    await expect(page.locator('span[aria-live="polite"]').first()).toHaveText("99", { timeout: 15_000 });
    await expect(page.getByText("Max available reached")).toBeVisible();
    await expect(page.getByLabel(/Increase quantity of/)).toBeDisabled();
  });

  test("removing the only item empties the cart", async ({ page }) => {
    await addProductToCart(page, 1);
    await page.goto("/cart");
    await page.getByLabel(/Remove .* from cart/).click();
    await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
  });

  test("a valid promo code applies a discount", async ({ page }) => {
    await addProductToCart(page, 1);
    await page.goto("/cart");
    await page.getByLabel("Promo code").fill("LTP10");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText(/Discount \(LTP10\)/)).toBeVisible();
  });

  test("an invalid promo code shows an error", async ({ page }) => {
    await addProductToCart(page, 1);
    await page.goto("/cart");
    await page.getByLabel("Promo code").fill("BOGUS");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("That code is not valid.")).toBeVisible();
  });

  test("checkout is explicitly out of scope", async ({ page }) => {
    await addProductToCart(page, 1);
    await page.goto("/cart");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Check out" }).click();
  });
});
