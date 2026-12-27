import { findQuoteRange } from "../../shared/verifier";
import type { Item } from "../../shared/schema";

export interface TextSegment {
  text: string;
  itemId: string | null;
}

/**
 * Splits the original message into plain text and quoted segments.
 * Uses `findQuoteRange` so quotes still highlight accurately despite
 * differences in casing, extra whitespace, or curly quotes.
 * If an item is currently selected, its quote takes priority on overlaps.
 */
export function buildHighlightedSegments(
  sourceText: string,
  items: readonly Item[],
  activeItemId: string | null,
): TextSegment[] {
  interface Range {
    start: number;
    end: number;
    itemId: string;
    priority: number;
  }

  const candidates: Range[] = [];

  for (const item of items) {
    if (!item.quote) continue;
    const range = findQuoteRange(sourceText, item.quote);
    if (!range) continue;

    candidates.push({
      start: range.start,
      end: range.end,
      itemId: item.id,
      priority: item.id === activeItemId ? 2 : 1,
    });
  }

  // Active item first, then earlier start, then longer match.
  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.start !== b.start) return a.start - b.start;
    return b.end - b.start - (a.end - a.start);
  });

  const accepted: Range[] = [];
  for (const candidate of candidates) {
    const overlaps = accepted.some(
      (existing) =>
        candidate.start < existing.end && candidate.end > existing.start,
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  accepted.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const range of accepted) {
    if (range.start > cursor) {
      segments.push({
        text: sourceText.slice(cursor, range.start),
        itemId: null,
      });
    }
    segments.push({
      text: sourceText.slice(range.start, range.end),
      itemId: range.itemId,
    });
    cursor = range.end;
  }

  if (cursor < sourceText.length) {
    segments.push({
      text: sourceText.slice(cursor),
      itemId: null,
    });
  }

  return segments.length > 0 ? segments : [{ text: sourceText, itemId: null }];
}
