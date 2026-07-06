# The Online Store

A simple e-commerce application built with [Remix](https://remix.run) for the LTP Labs frontend challenge. Users can browse a product catalogue, view product details, and manage a shopping cart.

## Getting started

Requires Node.js 20+.

```sh
npm install
cp .env.example .env   # set a SESSION_SECRET
npm run dev
```

The app runs at `http://localhost:5173`. For a production build:

```sh
npm run build
npm start
```

## Development

```sh
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run test       # Vitest, unit tests for the server/lib logic
npm run test:e2e   # Playwright, browser tests for the homepage/product/cart flows
```

The E2E suite starts its own dev server automatically and runs against the real DummyJSON API (no mocking), so it needs network access.

## Features

**Homepage** — product grid backed by the [DummyJSON API](https://dummyjson.com), with search, sorting (name, price, rating), multi-category filtering, pagination, discount badges, rating stars, and a "Showing X–Y of Z" counter. All list state (search, sort, filters, page) lives in the URL, so results are shareable, bookmarkable, and survive refreshes. A single "Clear all filters" control resets search, sort and category together, and a skeleton grid replaces the product list while a new page is loading.

**Product detail** — image gallery with thumbnails, discounted price, rating stars, stock, description, shipping/warranty/return info, customer reviews, and related products from the same category. A quantity picker (capped at the available stock) sits above "Add to Cart"; adding an item shows an inline confirmation plus a temporary toast, and a fixed bottom bar keeps "Add to Cart" reachable while scrolling on mobile. The breadcrumb links back to the product's category.

**Shopping cart** — quantity steppers (capped at each item's stock, with optimistic UI), item removal, order summary (subtotal, flat shipping, total), and a promo code field (`LTP10` gives 10% off). The cart is reachable from the header icon, which shows a live item count.

## Technical decisions

- **Loaders and actions.** All data fetching happens in Remix `loader`s (server-side); every mutation (add to cart, change quantity, remove, apply promo) is a Remix `action` submitted through `<Form>`/`useFetcher`. The core flows work without client-side JavaScript.
- **Cart in a session cookie.** There is no database in scope, so the cart is stored in a signed, `httpOnly` session cookie (`createCookieSessionStorage`). The add-to-cart action re-fetches the product on the server so the cart only ever stores trusted prices.
- **URL as state.** Sorting, category filters, and pagination are plain GET form submissions over search params — the Remix-idiomatic approach, and free progressive enhancement.
- **Search and category filtering strategy.** DummyJSON can search, sort and paginate on its own, but not two of those at once: it can't combine a text search with a category filter, or combine multiple categories in one request. With no category filter, the listing/search endpoint does all the work; with categories selected, the loader fetches the full matching set (every selected category, or every search match) in parallel, then merges, sorts, and paginates on the server.
- **Tailwind CSS** with a small design-token layer (ink/surface/line colours, display and body typefaces) mirroring the Figma file.
- **Responsive.** The grid drops from 3 columns to 2 on small screens, the category filter collapses into a disclosure on mobile, the nav moves behind a hamburger menu, and the cart stacks vertically.
- **Error handling.** API failures and unknown products throw `Response`s rendered by a root `ErrorBoundary` (404 vs. generic error states).

## What I would do with more time

- Persist carts server-side (the cookie has a ~4 KB ceiling) behind the same `cart.server.ts` interface.
- Route-level `prefetch` tuning.
