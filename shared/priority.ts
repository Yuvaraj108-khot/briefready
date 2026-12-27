import {
  CATEGORY_LABELS,
  QUESTION_PRIORITY,
  STATUS_LABELS,
  TO_BE_CONFIRMED,
  type Category,
  type Item,
} from "./schema.ts";

export interface ReadinessStats {
  confirmed: number;
  unclear: number;
  missing: number;
  total: number;
  percent: number;
}

export interface ReplyChange {
  itemId: string;
  label: string;
  category: Category;
  kind: "confirmed" | "updated" | "kept_user_edit" | "added";
  summary: string;
}

export function computeReadiness(items: readonly Item[]): ReadinessStats {
  const counts = items.reduce(
    (acc, item) => {
      acc[item.status] += 1;
      return acc;
    },
    { confirmed: 0, unclear: 0, missing: 0 },
  );

  const total = items.length;
  const percent = total > 0 ? Math.round((counts.confirmed / total) * 100) : 0;

  return {
    ...counts,
    total,
    percent,
  };
}

/**
 * Sorts open client questions deterministically in code:
 * 1. Category priority: done_criteria, pages, features, deadline, content, style
 * 2. Within a category: missing before unclear
 */
export function sortQuestionsByPriority(items: readonly Item[]): Item[] {
  const priorityIndex = new Map<Category, number>(
    QUESTION_PRIORITY.map((category, index) => [category, index]),
  );

  return items
    .filter((item) => item.status !== "confirmed")
    .slice()
    .sort((a, b) => {
      const catDiff =
        (priorityIndex.get(a.category) ?? QUESTION_PRIORITY.length) -
        (priorityIndex.get(b.category) ?? QUESTION_PRIORITY.length);
      if (catDiff !== 0) return catDiff;

      const statusRank = (status: Item["status"]) =>
        status === "missing" ? 0 : 1;
      const statusDiff = statusRank(a.status) - statusRank(b.status);
      if (statusDiff !== 0) return statusDiff;

      return a.label.localeCompare(b.label);
    });
}

export function formatQuestionsText(questions: readonly Item[]): string {
  return questions
    .map((item, index) => {
      const q = item.question?.trim() || `Can you clarify ${item.label}?`;
      return `${index + 1}. [${CATEGORY_LABELS[item.category]}] ${q}`;
    })
    .join("\n");
}

export interface FormatBriefOptions {
  summary: string;
  items: readonly Item[];
  editedIds: ReadonlySet<string>;
  summaryEdited: boolean;
  checkedDeliverableIds: ReadonlySet<string>;
  isDemo: boolean;
}

export function formatBriefMarkdown({
  summary,
  items,
  editedIds,
  summaryEdited,
  checkedDeliverableIds,
  isDemo,
}: FormatBriefOptions): string {
  const stats = computeReadiness(items);
  const openQuestions = sortQuestionsByPriority(items);

  const lines: string[] = [
    "# Project Brief",
    "",
    isDemo ? "_Generated in Demo data mode — verify before sending._" : "_Verified against the pasted client text._",
    "",
    `**Readiness:** ${stats.confirmed} of ${stats.total} items confirmed (${stats.confirmed} confirmed, ${stats.unclear} unclear, ${stats.missing} missing)`,
    "",
    `## Summary${summaryEdited ? " _(Edited by you)_" : ""}`,
    summary.trim(),
    "",
    "## Deliverables & Requirements",
  ];

  for (const item of items) {
    const checked = checkedDeliverableIds.has(item.id) ? "x" : " ";
    const edited = editedIds.has(item.id) ? " _(Edited by you)_" : "";
    const statusLabel = STATUS_LABELS[item.status];
    const valueText =
      item.status === "confirmed" ? item.value : TO_BE_CONFIRMED;

    lines.push(
      `- [${checked}] **${item.label}** (${CATEGORY_LABELS[item.category]} — ${statusLabel})${edited}: ${valueText}`,
    );
    if (item.quote) {
      lines.push(`  > "${item.quote}"`);
    }
  }

  lines.push("", "## Open Questions for Client (Most Blocking First)");
  if (openQuestions.length === 0) {
    lines.push("- None — every item is confirmed.");
  } else {
    openQuestions.forEach((item, index) => {
      const q = item.question?.trim() || `Can you clarify ${item.label}?`;
      lines.push(
        `${index + 1}. **${CATEGORY_LABELS[item.category]} (${STATUS_LABELS[item.status]}):** ${q}`,
      );
    });
  }

  lines.push("");
  return lines.join("\n");
}

/**
 * Merges a re-analysed result (original message + client reply) into the
 * user's current items while preserving any manual edits.
 */
export function mergeReplyResult(
  previousItems: readonly Item[],
  editedIds: ReadonlySet<string>,
  nextItems: readonly Item[],
): { mergedItems: Item[]; changes: ReplyChange[] } {
  const mergedItems: Item[] = [];
  const changes: ReplyChange[] = [];
  const matchedNextIds = new Set<string>();

  for (const prev of previousItems) {
    if (editedIds.has(prev.id)) {
      mergedItems.push(prev);
      changes.push({
        itemId: prev.id,
        label: prev.label,
        category: prev.category,
        kind: "kept_user_edit",
        summary: "Kept your manual edit unchanged.",
      });

      const exactMatch = nextItems.find(
        (candidate) =>
          !matchedNextIds.has(candidate.id) &&
          (candidate.id === prev.id || candidate.category === prev.category),
      );
      if (exactMatch) {
        matchedNextIds.add(exactMatch.id);
      }
      continue;
    }

    const matchById = nextItems.find(
      (candidate) =>
        !matchedNextIds.has(candidate.id) && candidate.id === prev.id,
    );
    const matchByCategory =
      matchById ??
      nextItems.find(
        (candidate) =>
          !matchedNextIds.has(candidate.id) &&
          candidate.category === prev.category &&
          prev.status !== "confirmed",
      ) ??
      nextItems.find(
        (candidate) =>
          !matchedNextIds.has(candidate.id) &&
          candidate.category === prev.category,
      );

    if (!matchByCategory) {
      mergedItems.push(prev);
      continue;
    }

    matchedNextIds.add(matchByCategory.id);
    const nextItem: Item = { ...matchByCategory, id: prev.id };
    mergedItems.push(nextItem);

    if (prev.status !== "confirmed" && nextItem.status === "confirmed") {
      changes.push({
        itemId: nextItem.id,
        label: nextItem.label,
        category: nextItem.category,
        kind: "confirmed",
        summary: `Closed "${STATUS_LABELS[prev.status]}" → Confirmed: ${nextItem.value}`,
      });
    } else if (
      prev.status !== nextItem.status ||
      prev.value !== nextItem.value ||
      prev.quote !== nextItem.quote
    ) {
      let summary: string;
      if (prev.status !== nextItem.status) {
        summary = `Updated from ${STATUS_LABELS[prev.status]} to ${STATUS_LABELS[nextItem.status]}.`;
      } else if (prev.value !== nextItem.value) {
        summary = `Detail updated: ${nextItem.value}`;
      } else {
        summary = "Supporting quote updated.";
      }
      changes.push({
        itemId: nextItem.id,
        label: nextItem.label,
        category: nextItem.category,
        kind: "updated",
        summary,
      });
    }
  }

  for (const candidate of nextItems) {
    if (matchedNextIds.has(candidate.id)) continue;
    mergedItems.push(candidate);
    changes.push({
      itemId: candidate.id,
      label: candidate.label,
      category: candidate.category,
      kind: "added",
      summary: `Added ${STATUS_LABELS[candidate.status].toLowerCase()} item.`,
    });
  }

  return { mergedItems, changes };
}
