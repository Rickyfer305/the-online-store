export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="aspect-square bg-surface-placeholder" />
      <div className="mt-2 space-y-2">
        <div className="h-4 w-3/4 rounded bg-surface-placeholder" />
        <div className="h-3 w-1/3 rounded bg-surface-placeholder" />
        <div className="h-4 w-1/4 rounded bg-surface-placeholder" />
      </div>
    </div>
  );
}
