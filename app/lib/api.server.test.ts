import { describe, it, expect, vi, beforeEach } from "vitest";
import { getProducts, getProduct, getRelatedProducts, getCategories, parseSort } from "./api.server";
import { PAGE_SIZE } from "./constants";
import { SORT_OPTIONS } from "./sort-options";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe("parseSort", () => {
  it("accepts every known sort value", () => {
    for (const option of SORT_OPTIONS) {
      expect(parseSort(option.value)).toBe(option.value);
    }
  });

  it("falls back to default for unknown or missing values", () => {
    expect(parseSort("not-a-real-sort")).toBe("default");
    expect(parseSort(null)).toBe("default");
  });
});

describe("getProducts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("paginates a category-less request and reports the showing range", async () => {
    const products = Array.from({ length: PAGE_SIZE }, (_, i) => ({
      id: i + 1,
      title: `Product ${i + 1}`,
      price: 10,
      rating: 4,
    }));
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ products, total: 25 }));

    const result = await getProducts({ page: 2 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(3);
    expect(result.showingFrom).toBe(10);
    expect(result.showingTo).toBe(18);
  });

  it("requests discountPercentage so listings can show discounted prices", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      expect(url.searchParams.get("select")).toContain("discountPercentage");
      return jsonResponse({ products: [], total: 0 });
    });

    await getProducts({});
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("clamps an out-of-range page and refetches with the clamped value", async () => {
    const products = [{ id: 1, title: "A", price: 5, rating: 3 }];
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => jsonResponse({ products, total: 1 }));

    const result = await getProducts({ page: 5 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.page).toBe(1);
  });

  it("merges, sorts and paginates when multiple categories are selected", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("category/beauty")) {
        return jsonResponse({ products: [{ id: 1, title: "Zebra Cream", price: 30, rating: 4 }] });
      }
      if (url.includes("category/fragrances")) {
        return jsonResponse({ products: [{ id: 2, title: "Apple Perfume", price: 10, rating: 5 }] });
      }
      throw new Error(`unexpected url ${url}`);
    });

    const result = await getProducts({
      page: 1,
      sort: "title-asc",
      categories: ["beauty", "fragrances"],
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.total).toBe(2);
    expect(result.products.map((p) => p.title)).toEqual(["Apple Perfume", "Zebra Cream"]);
  });
});

describe("getProducts search", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("searches via /products/search when a query is given and no category is selected", async () => {
    const products = [{ id: 1, title: "iPhone 13", price: 999, rating: 4.5, category: "smartphones" }];
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      expect(url.pathname).toBe("/products/search");
      expect(url.searchParams.get("q")).toBe("iphone");
      return jsonResponse({ products, total: 1 });
    });

    const result = await getProducts({ query: "iphone" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.total).toBe(1);
    expect(result.products).toEqual(products);
  });

  it("treats an empty or whitespace-only query as no search at all", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      expect(url.pathname).toBe("/products");
      return jsonResponse({ products: [], total: 0 });
    });

    await getProducts({ query: "   " });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("URL-encodes special characters in the search term", async () => {
    const weirdQuery = "a & b # c?";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      expect(url.searchParams.get("q")).toBe(weirdQuery);
      return jsonResponse({ products: [], total: 0 });
    });

    await getProducts({ query: weirdQuery });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns an empty, well-formed result when a search has no matches", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ products: [], total: 0 }));

    const result = await getProducts({ query: "no-such-product-xyz" });

    expect(result).toMatchObject({ products: [], total: 0, page: 1, totalPages: 1, showingFrom: 0, showingTo: 0 });
  });

  it("clamps an out-of-range page for a search and refetches", async () => {
    const products = [{ id: 1, title: "Only match", price: 5, rating: 3, category: "beauty" }];
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => jsonResponse({ products, total: 1 }));

    const result = await getProducts({ query: "match", page: 5 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.page).toBe(1);
  });

  it("combines a search with category filters by fetching all matches and filtering, sorting and paginating in memory", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      expect(url.pathname).toBe("/products/search");
      expect(url.searchParams.get("q")).toBe("cream");
      expect(url.searchParams.get("limit")).toBe("0");
      return jsonResponse({
        products: [
          { id: 1, title: "Zebra Cream", price: 30, rating: 4, category: "beauty" },
          { id: 2, title: "Apple Cream", price: 10, rating: 5, category: "skin-care" },
          { id: 3, title: "Ignored Cream", price: 1, rating: 1, category: "furniture" },
        ],
      });
    });

    const result = await getProducts({
      query: "cream",
      sort: "title-asc",
      categories: ["beauty", "skin-care"],
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.total).toBe(2);
    expect(result.products.map((p) => p.title)).toEqual(["Apple Cream", "Zebra Cream"]);
  });

  it("returns zero results when the search matches products outside the selected categories", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        products: [{ id: 1, title: "Cream", price: 30, rating: 4, category: "furniture" }],
      })
    );

    const result = await getProducts({ query: "cream", categories: ["beauty"] });

    expect(result.total).toBe(0);
    expect(result.products).toEqual([]);
  });

  it("throws a 502 Response when the search endpoint fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({}, 500));
    await expect(getProducts({ query: "iphone" })).rejects.toMatchObject({ status: 502 });
  });

  it("throws a 502 Response when the search+category endpoint fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({}, 500));
    await expect(getProducts({ query: "iphone", categories: ["beauty"] })).rejects.toMatchObject({
      status: 502,
    });
  });
});

describe("getProduct", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects non-numeric or non-positive ids without calling fetch", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    await expect(getProduct("not-a-number")).rejects.toMatchObject({ status: 404 });
    await expect(getProduct(-1)).rejects.toMatchObject({ status: 404 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws a 404 Response when the API reports the product is missing", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({}, 404));
    await expect(getProduct(999)).rejects.toMatchObject({ status: 404 });
  });

  it("throws a 502 Response on other API failures", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({}, 500));
    await expect(getProduct(1)).rejects.toMatchObject({ status: 502 });
  });

  it("returns the parsed product on success", async () => {
    const product = { id: 1, title: "Widget", price: 9.99 };
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(product));
    await expect(getProduct(1)).resolves.toMatchObject(product);
  });
});

describe("getRelatedProducts", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches the category and excludes the current product, capped at the limit", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      expect(url.pathname).toBe("/products/category/beauty");
      expect(url.searchParams.get("limit")).toBe("3");
      return jsonResponse({
        products: [
          { id: 1, title: "Current product", category: "beauty" },
          { id: 2, title: "Other A", category: "beauty" },
          { id: 3, title: "Other B", category: "beauty" },
        ],
      });
    });

    const result = await getRelatedProducts("beauty", 1, 2);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.map((p) => p.id)).toEqual([2, 3]);
  });

  it("returns an empty list when the category has no other products", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ products: [{ id: 1, title: "Only product", category: "beauty" }] })
    );

    const result = await getRelatedProducts("beauty", 1);
    expect(result).toEqual([]);
  });

  it("throws a 502 Response when the category endpoint fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({}, 500));
    await expect(getRelatedProducts("beauty", 1)).rejects.toMatchObject({ status: 502 });
  });
});

describe("getCategories", () => {
  it("keeps only the slug and name fields", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse([{ slug: "beauty", name: "Beauty", url: "https://x" }])
    );
    await expect(getCategories()).resolves.toEqual([{ slug: "beauty", name: "Beauty" }]);
  });
});
