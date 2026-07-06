export type SortOption =
  | "default"
  | "title-asc"
  | "price-asc"
  | "price-desc"
  | "rating-desc";

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "default", label: "Sort by" },
  { value: "title-asc", label: "Name (A–Z)" },
  { value: "price-asc", label: "Price (low to high)" },
  { value: "price-desc", label: "Price (high to low)" },
  { value: "rating-desc", label: "Rating" },
];
