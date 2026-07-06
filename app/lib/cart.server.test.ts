import { describe, it, expect } from "vitest";
import { addToCart, applyPromoCode, getCart, removeFromCart, setQuantity } from "./cart.server";

function cookieFrom(setCookieHeader: string): string {
  return setCookieHeader.split(";")[0];
}

function request(cookie?: string) {
  return new Request("https://example.com", cookie ? { headers: { Cookie: cookie } } : undefined);
}

const product = { id: 1, title: "Widget", price: 25, thumbnail: "widget.jpg", stock: 10 };
const otherProduct = { id: 2, title: "Gadget", price: 15, thumbnail: "gadget.jpg", stock: 10 };

describe("cart.server", () => {
  it("starts empty", async () => {
    const cart = await getCart(request());
    expect(cart).toMatchObject({ items: [], count: 0, subtotal: 0, shipping: 0, total: 0 });
  });

  it("adds a product and applies the flat shipping fee", async () => {
    const setCookie = await addToCart(request(), product);
    const cart = await getCart(request(cookieFrom(setCookie)));
    expect(cart.items).toHaveLength(1);
    expect(cart.count).toBe(1);
    expect(cart.subtotal).toBe(25);
    expect(cart.shipping).toBe(20);
    expect(cart.total).toBe(45);
  });

  it("increments quantity when the same product is added again", async () => {
    let setCookie = await addToCart(request(), product);
    setCookie = await addToCart(request(cookieFrom(setCookie)), product);
    const cart = await getCart(request(cookieFrom(setCookie)));
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].quantity).toBe(2);
    expect(cart.count).toBe(2);
  });

  it("adds the requested quantity in one call", async () => {
    const setCookie = await addToCart(request(), product, 3);
    const cart = await getCart(request(cookieFrom(setCookie)));
    expect(cart.items[0].quantity).toBe(3);
  });

  it("caps the quantity at the product's stock when adding", async () => {
    const lowStock = { ...product, stock: 2 };
    const setCookie = await addToCart(request(), lowStock, 5);
    const cart = await getCart(request(cookieFrom(setCookie)));
    expect(cart.items[0].quantity).toBe(2);
  });

  it("caps the combined quantity at stock when adding an item already in the cart", async () => {
    const lowStock = { ...product, stock: 3 };
    let setCookie = await addToCart(request(), lowStock, 2);
    setCookie = await addToCart(request(cookieFrom(setCookie)), lowStock, 2);
    const cart = await getCart(request(cookieFrom(setCookie)));
    expect(cart.items[0].quantity).toBe(3);
  });

  it("caps setQuantity at the item's stored stock", async () => {
    const lowStock = { ...product, stock: 4 };
    const added = await addToCart(request(), lowStock, 1);
    const updated = await setQuantity(request(cookieFrom(added)), lowStock.id, 99);
    const cart = await getCart(request(cookieFrom(updated)));
    expect(cart.items[0].quantity).toBe(4);
  });

  it("removes the item once its quantity is set to zero or below", async () => {
    const added = await addToCart(request(), product);
    const updated = await setQuantity(request(cookieFrom(added)), product.id, 0);
    const cart = await getCart(request(cookieFrom(updated)));
    expect(cart.items).toHaveLength(0);
    expect(cart.shipping).toBe(0);
  });

  it("removes a specific item and keeps the rest", async () => {
    let setCookie = await addToCart(request(), product);
    setCookie = await addToCart(request(cookieFrom(setCookie)), otherProduct);
    setCookie = await removeFromCart(request(cookieFrom(setCookie)), product.id);
    const cart = await getCart(request(cookieFrom(setCookie)));
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].id).toBe(otherProduct.id);
  });

  it("applies a valid promo code as a percentage discount", async () => {
    const setCookie = await addToCart(request(), product);
    const promoCookie = await applyPromoCode(request(cookieFrom(setCookie)), "ltp10");
    expect(promoCookie).not.toBeNull();
    const cart = await getCart(request(cookieFrom(promoCookie!)));
    expect(cart.promoCode).toBe("LTP10");
    expect(cart.discount).toBe(2.5);
    expect(cart.total).toBe(25 - 2.5 + 20);
  });

  it("rejects an unknown promo code", async () => {
    const setCookie = await addToCart(request(), product);
    const result = await applyPromoCode(request(cookieFrom(setCookie)), "BOGUS");
    expect(result).toBeNull();
  });

  it("clears the promo code once the cart becomes empty", async () => {
    let setCookie = await addToCart(request(), product);
    setCookie = (await applyPromoCode(request(cookieFrom(setCookie)), "LTP10"))!;
    setCookie = await removeFromCart(request(cookieFrom(setCookie)), product.id);
    const cart = await getCart(request(cookieFrom(setCookie)));
    expect(cart.promoCode).toBeNull();
  });
});
