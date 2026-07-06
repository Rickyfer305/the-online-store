import { PAGE_SIZE } from "./constants";
import { SORT_OPTIONS, type SortOption } from "./sort-options";

const BASE_URL = "https://dummyjson.com";

export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  brand?: string;
  thumbnail: string;
  images: string[];
}

export interface Review {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
}

export interface ProductDetail extends Product {
  shippingInformation: string;
  warrantyInformation: string;
  returnPolicy: string;
  reviews: Review[];
}

export interface Category {
  slug: string;
  name: string;
}

export interface ProductListResult {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
  showingFrom: number;
  showingTo: number;
}

const SORT_PARAMS: Record<Exclude<SortOption, "default">, { sortBy: keyof Product; order: "asc" | "desc" }> = {
  "title-asc": { sortBy: "title", order: "asc" },
  "price-asc": { sortBy: "price", order: "asc" },
  "price-desc": { sortBy: "price", order: "desc" },
  "rating-desc": { sortBy: "rating", order: "desc" },
};

const PRODUCT_FIELDS =
  "id,title,description,category,price,discountPercentage,rating,stock,brand,thumbnail,images";

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Response(`Could not load data from the products API (${response.status}).`, {
      status: 502,
    });
  }
  return response.json() as Promise<T>;
}

export function parseSort(value: string | null): SortOption {
  const valid = SORT_OPTIONS.map((option) => option.value);
  return valid.includes(value as SortOption) ? (value as SortOption) : "default";
}

function sortProducts(products: Product[], sort: SortOption): Product[] {
  if (sort === "default") return products;
  const { sortBy, order } = SORT_PARAMS[sort];
  const direction = order === "asc" ? 1 : -1;
  return [...products].sort((a, b) => {
    const left = a[sortBy];
    const right = b[sortBy];
    if (typeof left === "string" && typeof right === "string") {
      return left.localeCompare(right) * direction;
    }
    return (Number(left) - Number(right)) * direction;
  });
}

function paginate(products: Product[], total: number, page: number): ProductListResult {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    products,
    total,
    page: safePage,
    totalPages,
    showingFrom: total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1,
    showingTo: Math.min(safePage * PAGE_SIZE, total),
  };
}

/**
 * Fetches a page from a DummyJSON endpoint that already supports its own
 * limit/skip/sortBy/order (i.e. `/products` or `/products/search`), clamping
 * and refetching once if the requested page is out of range.
 */
async function fetchPaginated(
  basePath: string,
  baseParams: URLSearchParams,
  page: number,
  sort: SortOption
): Promise<ProductListResult> {
  const params = new URLSearchParams(baseParams);
  params.set("limit", String(PAGE_SIZE));
  params.set("skip", String((Math.max(1, page) - 1) * PAGE_SIZE));
  if (sort !== "default") {
    const { sortBy, order } = SORT_PARAMS[sort];
    params.set("sortBy", String(sortBy));
    params.set("order", order);
  }
  const data = await fetchJson<{ products: Product[]; total: number }>(
    `${BASE_URL}${basePath}?${params}`
  );
  const result = paginate(data.products, data.total, page);
  if (result.page !== page) {
    return fetchPaginated(basePath, baseParams, result.page, sort);
  }
  return result;
}

/**
 * Fetches a page of products. DummyJSON can sort, search and paginate on its
 * own, but only one dimension at a time: it can't combine a text search with
 * a category filter, or combine multiple categories in one request. So with
 * no category filter, the search/listing endpoint does all the work; with
 * one or more categories selected, we fetch the full matching set (either
 * every selected category, or every search match, in parallel) and merge,
 * sort and paginate here instead.
 */
export async function getProducts({
  page = 1,
  sort = "default",
  categories = [],
  query,
}: {
  page?: number;
  sort?: SortOption;
  categories?: string[];
  query?: string;
}): Promise<ProductListResult> {
  const trimmedQuery = query?.trim();

  if (categories.length === 0) {
    const baseParams = new URLSearchParams({ select: PRODUCT_FIELDS });
    if (trimmedQuery) {
      baseParams.set("q", trimmedQuery);
      return fetchPaginated("/products/search", baseParams, page, sort);
    }
    return fetchPaginated("/products", baseParams, page, sort);
  }

  const allMatches = trimmedQuery
    ? (
        await fetchJson<{ products: Product[] }>(
          `${BASE_URL}/products/search?q=${encodeURIComponent(trimmedQuery)}&limit=0&select=${PRODUCT_FIELDS}`
        )
      ).products.filter((product) => categories.includes(product.category))
    : (
        await Promise.all(
          categories.map((slug) =>
            fetchJson<{ products: Product[] }>(
              `${BASE_URL}/products/category/${encodeURIComponent(slug)}?limit=0&select=${PRODUCT_FIELDS}`
            )
          )
        )
      ).flatMap((response) => response.products);

  const merged = sortProducts(allMatches, sort);
  const result = paginate([], merged.length, page);
  return {
    ...result,
    products: merged.slice((result.page - 1) * PAGE_SIZE, result.page * PAGE_SIZE),
  };
}

export async function getProduct(id: string | number): Promise<ProductDetail> {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new Response("Product not found.", { status: 404 });
  }
  const response = await fetch(`${BASE_URL}/products/${numericId}`);
  if (response.status === 404) {
    throw new Response("Product not found.", { status: 404 });
  }
  if (!response.ok) {
    throw new Response("Could not load this product.", { status: 502 });
  }
  return response.json() as Promise<ProductDetail>;
}

/** Up to `limit` other products from the same category, for a "you might also like" section. */
export async function getRelatedProducts(
  category: string,
  excludeId: number,
  limit = 4
): Promise<Product[]> {
  const data = await fetchJson<{ products: Product[] }>(
    `${BASE_URL}/products/category/${encodeURIComponent(category)}?limit=${limit + 1}&select=${PRODUCT_FIELDS}`
  );
  return data.products.filter((product) => product.id !== excludeId).slice(0, limit);
}

export async function getCategories(): Promise<Category[]> {
  const categories = await fetchJson<Category[]>(`${BASE_URL}/products/categories`);
  return categories.map(({ slug, name }) => ({ slug, name }));
}
