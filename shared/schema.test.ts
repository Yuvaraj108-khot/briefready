import { describe, expect, it } from "vitest";
import { SAMPLE_REQUESTS } from "./testFixtures.ts";
import {
  CATEGORIES,
  MAX_INPUT_CHARS,
  TO_BE_CONFIRMED,
  analyzeRequestSchema,
  resultSchema,
} from "./schema";

describe("shared schema", () => {
  it("accepts a valid request within the character limit", () => {
    const parsed = analyzeRequestSchema.safeParse({
      text: "We need a two-page website for our yoga studio.",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects empty and whitespace-only requests", () => {
    expect(analyzeRequestSchema.safeParse({ text: "" }).success).toBe(false);
    expect(analyzeRequestSchema.safeParse({ text: "   \n  " }).success).toBe(
      false,
    );
  });

  it("rejects requests over the maximum character limit", () => {
    const tooLong = "a".repeat(MAX_INPUT_CHARS + 1);
    expect(analyzeRequestSchema.safeParse({ text: tooLong }).success).toBe(
      false,
    );
  });

  it("rejects invalid category or status values", () => {
    const bad = {
      summary: "Test summary",
      items: [
        {
          id: "x",
          category: "budget",
          label: "Budget",
          status: "guessed",
          quote: null,
          value: TO_BE_CONFIRMED,
          question: "What is the budget?",
        },
      ],
    };
    expect(resultSchema.safeParse(bad).success).toBe(false);
  });
});

describe("sample requests", () => {
  it("includes 10 unique sample requests", () => {
    expect(SAMPLE_REQUESTS).toHaveLength(10);
    const ids = new Set(SAMPLE_REQUESTS.map((s) => s.id));
    expect(ids.size).toBe(SAMPLE_REQUESTS.length);
  });

  for (const sample of SAMPLE_REQUESTS) {
    it(`"${sample.title}" matches schema and core honesty rules`, () => {
      expect(analyzeRequestSchema.safeParse({ text: sample.text }).success).toBe(
        true,
      );

      const parsed = resultSchema.safeParse(sample.expected);
      expect(parsed.success).toBe(true);

      const presentCategories = new Set(
        sample.expected.items.map((item) => item.category),
      );
      for (const category of CATEGORIES) {
        expect(
          presentCategories.has(category),
          `missing category "${category}" in sample "${sample.id}"`,
        ).toBe(true);
      }

      for (const item of sample.expected.items) {
        if (item.status === "confirmed") {
          expect(item.quote, `confirmed item "${item.id}" needs a quote`).toBeTruthy();
          expect(
            sample.text.includes(item.quote ?? ""),
            `quote "${item.quote}" not found verbatim in "${sample.id}"`,
          ).toBe(true);
          expect(item.value).not.toBe(TO_BE_CONFIRMED);
        }

        if (item.status === "unclear") {
          expect(item.quote, `unclear item "${item.id}" needs a quote`).toBeTruthy();
          expect(
            sample.text.includes(item.quote ?? ""),
            `quote "${item.quote}" not found verbatim in "${sample.id}"`,
          ).toBe(true);
          expect(item.value).toBe(TO_BE_CONFIRMED);
          expect(item.question, `unclear item "${item.id}" needs a question`).toBeTruthy();
        }

        if (item.status === "missing") {
          expect(item.quote).toBeNull();
          expect(item.value).toBe(TO_BE_CONFIRMED);
          expect(item.question, `missing item "${item.id}" needs a question`).toBeTruthy();
        }
      }
    });
  }
});
