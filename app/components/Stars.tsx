import { StarIcon } from "./Icons";

const STAR_INDEXES = [0, 1, 2, 3, 4];

export function Stars({ rating, className = "h-3.5 w-3.5" }: { rating: number; className?: string }) {
  const percent = Math.max(0, Math.min(1, rating / 5)) * 100;

  return (
    <span
      className="relative inline-flex shrink-0"
      role="img"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      <span className="flex gap-0.5 text-line" aria-hidden="true">
        {STAR_INDEXES.map((i) => (
          <StarIcon key={i} className={className} />
        ))}
      </span>
      <span
        className="absolute inset-0 flex gap-0.5 overflow-hidden text-ink"
        style={{ width: `${percent}%` }}
        aria-hidden="true"
      >
        {STAR_INDEXES.map((i) => (
          <StarIcon key={i} className={`${className} shrink-0`} />
        ))}
      </span>
    </span>
  );
}
