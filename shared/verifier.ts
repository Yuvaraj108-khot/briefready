import {
  CATEGORIES,
  CATEGORY_LABELS,
  TO_BE_CONFIRMED,
  resultSchema,
  type Category,
  type Item,
  type Result,
} from "./schema.ts";

export interface MatchRange {
  start: number;
  end: number;
}

export interface VerifyOutput {
  result: Result;
  warnings: string[];
  downgradedCount: number;
  addedCategories: Category[];
}

function normalizeChar(char: string): string {
  switch (char) {
    case "\u2018":
    case "\u2019":
    case "\u201A":
    case "\u201B":
    case "\u2032":
      return "'";
    case "\u201C":
    case "\u201D":
    case "\u201E":
    case "\u201F":
    case "\u2033":
      return '"';
    case "\u00A0":
      return " ";
    default:
      return char.toLowerCase();
  }
}

/**
 * Normalizes text for quote matching (ignores case, extra spaces, and curly quotes)
 * while keeping a map back to original character indices so UI highlights remain exact.
 */
function buildNormalizedIndex(input: string): {
  text: string;
  startMap: number[];
  endMap: number[];
} {
  let text = "";
  const startMap: number[] = [];
  const endMap: number[] = [];
  let pendingSpaceStart: number | null = null;
  let pendingSpaceEnd = 0;

  for (let i = 0; i < input.length; i += 1) {
    const normalized = normalizeChar(input[i]);

    if (/\s/.test(normalized)) {
      if (text.length > 0) {
        if (pendingSpaceStart === null) {
          pendingSpaceStart = i;
        }
        pendingSpaceEnd = i + 1;
      }
      continue;
    }

    if (pendingSpaceStart !== null) {
      text += " ";
      startMap.push(pendingSpaceStart);
      endMap.push(pendingSpaceEnd);
      pendingSpaceStart = null;
    }

    for (let j = 0; j < normalized.length; j += 1) {
      text += normalized[j];
      startMap.push(i);
      endMap.push(i + 1);
    }
  }

  return { text, startMap, endMap };
}

/**
 * Normalizes a string for quote comparison (case-insensitive, collapsed spaces,
 * straight quotes).
 */
export function normalizeForQuoteMatch(input: string): string {
  return buildNormalizedIndex(input).text;
}

/**
 * Locates a quote inside `sourceText` ignoring case, extra spaces, and curly quotes.
 * Returns exact `[start, end]` indices in the original `sourceText`, or `null` if absent.
 */
export function findQuoteRange(
  sourceText: string,
  quote: string,
): MatchRange | null {
  const normalizedQuote = normalizeForQuoteMatch(quote);
  if (!normalizedQuote) return null;

  const normalizedSource = buildNormalizedIndex(sourceText);
  const matchIndex = normalizedSource.text.indexOf(normalizedQuote);
  if (matchIndex === -1) return null;

  const matchEndIndex = matchIndex + normalizedQuote.length - 1;
  const start = normalizedSource.startMap[matchIndex];
  const end = normalizedSource.endMap[matchEndIndex];

  if (start === undefined || end === undefined || end <= start) {
    return null;
  }

  return { start, end };
}

export function defaultQuestionForCategory(category: Category): string {
  switch (category) {
    case "pages":
      return "Which exact pages or sections should be included in this project?";
    case "features":
      return "Which specific features or integrations do you need for launch?";
    case "content":
      return "Will you provide the text, images, and logo, and when will they be ready?";
    case "style":
      return "What visual style, colours, or 2–3 reference sites match what you have in mind?";
    case "deadline":
      return "What specific launch date or deadline are you aiming for?";
    case "done_criteria":
      return "What needs to be working and signed off for you to consider this project complete?";
  }
}

function defaultQuestionForLabel(item: Item): string {
  const lowerLabel = item.label.trim().toLowerCase();
  if (!lowerLabel) return defaultQuestionForCategory(item.category);
  return `Can you clarify your exact requirement for "${item.label}"?`;
}

function ensureUniqueId(baseId: string, usedIds: Set<string>): string {
  const cleaned = baseId.trim() || "item";
  if (!usedIds.has(cleaned)) {
    usedIds.add(cleaned);
    return cleaned;
  }

  let suffix = 2;
  while (usedIds.has(`${cleaned}-${suffix}`)) {
    suffix += 1;
  }
  const unique = `${cleaned}-${suffix}`;
  usedIds.add(unique);
  return unique;
}

/**
 * Pure deterministic verifier that enforces BriefReady's honesty rule after AI extraction.
 * - Validates structure with Zod.
 * - Rejects invented quotes and downgrades Confirmed-without-quote to Unclear.
 * - Forces Missing items to have no quote and value "To be confirmed".
 * - Snaps matched quotes to the exact original substring from `sourceText`.
 * - Adds any absent category as Missing.
 */
export function verifyResult(
  rawInput: unknown,
  sourceText: string,
): VerifyOutput {
  const parsed = resultSchema.parse(rawInput);
  const warnings: string[] = [];
  const usedIds = new Set<string>();
  const presentCategories = new Set<Category>();
  let downgradedCount = 0;

  const verifiedItems: Item[] = parsed.items.map((rawItem) => {
    const id = ensureUniqueId(rawItem.id, usedIds);
    presentCategories.add(rawItem.category);

    const rawQuote = rawItem.quote?.trim() || null;

    if (rawItem.status === "missing") {
      if (rawQuote) {
        warnings.push(
          `Removed an unexpected quote from missing item "${rawItem.label}".`,
        );
      }
      return {
        ...rawItem,
        id,
        status: "missing",
        quote: null,
        value: TO_BE_CONFIRMED,
        question: rawItem.question?.trim() || defaultQuestionForCategory(rawItem.category),
      };
    }

    if (rawItem.status === "confirmed") {
      if (!rawQuote) {
        downgradedCount += 1;
        warnings.push(
          `"${rawItem.label}" was marked Confirmed without a quote and downgraded to Unclear.`,
        );
        return {
          ...rawItem,
          id,
          status: "unclear",
          quote: null,
          value: TO_BE_CONFIRMED,
          question: rawItem.question?.trim() || defaultQuestionForLabel(rawItem),
        };
      }

      const range = findQuoteRange(sourceText, rawQuote);
      if (!range) {
        downgradedCount += 1;
        warnings.push(
          `Quote for "${rawItem.label}" was not found in the message; downgraded to Unclear.`,
        );
        return {
          ...rawItem,
          id,
          status: "unclear",
          quote: null,
          value: TO_BE_CONFIRMED,
          question: rawItem.question?.trim() || defaultQuestionForLabel(rawItem),
        };
      }

      const exactQuote = sourceText.slice(range.start, range.end);
      return {
        ...rawItem,
        id,
        status: "confirmed",
        quote: exactQuote,
        value:
          rawItem.value.trim() && rawItem.value.trim() !== TO_BE_CONFIRMED
            ? rawItem.value.trim()
            : exactQuote,
        question: null,
      };
    }

    // status === "unclear"
    let matchedQuote: string | null = null;
    if (rawQuote) {
      const range = findQuoteRange(sourceText, rawQuote);
      if (range) {
        matchedQuote = sourceText.slice(range.start, range.end);
      } else {
        warnings.push(
          `Quote for unclear item "${rawItem.label}" was not found in the message and was removed.`,
        );
      }
    }

    return {
      ...rawItem,
      id,
      status: "unclear",
      quote: matchedQuote,
      value: TO_BE_CONFIRMED,
      question: rawItem.question?.trim() || defaultQuestionForLabel(rawItem),
    };
  });

  const addedCategories: Category[] = [];
  for (const category of CATEGORIES) {
    if (!presentCategories.has(category)) {
      addedCategories.push(category);
      verifiedItems.push({
        id: ensureUniqueId(`missing-${category}`, usedIds),
        category,
        label: CATEGORY_LABELS[category],
        status: "missing",
        quote: null,
        value: TO_BE_CONFIRMED,
        question: defaultQuestionForCategory(category),
      });
    }
  }

  if (addedCategories.length > 0) {
    warnings.push(
      `Added missing ${addedCategories.length === 1 ? "category" : "categories"}: ${addedCategories
        .map((c) => CATEGORY_LABELS[c])
        .join(", ")}.`,
    );
  }

  const confirmedCount = verifiedItems.filter(
    (item) => item.status === "confirmed",
  ).length;

  const summary =
    confirmedCount === 0
      ? "No requirements could be confirmed with exact quotes from this message."
      : parsed.summary.trim();

  return {
    result: {
      summary,
      items: verifiedItems,
    },
    warnings,
    downgradedCount,
    addedCategories,
  };
}
