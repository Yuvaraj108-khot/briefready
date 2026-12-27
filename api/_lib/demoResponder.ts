import {
  DEFAULT_SAMPLE,
  DEMO_BAKERY_FOLLOWUP_RESULT,
  DEMO_BAKERY_REPLY,
  SAMPLE_REQUESTS,
} from "../../shared/samples.ts";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  TO_BE_CONFIRMED,
  type Item,
  type Result,
} from "../../shared/schema.ts";

function normalizeWhitespace(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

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
 * Simple conservative check for clearly non-project text so we can warn
 * users when pasted text looks unrelated to a project brief.
 */
export function looksNonProject(text: string): boolean {
  const lower = text.toLowerCase();
  const hasKeyword = PROJECT_KEYWORDS.some((word) => lower.includes(word));
  if (hasKeyword) return false;
  return lower.length >= 20;
}

export function buildDemoResult(
  text: string,
  replyText?: string,
): { result: Result; warnings: string[]; nonProject: boolean } {
  const normalizedText = normalizeWhitespace(text);
  const normalizedReply = replyText ? normalizeWhitespace(replyText) : "";

  if (
    normalizedReply &&
    normalizedText === normalizeWhitespace(DEFAULT_SAMPLE.text) &&
    normalizedReply === normalizeWhitespace(DEMO_BAKERY_REPLY)
  ) {
    return {
      result: structuredClone(DEMO_BAKERY_FOLLOWUP_RESULT),
      warnings: [],
      nonProject: false,
    };
  }

  const matched = SAMPLE_REQUESTS.find(
    (sample) => normalizeWhitespace(sample.text) === normalizedText,
  );

  if (matched) {
    const warnings = normalizedReply
      ? [
          "Demo mode only pre-checks the built-in bakery reply. Configure LLM_API_KEY for live reply re-analysis.",
        ]
      : [];
    return {
      result: structuredClone(matched.expected),
      warnings,
      nonProject: false,
    };
  }

  const nonProject = looksNonProject(text);
  const items: Item[] = CATEGORIES.map((category) => ({
    id: `demo-missing-${category}`,
    category,
    label: CATEGORY_LABELS[category],
    status: "missing",
    quote: null,
    value: TO_BE_CONFIRMED,
    question: `What are your exact requirements for ${CATEGORY_LABELS[category].toLowerCase()}?`,
  }));

  return {
    result: {
      summary: nonProject
        ? "This message does not look like a project request yet. Nothing has been marked confirmed."
        : "Demo mode only has pre-checked results for the 10 built-in sample messages. No live AI call was made, so nothing from custom text has been marked confirmed.",
      items,
    },
    warnings: nonProject
      ? ["This text does not appear to describe a project request."]
      : [
          "Demo mode matched no built-in sample; set LLM_API_KEY and MOCK=false for live AI analysis.",
        ],
    nonProject,
  };
}
