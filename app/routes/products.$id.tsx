import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Link, useFetcher, useLoaderData } from "@remix-run/react";
import { useEffect, useState } from "react";
import { ProductCard } from "~/components/ProductCard";
import { Stars } from "~/components/Stars";
import { getProduct, getRelatedProducts } from "~/lib/api.server";
import { addToCart } from "~/lib/cart.server";
import { applyDiscount, formatCategoryName, formatPrice, getDiscountedPrice } from "~/lib/format";
import { FOCUS_RING } from "~/lib/styles";

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data ? `${data.product.title} — The Online Store` : "The Online Store" },
  { name: "description", content: data?.product.description ?? "" },
];

export async function loader({ params }: LoaderFunctionArgs) {
  const product = await getProduct(params.id ?? "");
  const related = await getRelatedProducts(product.category, product.id);
  return json({ product, related });
}

export async function action({ params, request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const requestedQuantity = Number(formData.get("quantity"));

  // The product is re-fetched on the server so the cart always stores
  // trusted data (price, title, stock) rather than whatever the client submits.
  const product = await getProduct(params.id ?? "");
  const quantity =
    Number.isInteger(requestedQuantity) && requestedQuantity > 0
      ? Math.min(requestedQuantity, product.stock)
      : 1;

  const cookie = await addToCart(
    request,
    {
      id: product.id,
      title: product.title,
      price: applyDiscount(product.price, product.discountPercentage),
      thumbnail: product.thumbnail,
      stock: product.stock,
    },
    quantity
  );
  return json({ added: true }, { headers: { "Set-Cookie": cookie } });
}

export default function ProductDetail() {
  const { product, related } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showToast, setShowToast] = useState(false);
  // Tracks which fetcher response we've already reacted to, so the picker
  // resets to 1 exactly once per successful add rather than on every render.
  const [handledData, setHandledData] = useState(fetcher.data);

  const isAdding = fetcher.state !== "idle";
  const justAdded = fetcher.state === "idle" && fetcher.data?.added;
  const images = product.images.length > 0 ? product.images : [product.thumbnail];
  const { hasDiscount, finalPrice } = getDiscountedPrice(product);

  if (justAdded && fetcher.data !== handledData) {
    setHandledData(fetcher.data);
    setQuantity(1);
    setShowToast(true);
  }

  // Auto-dismiss the toast a few seconds after it appears.
  useEffect(() => {
    if (!showToast) return;
    const timeout = setTimeout(() => setShowToast(false), 3000);
    return () => clearTimeout(timeout);
  }, [showToast]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 md:pb-8">
      <nav className="mb-6 text-sm text-ink-muted" aria-label="Breadcrumb">
        <Link to="/" className={`rounded-sm hover:text-ink hover:underline ${FOCUS_RING}`}>
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link
          to={`/?category=${product.category}`}
          className={`rounded-sm hover:text-ink hover:underline ${FOCUS_RING}`}
        >
          {formatCategoryName(product.category)}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-[3fr_2fr]">
        <div>
          <div className="aspect-[4/3] overflow-hidden bg-surface-placeholder">
            <img
              src={images[activeImage]}
              alt={product.title}
              className="h-full w-full object-contain"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1} of ${product.title}`}
                  className={`h-16 w-16 shrink-0 overflow-hidden border bg-surface-placeholder transition-colors transition-transform active:scale-95 ${FOCUS_RING} ${
                    index === activeImage ? "border-ink" : "border-line hover:border-ink-muted"
                  }`}
                >
                  <img src={image} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">{product.title}</h1>
          {hasDiscount ? (
            <div className="mt-1 flex items-center gap-2">
              <p className="text-2xl font-bold text-ink">{formatPrice(finalPrice)}</p>
              <p className="text-sm text-ink-muted line-through">{formatPrice(product.price)}</p>
              <span className="rounded bg-ink px-1.5 py-0.5 text-xs font-semibold text-white">
                -{Math.round(product.discountPercentage)}%
              </span>
            </div>
          ) : (
            <p className="mt-1 text-2xl font-bold text-ink">{formatPrice(product.price)}</p>
          )}

          <div className="mt-2 flex items-center gap-2 text-sm text-ink-muted">
            {product.brand && <span>{product.brand}</span>}
            <Stars rating={product.rating} />
            <span>{product.rating.toFixed(1)} / 5</span>
            <span>·</span>
            <span>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span>
          </div>

          <fetcher.Form method="post" id="add-to-cart-form" className="mt-6">
            <input type="hidden" name="quantity" value={quantity} />
            {product.stock > 0 && (
              <div className="mb-3 inline-flex items-center rounded-full border border-line">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className={`rounded-full px-3 py-1.5 text-sm text-ink transition-colors transition-transform hover:text-ink-muted active:scale-90 disabled:opacity-40 ${FOCUS_RING}`}
                >
                  −
                </button>
                <span className="min-w-8 text-center text-sm" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  aria-label="Increase quantity"
                  className={`rounded-full px-3 py-1.5 text-sm text-ink transition-colors transition-transform hover:text-ink-muted active:scale-90 disabled:opacity-40 ${FOCUS_RING}`}
                >
                  +
                </button>
              </div>
            )}
            <button
              type="submit"
              disabled={isAdding || product.stock === 0}
              className={`w-full bg-ink px-6 py-3 text-xs font-medium uppercase tracking-button text-white transition-opacity transition-transform hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
            >
              {isAdding ? "Adding…" : "Add to Cart"}
            </button>
          </fetcher.Form>

          <div aria-live="polite" className="mt-3 min-h-5 text-sm">
            {justAdded && (
              <p className="text-ink">
                Added to cart.{" "}
                <Link to="/cart" className={`rounded-sm font-medium underline ${FOCUS_RING}`}>
                  View cart
                </Link>
              </p>
            )}
          </div>

          <div className="mt-6 border-t border-line pt-4">
            <h2 className="text-sm font-medium text-ink">Product Details</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{product.description}</p>
          </div>

          <dl className="mt-6 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Shipping</dt>
              <dd className="text-right text-ink">{product.shippingInformation}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Warranty</dt>
              <dd className="text-right text-ink">{product.warrantyInformation}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Returns</dt>
              <dd className="text-right text-ink">{product.returnPolicy}</dd>
            </div>
          </dl>
        </div>
      </div>

      {product.reviews.length > 0 && (
        <section className="mt-12 border-t border-line pt-8" aria-label="Customer reviews">
          <h2 className="font-display text-lg font-semibold text-ink">
            Customer Reviews ({product.reviews.length})
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {product.reviews.map((review, index) => (
              <li key={index} className="border-b border-line pb-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-ink">{review.reviewerName}</p>
                  <Stars rating={review.rating} />
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  {new Date(review.date).toLocaleDateString()}
                </p>
                <p className="mt-2 text-sm text-ink-soft">{review.comment}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-12 border-t border-line pt-8" aria-label="Related products">
          <h2 className="font-display text-lg font-semibold text-ink">You might also like</h2>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-6">
            {related.map((relatedProduct) => (
              <ProductCard key={relatedProduct.id} product={relatedProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Keeps "Add to Cart" reachable on mobile without scrolling back up; submits the same form above. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-line bg-surface px-4 py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.08)] md:hidden">
        {hasDiscount ? (
          <div className="flex items-center gap-2">
            <p className="text-base font-bold text-ink">{formatPrice(finalPrice)}</p>
            <p className="text-xs text-ink-muted line-through">{formatPrice(product.price)}</p>
          </div>
        ) : (
          <p className="text-base font-bold text-ink">{formatPrice(product.price)}</p>
        )}
        <button
          type="submit"
          form="add-to-cart-form"
          disabled={isAdding || product.stock === 0}
          className={`bg-ink px-6 py-2.5 text-xs font-medium uppercase tracking-button text-white transition-opacity transition-transform hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
        >
          {isAdding ? "Adding…" : "Add to Cart"}
        </button>
      </div>

      {/* Visual reinforcement only; the inline aria-live message above already announces this to assistive tech, so this link is excluded from tab order. */}
      {showToast && (
        <div
          aria-hidden="true"
          className="fixed inset-x-4 bottom-20 z-40 flex items-center justify-between gap-3 rounded bg-ink px-4 py-3 text-sm text-white shadow-lg md:inset-x-auto md:bottom-6 md:right-6 md:w-80"
        >
          <span>Added to cart.</span>
          <Link to="/cart" tabIndex={-1} className="font-medium underline">
            View cart
          </Link>
        </div>
      )}
    </main>
  );
}
