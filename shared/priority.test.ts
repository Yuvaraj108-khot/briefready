import { describe, expect, it } from "vitest";
import {
  DEFAULT_SAMPLE,
  DEMO_BAKERY_FOLLOWUP_RESULT,
} from "./testFixtures.ts";
import {
  assessReworkRisk,
  computeAdvisoryReadiness,
  computeReadiness,
  formatBriefMarkdown,
  mergeReplyResult,
  sortQuestionsByPriority,
} from "./priority";
import { TO_BE_CONFIRMED, type Item } from "./schema";

describe("sortQuestionsByPriority", () => {
  it("orders by category priority and missing before unclear within a category", () => {
    const items: Item[] = [
      {
        id: "style-u",
        category: "style",
        label: "Style unclear",
        status: "unclear",
        quote: "modern",
        value: TO_BE_CONFIRMED,
        question: "What style?",
      },
      {
        id: "pages-u",
        category: "pages",
        label: "Pages unclear",
        status: "unclear",
        quote: "a few pages",
        value: TO_BE_CONFIRMED,
        question: "Which pages?",
      },
      {
        id: "pages-m",
        category: "pages",
        label: "Pages missing",
        status: "missing",
        quote: null,
        value: TO_BE_CONFIRMED,
        question: "List pages?",
      },
      {
        id: "done-m",
        category: "done_criteria",
        label: "Done missing",
        status: "missing",
        quote: null,
        value: TO_BE_CONFIRMED,
        question: "What is done?",
      },
      {
        id: "feat-c",
        category: "features",
        label: "Confirmed feature",
        status: "confirmed",
        quote: "contact form",
        value: "Contact form",
        question: null,
      },
      {
        id: "deadline-m",
        category: "deadline",
        label: "Deadline missing",
        status: "missing",
        quote: null,
        value: TO_BE_CONFIRMED,
        question: "When?",
      },
      {
        id: "content-u",
        category: "content",
        label: "Content unclear",
        status: "unclear",
        quote: "photos later",
        value: TO_BE_CONFIRMED,
        question: "When are photos ready?",
      },
    ];

    const sorted = sortQuestionsByPriority(items);
    expect(sorted.map((item) => item.id)).toEqual([
      "done-m",
      "pages-m",
      "pages-u",
      "deadline-m",
      "content-u",
      "style-u",
    ]);
  });
});

describe("computeReadiness", () => {
  it("counts statuses and percent accurately", () => {
    const stats = computeReadiness(DEFAULT_SAMPLE.expected.items);
    expect(stats).toEqual({
      confirmed: 2,
      unclear: 2,
      missing: 2,
      total: 6,
      percent: 33,
    });
  });
});

describe("mergeReplyResult", () => {
  it("closes answered items while preserving user edits", () => {
    const editedIds = new Set(["bakery-style"]);
    const previousItems = DEFAULT_SAMPLE.expected.items.map((item) =>
      item.id === "bakery-style"
        ? {
            ...item,
            status: "confirmed" as const,
            value: "Minimal warm cream (user decision)",
            question: null,
          }
        : item,
    );

    const { mergedItems, changes } = mergeReplyResult(
      previousItems,
      editedIds,
      DEMO_BAKERY_FOLLOWUP_RESULT.items,
    );

    const styleItem = mergedItems.find((i) => i.id === "bakery-style")!;
    expect(styleItem.value).toBe("Minimal warm cream (user decision)");

    const deadlineItem = mergedItems.find((i) => i.id === "bakery-deadline")!;
    expect(deadlineItem.status).toBe("confirmed");
    expect(deadlineItem.value).toBe("May 20");

    expect(changes.some((c) => c.kind === "kept_user_edit" && c.itemId === "bakery-style")).toBe(true);
    expect(changes.some((c) => c.kind === "confirmed" && c.itemId === "bakery-deadline")).toBe(true);
    const deadlineChange = changes.find((c) => c.itemId === "bakery-deadline");
    expect(deadlineChange?.changeLabel).toBe("Resolution");
    const styleChange = changes.find((c) => c.itemId === "bakery-style");
    expect(styleChange?.changeLabel).toBe("Kept your edit");
    const featureChange = changes.find((c) => c.itemId === "bakery-features");
    expect(featureChange?.changeLabel).toBe("Modification / Contradiction");
    expect(featureChange?.summary).toContain("Detail updated:");
    expect(featureChange?.summary).not.toContain("Confirmed to Confirmed");
  });

  it("protects locked items even when they are not in editedIds", () => {
    const previousItems = DEFAULT_SAMPLE.expected.items.map((item) =>
      item.id === "bakery-deadline"
        ? {
            ...item,
            locked: true,
            status: "confirmed" as const,
            value: "June 1 (locked)",
            question: null,
          }
        : item,
    );

    const { mergedItems, changes } = mergeReplyResult(
      previousItems,
      new Set(),
      DEMO_BAKERY_FOLLOWUP_RESULT.items,
    );

    const deadline = mergedItems.find((i) => i.id === "bakery-deadline")!;
    expect(deadline.value).toBe("June 1 (locked)");
    const change = changes.find((c) => c.itemId === "bakery-deadline");
    expect(change?.changeLabel).toBe("Kept your edit");
    expect(change?.summary).toContain("Locked");
  });
});

describe("assessReworkRisk & computeAdvisoryReadiness", () => {
  it("marks brief Blocked when a critical done_criteria item is missing, even if others are confirmed", () => {
    const items: Item[] = [
      {
        id: "p",
        category: "pages",
        label: "Home",
        status: "confirmed",
        quote: "Home",
        value: "Home page",
        question: null,
      },
      {
        id: "d",
        category: "done_criteria",
        label: "Launch sign-off",
        status: "missing",
        quote: null,
        value: TO_BE_CONFIRMED,
        question: "What counts as done?",
      },
    ];

    expect(assessReworkRisk(items[1]).tier).toBe("critical");
    const advisory = computeAdvisoryReadiness(items);
    expect(advisory.label).toBe("Blocked");
    expect(advisory.reasons.length).toBeGreaterThan(0);
  });

  it("returns Ready when every item is confirmed with no review flags", () => {
    const advisory = computeAdvisoryReadiness(DEMO_BAKERY_FOLLOWUP_RESULT.items);
    expect(advisory.label).toBe("Ready");
    expect(advisory.disclaimer).toContain("Advisory");
  });
});

describe("formatBriefMarkdown", () => {
  it("formats readiness, Edited by you marker, checkboxes, and prioritized questions", () => {
    const md = formatBriefMarkdown({
      summary: "Bakery site with menu.",
      items: DEFAULT_SAMPLE.expected.items,
      editedIds: new Set(["bakery-pages"]),
      summaryEdited: true,
      checkedDeliverableIds: new Set(["bakery-pages"]),
    });

    expect(md).toContain("2 of 6 items confirmed");
    expect(md).toContain("## Summary _(Edited by you)_");
    expect(md).toContain("- [x] **Menu section or page**");
    expect(md).toContain("_(Edited by you)_");
    expect(md).toContain("To be confirmed");
    expect(md).toContain("Open Questions for Client");
  });
});
