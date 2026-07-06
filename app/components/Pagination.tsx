import { Link, useSearchParams } from "@remix-run/react";
import { FOCUS_RING } from "~/lib/styles";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

/** Windowed list of page numbers, e.g. [1, "…", 4, 5, 6, "…", 12]. */
function pageWindow(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const page of sorted) {
    if (page - previous > 1) result.push("ellipsis");
    result.push(page);
    previous = page;
  }
  return result;
}

export function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  const [searchParams] = useSearchParams();
  if (totalPages <= 1) return null;

  const linkTo = (target: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(target));
    return `?${params}`;
  };

  return (
    <nav className="flex items-center justify-center gap-1 sm:justify-end" aria-label="Pagination">
      {page > 1 && (
        <Link
          to={linkTo(page - 1)}
          aria-label="Previous page"
          className={`flex h-8 w-8 items-center justify-center rounded text-ink transition-colors hover:bg-surface-subtle ${FOCUS_RING}`}
        >
          <ChevronLeftIcon />
        </Link>
      )}
      {pageWindow(page, totalPages).map((item, index) =>
        item === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="px-1 text-sm text-ink-muted">
            …
          </span>
        ) : (
          <Link
            key={item}
            to={linkTo(item)}
            aria-current={item === page ? "page" : undefined}
            className={
              item === page
                ? `flex h-8 w-8 items-center justify-center rounded bg-ink text-sm font-medium text-white ${FOCUS_RING}`
                : `flex h-8 w-8 items-center justify-center rounded text-sm text-ink transition-colors hover:bg-surface-subtle ${FOCUS_RING}`
            }
          >
            {item}
          </Link>
        )
      )}
      {page < totalPages && (
        <Link
          to={linkTo(page + 1)}
          aria-label="Next page"
          className={`flex h-8 w-8 items-center justify-center rounded text-ink transition-colors hover:bg-surface-subtle ${FOCUS_RING}`}
        >
          <ChevronRightIcon />
        </Link>
      )}
    </nav>
  );
}
