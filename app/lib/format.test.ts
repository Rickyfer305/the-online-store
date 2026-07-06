import { describe, it, expect } from "vitest";
import { applyDiscount, formatCategoryName, formatPrice, getDiscountedPrice } from "./format";

describe("formatPrice", () => {
  it("formats a number as USD currency", () => {
    expect(formatPrice(9.99)).toBe("$9.99");
    expect(formatPrice(0)).toBe("$0.00");
  });
});

describe("applyDiscount", () => {
  it("returns the original price when there is no discount", () => {
    expect(applyDiscount(100, 0)).toBe(100);
  });

  it("applies a percentage discount", () => {
    expect(applyDiscount(200, 10)).toBe(180);
  });

  it("rounds to the nearest cent", () => {
    expect(applyDiscount(9.99, 10.48)).toBeCloseTo(8.94, 2);
  });

  it("floors at zero for a 100% discount", () => {
    expect(applyDiscount(50, 100)).toBe(0);
  });
});

describe("getDiscountedPrice", () => {
  it("reports no discount and the original price when discountPercentage is 0", () => {
    expect(getDiscountedPrice({ price: 50, discountPercentage: 0 })).toEqual({
      hasDiscount: false,
      finalPrice: 50,
    });
  });

  it("reports a discount and the discounted price otherwise", () => {
    expect(getDiscountedPrice({ price: 200, discountPercentage: 10 })).toEqual({
      hasDiscount: true,
      finalPrice: 180,
    });
  });

  it("reports no discount when the percentage is too small to move the rounded price", () => {
    // Real DummyJSON data: a 0.16% cut on $1.49 rounds right back to $1.49.
    expect(getDiscountedPrice({ price: 1.49, discountPercentage: 0.16 })).toEqual({
      hasDiscount: false,
      finalPrice: 1.49,
    });
  });
});

describe("formatCategoryName", () => {
  it("title-cases hyphenated slugs", () => {
    expect(formatCategoryName("mens-shirts")).toBe("Mens Shirts");
    expect(formatCategoryName("skin-care")).toBe("Skin Care");
  });

  it("leaves a single-word slug capitalized", () => {
    expect(formatCategoryName("beauty")).toBe("Beauty");
  });
});
