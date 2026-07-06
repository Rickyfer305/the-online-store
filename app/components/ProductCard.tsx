import { Link } from "@remix-run/react";
import type { Product } from "~/lib/api.server";
import { formatPrice, getDiscountedPrice } from "~/lib/format";
import { FOCUS_RING } from "~/lib/styles";
import { Stars } from "./Stars";

export function ProductCard({
  product,
}: {
  product: Pick<Product, "id" | "title" | "price" | "thumbnail" | "discountPercentage" | "rating">;
}) {
  const { hasDiscount, finalPrice } = getDiscountedPrice(product);

  return (
    <Link to={`/products/${product.id}`} className={`group block ${FOCUS_RING}`} prefetch="intent">
      <div className="relative aspect-square overflow-hidden bg-surface-placeholder">
        <img
          src={product.thumbnail}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
        />
        {hasDiscount && (
          <span className="absolute left-2 top-2 rounded bg-ink px-1.5 py-0.5 text-xs font-semibold text-white">
            -{Math.round(product.discountPercentage)}%
          </span>
        )}
      </div>
      <div className="mt-2">
        <h3 className="text-sm text-ink group-hover:underline">{product.title}</h3>
        <Stars rating={product.rating} className="mt-1 h-3 w-3" />
        {hasDiscount ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-medium text-ink">{formatPrice(finalPrice)}</p>
            <p className="text-xs text-ink-muted line-through">{formatPrice(product.price)}</p>
          </div>
        ) : (
          <p className="text-sm font-medium text-ink">{formatPrice(product.price)}</p>
        )}
      </div>
    </Link>
  );
}
