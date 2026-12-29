import {
  CATEGORY_LABELS,
  QUESTION_PRIORITY,
  STATUS_LABELS,
  TO_BE_CONFIRMED,
  type Category,
  type Item,
  type RiskTier,
} from "./schema.ts";

export interface ReadinessStats {
  confirmed: number;
  unclear: number;
  missing: number;
  total: number;
  percent: number;
}

export type ReadinessLevel = "ready" | "needs_attention" | "blocked";

export interface AdvisoryReadiness {
  level: ReadinessLevel;
  label: "Ready" | "Needs Attention" | "Blocked";
  reasons: string[];
  disclaimer: string;
}

export interface RiskAssessment {
  tier: RiskTier;
  reason: string;
}

export type ReplyChangeLabel =
  | "Resolution"
  | "Addition"
  | "Modification / Contradiction"
  | "Kept your edit";

export interface ReplyChange {
  itemId: string;
  label: string;
  category: Category;
  kind: "confirmed" | "updated" | "kept_user_edit" | "added";
  changeLabel: ReplyChangeLabel;
  summary: string;
  /** Snapshot before/after so users can Accept or Reject each proposed delta. */
  previousItem?: Item;
  proposedItem?: Item;
  decision?: "pending" | "accepted" | "rejected";
}

export interface PatchHistoryEntry {
  id: string;
  timestampLabel: string;
  summary: string;
  changes: ReplyChange[];
}

export interface DecisionOptionsPreset {
  prompt: string;
  options: readonly string[];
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
 * Computes an explainable rework-risk tier based on blast radius,
 * downstream dependency, and reversibility — never invented costs or scores.
 */
export function assessReworkRisk(item: Item): RiskAssessment {
  if (item.status === "confirmed" && !item.reviewFlags?.length) {
    return {
      tier: "low",
      reason: "Confirmed with direct evidence in the client text.",
    };
  }

  if (item.reviewFlags?.includes("negation_reversal")) {
    return {
      tier: "critical",
      reason:
        "Possible meaning reversal (exclusion/negation). Building the wrong direction causes major rework.",
    };
  }

  if (item.reviewFlags?.includes("over_reach")) {
    return {
      tier: "high",
      reason:
        "Claim stretches beyond the client's quote. Unapproved features are costly to unwind.",
    };
  }

  switch (item.category) {
    case "done_criteria":
      return {
        tier: "critical",
        reason:
          "Unclear sign-off criteria blocks launch approval and invites open-ended revisions.",
      };
    case "pages":
      return {
        tier: item.status === "missing" ? "critical" : "high",
        reason:
          "Navigation and page structure anchor design, content, and engineering estimates.",
      };
    case "features":
      return {
        tier: "high",
        reason:
          "Missing or vague features carry high integration cost and are hard to reverse mid-build.",
      };
    case "deadline":
      return {
        tier: "medium",
        reason:
          "Schedule expectations shape sequencing and trade-offs, though scope can still adjust.",
      };
    case "content":
      return {
        tier: "medium",
        reason:
          "Content ownership affects launch readiness, but layouts can be drafted in parallel.",
      };
    case "style":
      return {
        tier: "low",
        reason:
          "Visual polish is easier to iterate later once structure and scope are agreed.",
      };
  }
}

/**
 * Advisory readiness assessment (`Ready` / `Needs Attention` / `Blocked`).
 * A critical blocker prevents `Ready` even when many other items are confirmed.
 */
export function computeAdvisoryReadiness(
  items: readonly Item[],
): AdvisoryReadiness {
  const openItems = items.filter((item) => item.status !== "confirmed");
  const flaggedItems = items.filter((item) => (item.reviewFlags?.length ?? 0) > 0);
  const criticalItems = openItems.filter(
    (item) => assessReworkRisk(item).tier === "critical",
  );
  const highItems = openItems.filter(
    (item) => assessReworkRisk(item).tier === "high",
  );
  const mediumItems = openItems.filter(
    (item) => assessReworkRisk(item).tier === "medium",
  );

  const disclaimer =
    "Advisory only — based on the information available in this brief.";

  if (criticalItems.length > 0) {
    const reasons = criticalItems.slice(0, 3).map((item) => {
      if (item.reviewFlags?.includes("negation_reversal")) {
        return `Negation check flagged on "${item.label}" — confirm whether it is excluded.`;
      }
      return `${CATEGORY_LABELS[item.category]} (${STATUS_LABELS[item.status]}): ${item.label}`;
    });
    return {
      level: "blocked",
      label: "Blocked",
      reasons,
      disclaimer,
    };
  }

  if (flaggedItems.length > 0 || highItems.length > 0 || mediumItems.length > 0) {
    const reasons: string[] = [];
    for (const item of [...highItems, ...mediumItems].slice(0, 3)) {
      reasons.push(
        `${CATEGORY_LABELS[item.category]} (${assessReworkRisk(item).tier}): ${item.label}`,
      );
    }
    return {
      level: "needs_attention",
      label: "Needs Attention",
      reasons,
      disclaimer,
    };
  }

  if (openItems.length > 0) {
    return {
      level: "needs_attention",
      label: "Needs Attention",
      reasons: openItems
        .slice(0, 2)
        .map((item) => `${CATEGORY_LABELS[item.category]}: ${item.label}`),
      disclaimer,
    };
  }

  return {
    level: "ready",
    label: "Ready",
    reasons: ["No critical blockers or unresolved questions found in current brief."],
    disclaimer,
  };
}

/**
 * Provides lightweight concrete Decision Card options for ambiguous `unclear` items.
 */
export function getDecisionOptions(item: Item): DecisionOptionsPreset {
  const combined = `${item.label} ${item.quote ?? ""}`.toLowerCase();

  if (/\b(modern|minimal|clean|fresh|premium|stand out|warm|corporate)\b/.test(combined)) {
    return {
      prompt: "Pick a concrete visual direction to propose:",
      options: [
        "Clean & minimal (lots of whitespace, 1–2 neutral tones)",
        "Warm & editorial (cream tones, large photography, serif accents)",
        "Bold & high-contrast (strong colours, sharp typography)",
      ],
    };
  }

  if (/\b(asap|urgent|soon|holiday rush|next quarter|quickly|fast)\b/.test(combined)) {
    return {
      prompt: "Pick a concrete launch target to propose:",
      options: [
        "Within 2 weeks (single-page MVP first)",
        "Within 4 weeks (full agreed scope)",
        "Flexible — launch after content and QA sign-off",
      ],
    };
  }

  if (/\b(simple|basic|small|quick|easy)\b/.test(combined)) {
    return {
      prompt: "Clarify what 'simple' means for this scope:",
      options: [
        "Single scrolling page with contact/enquiry link",
        "3–4 core pages with static content",
        "Lightweight form or external booking link (no login)",
      ],
    };
  }

  if (item.category === "deadline") {
    return {
      prompt: "Propose a target milestone:",
      options: [
        "Fixed public launch date (client to confirm)",
        "Soft launch in 2–3 weeks, refine after feedback",
        "No fixed date yet — schedule after design approval",
      ],
    };
  }

  if (item.category === "style") {
    return {
      prompt: "Propose a starting visual direction:",
      options: [
        "Match existing brand / packaging colours",
        "Clean modern layout with client-supplied photos",
        "Client to share 2–3 reference sites",
      ],
    };
  }

  if (item.category === "features") {
    return {
      prompt: "Propose the lightest viable implementation:",
      options: [
        "Enquiry / request form only (manual confirmation)",
        "Embed an existing third-party tool or link",
        "Full built-in feature (requires scope confirmation)",
      ],
    };
  }

  if (item.category === "pages") {
    return {
      prompt: "Propose an initial page structure:",
      options: [
        "Single page with anchored sections",
        "3 core pages (Home, Details, Contact)",
        "Multi-page site (client to list exact pages)",
      ],
    };
  }

  if (item.category === "content") {
    return {
      prompt: "Propose content ownership:",
      options: [
        "Client supplies final copy and photos before build",
        "Draft with placeholders; client replaces before launch",
        "Reuse existing website text and assets",
      ],
    };
  }

  return {
    prompt: "Propose how 'done' should be verified:",
    options: [
      "Live on client domain and checked on mobile & desktop",
      "Test enquiry/form submission verified by client",
      "Written sign-off after one review round",
    ],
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
  recommendedItems?: readonly { title: string; reason: string; question: string }[];
  domainLabel?: string;
}

export function formatBriefMarkdown({
  summary,
  items,
  editedIds,
  summaryEdited,
  checkedDeliverableIds,
  recommendedItems = [],
  domainLabel,
}: FormatBriefOptions): string {
  const stats = computeReadiness(items);
  const advisory = computeAdvisoryReadiness(items);
  const openQuestions = sortQuestionsByPriority(items);

  const lines: string[] = [
    "# Project Brief",
    "",
    "_Verified against the pasted client text._",
    "",
    `**Readiness:** ${advisory.label} — ${stats.confirmed} of ${stats.total} items confirmed (${stats.confirmed} confirmed, ${stats.unclear} unclear, ${stats.missing} missing)`,
  ];

  if (domainLabel) {
    lines.push(`**Domain:** ${domainLabel}`);
  }

  if (advisory.reasons.length > 0) {
    lines.push(`**Advisory note:** ${advisory.reasons.join("; ")}`);
  }

  lines.push(
    "",
    `## Summary${summaryEdited ? " _(Edited by you)_" : ""}`,
    summary.trim(),
    "",
    "## Deliverables & Requirements",
  );

  for (const item of items) {
    const checked = checkedDeliverableIds.has(item.id) ? "x" : " ";
    const edited = editedIds.has(item.id) ? " _(Edited by you)_" : "";
    const locked = item.locked ? " _(Locked)_" : "";
    const statusLabel = STATUS_LABELS[item.status];
    const valueText =
      item.status === "confirmed"
        ? item.value
        : item.proposedChoice
          ? `Proposed: ${item.proposedChoice} (awaiting client confirmation)`
          : TO_BE_CONFIRMED;

    lines.push(
      `- [${checked}] **${item.label}** (${CATEGORY_LABELS[item.category]} — ${statusLabel})${edited}${locked}: ${valueText}`,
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
      const risk = assessReworkRisk(item);
      const q = item.question?.trim() || `Can you clarify ${item.label}?`;
      lines.push(
        `${index + 1}. **${CATEGORY_LABELS[item.category]} (${STATUS_LABELS[item.status]}, Risk: ${risk.tier}):** ${q}`,
      );
    });
  }

  if (recommendedItems.length > 0) {
    lines.push(
      "",
      "## Recommended (outside scope)",
      "_Suggestions from domain packs — not part of confirmed client scope._",
    );
    for (const rec of recommendedItems) {
      lines.push(`- **${rec.title}**: ${rec.reason} _(Ask: ${rec.question})_`);
    }
  }

  lines.push("");
  return lines.join("\n");
}

/**
 * Merges a re-analysed result (original message + client reply) into the
 * user's current items while preserving manual edits and locked items.
 * Labels each delta as Resolution, Addition, Modification / Contradiction, or Kept your edit.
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
    if (prev.locked || editedIds.has(prev.id)) {
      mergedItems.push(prev);
      changes.push({
        itemId: prev.id,
        label: prev.label,
        category: prev.category,
        kind: "kept_user_edit",
        changeLabel: "Kept your edit",
        summary: prev.locked
          ? "Locked by you — protected from incoming reply updates."
          : "Kept your manual edit unchanged.",
        previousItem: prev,
        proposedItem: prev,
        decision: "accepted",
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
        changeLabel: "Resolution",
        summary: `Closed "${STATUS_LABELS[prev.status]}" → Confirmed: ${nextItem.value}`,
        previousItem: prev,
        proposedItem: nextItem,
        decision: "accepted",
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
        changeLabel: "Modification / Contradiction",
        summary,
        previousItem: prev,
        proposedItem: nextItem,
        decision: "accepted",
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
      changeLabel: "Addition",
      summary: `Added ${STATUS_LABELS[candidate.status].toLowerCase()} item.`,
      proposedItem: candidate,
      decision: "accepted",
    });
  }

  return { mergedItems, changes };
}
