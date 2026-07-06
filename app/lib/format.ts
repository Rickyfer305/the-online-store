const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatPrice(value: number): string {
  return currency.format(value);
}

export function applyDiscount(price: number, discountPercentage: number): number {
  return Math.round(price * (1 - discountPercentage / 100) * 100) / 100;
}

export function getDiscountedPrice(product: { price: number; discountPercentage: number }) {
  const finalPrice = applyDiscount(product.price, product.discountPercentage);
  // Compare the rounded price, not the raw percentage: a sub-cent discount
  // (e.g. 0.16% on a $1.49 item) rounds away to nothing and would otherwise
  // show a "-0%" badge next to two identical prices.
  return { hasDiscount: finalPrice < product.price, finalPrice };
}

/** DummyJSON category slugs (e.g. "mens-shirts") formatted as display names ("Mens Shirts"). */
export function formatCategoryName(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
