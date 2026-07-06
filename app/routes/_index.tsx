import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, Link, useLoaderData, useNavigation, useSubmit } from "@remix-run/react";
import { ChevronDownIcon, SearchIcon } from "~/components/Icons";
import { Pagination } from "~/components/Pagination";
import { ProductCard } from "~/components/ProductCard";
import { ProductCardSkeleton } from "~/components/ProductCardSkeleton";
import { getCategories, getProducts, parseSort } from "~/lib/api.server";
import { PAGE_SIZE } from "~/lib/constants";
import { SORT_OPTIONS } from "~/lib/sort-options";
import { FOCUS_RING } from "~/lib/styles";

export const meta: MetaFunction = () => [
  { title: "The Online Store" },
  { name: "description", content: "Browse our catalogue of products." },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const sort = parseSort(url.searchParams.get("sort"));
  const page = Number(url.searchParams.get("page")) || 1;
  const selectedCategories = url.searchParams.getAll("category").filter(Boolean);
  const query = url.searchParams.get("q")?.trim() || undefined;

  const [categories, list] = await Promise.all([
    getCategories(),
    getProducts({ page, sort, categories: selectedCategories, query }),
  ]);

  return json({ categories, list, sort, selectedCategories, query });
}

export default function Homepage() {
  const { categories, list, sort, selectedCategories, query } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isLoading = navigation.state === "loading";
  const hasActiveFilters = Boolean(query) || sort !== "default" || selectedCategories.length > 0;

  // Changing sort or filters resets pagination, so `page` is deliberately
  // left out of the form; everything else lives in the URL.
  const handleChange = (event: React.ChangeEvent<HTMLFormElement>) => {
    submit(event.currentTarget, { replace: true });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Form method="get" onChange={handleChange}>
        {/* Sort/category submissions don't carry `q` themselves, so keep the active search alive across them. */}
        {query && <input type="hidden" name="q" value={query} />}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_200px]">
          <section aria-label="Products" aria-busy={isLoading}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="relative inline-flex cursor-pointer items-center rounded border border-line text-sm text-ink transition-colors hover:border-ink-muted focus-within:border-ink">
                <span className="sr-only">Sort products</span>
                <select
                  name="sort"
                  defaultValue={sort}
                  key={sort}
                  className="cursor-pointer appearance-none bg-transparent py-1.5 pl-3 pr-8 text-sm focus:outline-none"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-2 h-4 w-4 text-ink-muted" />
              </label>
              <p className="text-sm text-ink-muted">
                {list.total === 0
                  ? query
                    ? `No results for "${query}"`
                    : "No products found"
                  : query
                    ? `Showing ${list.showingFrom}–${list.showingTo} of ${list.total} results for "${query}"`
                    : `Showing ${list.showingFrom}–${list.showingTo} of ${list.total}`}
              </p>
            </div>

            {hasActiveFilters && (
              <div className="mt-2 flex items-center gap-2 text-sm text-ink-muted">
                {query && <span>Searching for “{query}”</span>}
                <Link to="/" className={`rounded-sm underline hover:text-ink ${FOCUS_RING}`}>
                  Clear all filters
                </Link>
              </div>
            )}

            <div className="mt-6">
              {isLoading ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6">
                  {Array.from({ length: PAGE_SIZE }).map((_, index) => (
                    <ProductCardSkeleton key={index} />
                  ))}
                </div>
              ) : list.products.length === 0 ? (
                <div className="flex flex-col items-start gap-3 py-16">
                  <SearchIcon className="h-8 w-8 text-ink-muted" />
                  <h2 className="font-display text-lg font-semibold">
                    {query ? `No products match "${query}"` : "No products match these filters"}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {query
                      ? "Try a different search term, or clear the category filters."
                      : "Try removing a category filter to see more results."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6">
                  {list.products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
              <div className="mt-10">
                <Pagination page={list.page} totalPages={list.totalPages} />
              </div>
            </div>
          </section>

          <aside className="order-first lg:order-none">
            <details className="group" open>
              <summary
                className={`flex cursor-pointer list-none items-center justify-between rounded-sm text-sm font-medium text-ink transition-transform active:scale-[0.98] lg:cursor-default lg:active:scale-100 [&::-webkit-details-marker]:hidden ${FOCUS_RING}`}
              >
                Categories
                <ChevronDownIcon className="h-4 w-4 transition-transform group-open:rotate-180 lg:hidden" />
              </summary>
              <div
                key={selectedCategories.join(",")}
                className="mt-3 max-h-72 space-y-2 overflow-y-auto border-t border-line pt-3 lg:max-h-none"
              >
                {categories.map((category) => (
                  <label
                    key={category.slug}
                    className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft hover:text-ink"
                  >
                    <input
                      type="checkbox"
                      name="category"
                      value={category.slug}
                      defaultChecked={selectedCategories.includes(category.slug)}
                      className={`h-4 w-4 rounded border-line accent-ink ${FOCUS_RING}`}
                    />
                    {category.name}
                  </label>
                ))}
              </div>
            </details>
          </aside>
        </div>
      </Form>
    </main>
  );
}
