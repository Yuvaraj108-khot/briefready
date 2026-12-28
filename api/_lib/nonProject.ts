const PROJECT_KEYWORDS = [
  "website",
  "site",
  "page",
  "app",
  "store",
  "shop",
  "shopify",
  "redesign",
  "landing",
  "portfolio",
  "menu",
  "form",
  "booking",
  "design",
  "build",
  "launch",
  "project",
  "logo",
  "brand",
  "podcast",
  "careers",
  "blog",
  "header",
  "product",
  "clinic",
  "tutor",
  "cafe",
  "bakery",
  "event",
];

/**
 * Conservative check for clearly non-project text so we can warn users
 * when pasted text looks unrelated to a project brief.
 */
export function looksNonProject(text: string): boolean {
  const lower = text.toLowerCase();
  const hasKeyword = PROJECT_KEYWORDS.some((word) => lower.includes(word));
  if (hasKeyword) return false;
  return lower.length >= 20;
}
