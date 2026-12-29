import {
  CATEGORIES,
  CATEGORY_LABELS,
  TO_BE_CONFIRMED,
  resultSchema,
  type Category,
  type DomainInfo,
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
  flaggedReviewCount: number;
}

const NEGATION_IN_SOURCE_RE =
  /\b(do not|don't|dont|not allow|not include|not accept|not need|not want|not require|never|cannot|can't|exclude|excluding|without|skip|avoid|no online|no payment|no payments|no login|no account|no accounts|no blog|no app)\b/i;

const NEGATION_IN_CLAIM_RE =
  /\b(no|not|without|never|exclude|excluding|excluded|disable|disabled|don't|do not|cannot|can't|skip|omit|avoid|disallow|disallowed|none|off)\b/i;

interface OverReachRule {
  id: string;
  claimRe: RegExp;
  sourceEvidenceRe: RegExp;
  explanation: string;
}

const OVER_REACH_RULES: readonly OverReachRule[] = [
  {
    id: "payment",
    claimRe:
      /\b(online payment|online payments|payment gateway|stripe|paypal|razorpay|apple pay|card payment|card payments|upi)\b/i,
    sourceEvidenceRe:
      /\b(payment|payments|pay online|stripe|paypal|razorpay|apple pay|card|cards|upi|credit card|debit card|checkout|paid)\b/i,
    explanation:
      "Claim adds online payment requirements not stated in the client text.",
  },
  {
    id: "auth",
    claimRe:
      /\b(user accounts?|login system|authentication|oauth|sign[- ]?up|sign[- ]?in|role[- ]?based access|rbac)\b/i,
    sourceEvidenceRe:
      /\b(login|log in|account|accounts|auth|authentication|password|sign[- ]?in|sign[- ]?up|oauth|member|portal|roles?)\b/i,
    explanation:
      "Claim adds user accounts or authentication not stated in the client text.",
  },
  {
    id: "admin_cms",
    claimRe: /\b(admin panel|admin dashboard|cms|content management system)\b/i,
    sourceEvidenceRe:
      /\b(admin|cms|dashboard|manage content|self[- ]edit|backend)\b/i,
    explanation:
      "Claim adds an admin panel or CMS not stated in the client text.",
  },
  {
    id: "native_app",
    claimRe: /\b(native mobile app|ios app|android app|app store|play store)\b/i,
    sourceEvidenceRe:
      /\b(ios|android|app store|play store|native app|mobile app)\b/i,
    explanation:
      "Claim stretches a web/mobile-friendly request into a native mobile app.",
  },
  {
    id: "realtime",
    claimRe:
      /\b(real[- ]?time sync|live tracking|push notifications?|sms alerts?|automated emails?)\b/i,
    sourceEvidenceRe:
      /\b(real[- ]?time|live sync|live tracking|push notification|sms|text message|automated email|auto[- ]?reply)\b/i,
    explanation:
      "Claim adds real-time sync or automated notification features not stated in the client text.",
  },
  {
    id: "i18n",
    claimRe: /\b(multi[- ]?language|multilingual|i18n|translations?)\b/i,
    sourceEvidenceRe:
      /\b(language|languages|multilingual|multi[- ]?language|translate|translation|bilingual)\b/i,
    explanation:
      "Claim adds multi-language support not stated in the client text.",
  },
];

/**
 * Checks whether the client quote (or immediate preceding context) contains a
 * negation cue while the extracted claim drops that negation (meaning reversal).
 */
export function detectNegationReversal(
  sourceText: string,
  matchStart: number,
  matchEnd: number,
  claimText: string,
): boolean {
  const windowStart = Math.max(0, matchStart - 45);
  const windowEnd = Math.min(sourceText.length, matchEnd + 15);
  const localContext = sourceText.slice(windowStart, windowEnd);
  const exactQuote = sourceText.slice(matchStart, matchEnd);

  // Check exact quote first, or a short prefix ending right at the quote.
  const prefixContext = sourceText.slice(windowStart, matchStart);
  const quoteHasNegation = NEGATION_IN_SOURCE_RE.test(exactQuote);
  const prefixHasNegation =
    /\b(do not|don't|dont|not allow|not include|not accept|not need|not want|not require|never|cannot|can't|without|no|exclude|excluding|skip|avoid)\s+(?:\w+\s+){0,2}$/i.test(
      prefixContext,
    ) || NEGATION_IN_SOURCE_RE.test(localContext) && /\b(no|not|don't|do not|without|never)\b/i.test(prefixContext);

  if (!quoteHasNegation && !prefixHasNegation) {
    return false;
  }

  return !NEGATION_IN_CLAIM_RE.test(claimText);
}

/**
 * Checks whether an extracted claim stretches a modest request into a larger
 * technical commitment that lacks supporting evidence in the client text.
 */
export function detectOverReach(
  quoteText: string,
  sourceText: string,
  claimText: string,
): string | null {
  for (const rule of OVER_REACH_RULES) {
    if (
      rule.claimRe.test(claimText) &&
      !rule.sourceEvidenceRe.test(quoteText) &&
      !rule.sourceEvidenceRe.test(sourceText)
    ) {
      return rule.explanation;
    }
  }
  return null;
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

const UNCERTAIN_INDUSTRY_VALUES = new Set([
  "",
  "unknown",
  "none",
  "n/a",
  "na",
  "uncertain",
]);

/**
 * Normalizes AI-extracted domain info:
 * - Trims `industry` and maps empty, "unknown", "none", "n/a", or "uncertain"
 *   to `"Uncertain"` with `uncertain: true`.
 * - Whenever a clear industry value is returned, sets `uncertain: false`.
 */
export function normalizeDomain(domain: DomainInfo): DomainInfo {
  const trimmedIndustry = domain.industry.trim();
  const isUncertain = UNCERTAIN_INDUSTRY_VALUES.has(
    trimmedIndustry.toLowerCase(),
  );
  const trimmedProjectType = domain.projectType.trim();

  return {
    ...domain,
    industry: isUncertain ? "Uncertain" : trimmedIndustry,
    projectType: trimmedProjectType || "General web project",
    packId: domain.packId ?? null,
    uncertain: isUncertain ? true : false,
  };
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
  let flaggedReviewCount = 0;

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
      const claimText = `${rawItem.label} ${rawItem.value}`;

      if (detectNegationReversal(sourceText, range.start, range.end, claimText)) {
        downgradedCount += 1;
        flaggedReviewCount += 1;
        warnings.push(
          `Possible negation reversal on "${rawItem.label}" (quote context says not/no/without). Downgraded to Unclear for human review.`,
        );
        return {
          ...rawItem,
          id,
          status: "unclear",
          quote: exactQuote,
          value: TO_BE_CONFIRMED,
          question:
            rawItem.question?.trim() ||
            `The message appears to exclude or restrict "${rawItem.label}". Should this be excluded from scope?`,
          reviewFlags: Array.from(
            new Set([...(rawItem.reviewFlags ?? []), "negation_reversal"]),
          ),
        };
      }

      const overReachReason = detectOverReach(exactQuote, sourceText, claimText);
      if (overReachReason) {
        downgradedCount += 1;
        flaggedReviewCount += 1;
        warnings.push(
          `Possible over-reach on "${rawItem.label}": ${overReachReason} Downgraded to Unclear for human review.`,
        );
        return {
          ...rawItem,
          id,
          status: "unclear",
          quote: exactQuote,
          value: TO_BE_CONFIRMED,
          question:
            rawItem.question?.trim() ||
            `You mentioned "${exactQuote}". Do you specifically require "${rawItem.label}", or something simpler?`,
          reviewFlags: Array.from(
            new Set([...(rawItem.reviewFlags ?? []), "over_reach"]),
          ),
        };
      }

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

  const normalizedDomain = parsed.domain
    ? normalizeDomain(parsed.domain)
    : undefined;

  return {
    result: {
      summary,
      ...(normalizedDomain ? { domain: normalizedDomain } : {}),
      items: verifiedItems,
    },
    warnings,
    downgradedCount,
    addedCategories,
    flaggedReviewCount,
  };
}
