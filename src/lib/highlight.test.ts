import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SAMPLE } from "../../shared/samples";
import { TO_BE_CONFIRMED } from "../../shared/schema";
import { AnalyzeClientError, analyzeRequest } from "./analyzeClient";
import { buildHighlightedSegments } from "./highlight";

describe("buildHighlightedSegments", () => {
  it("matches curly quotes and extra spaces while preserving original text verbatim", () => {
    const source = "We want a \u201Cmodern\u201D   website with our menu.";
    const items = [
      {
        id: "style",
        category: "style" as const,
        label: "Style",
        status: "unclear" as const,
        quote: '"modern" website',
        value: TO_BE_CONFIRMED,
        question: "What style?",
      },
    ];

    const segments = buildHighlightedSegments(source, items, null);
    expect(segments.map((s) => s.text).join("")).toBe(source);
    expect(segments.find((s) => s.itemId === "style")?.text).toBe(
      "\u201Cmodern\u201D   website",
    );
  });

  it("prefers the active item when two quotes overlap", () => {
    const text = "We need a fast modern website soon.";
    const items = [
      {
        id: "first",
        category: "style" as const,
        label: "Style A",
        status: "unclear" as const,
        quote: "fast modern",
        value: TO_BE_CONFIRMED,
        question: "What does fast modern mean?",
      },
      {
        id: "second",
        category: "style" as const,
        label: "Style B",
        status: "unclear" as const,
        quote: "modern website",
        value: TO_BE_CONFIRMED,
        question: "What style website?",
      },
    ];

    const segments = buildHighlightedSegments(text, items, "second");
    expect(segments.map((s) => s.text).join("")).toBe(text);
    expect(segments.some((s) => s.itemId === "second")).toBe(true);
    expect(segments.some((s) => s.itemId === "first")).toBe(false);
  });
});

describe("analyzeRequest client", () => {
  it("surfaces a friendly network error when fetch throws", async () => {
    const fakeFetch = vi.fn().mockRejectedValue(new TypeError("offline"));
    await expect(
      analyzeRequest(DEFAULT_SAMPLE.text, undefined, fakeFetch),
    ).rejects.toMatchObject<Partial<AnalyzeClientError>>({
      kind: "network",
    });
  });

  it("surfaces bad_json when response is not valid JSON", async () => {
    const fakeFetch = vi.fn().mockResolvedValue(
      new Response("<html>502</html>", { status: 502 }),
    );
    await expect(
      analyzeRequest(DEFAULT_SAMPLE.text, undefined, fakeFetch),
    ).rejects.toMatchObject<Partial<AnalyzeClientError>>({
      kind: "bad_json",
    });
  });

  it("surfaces validation message from a 400 API response", async () => {
    const fakeFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "Too short." }), { status: 400 }),
    );
    await expect(
      analyzeRequest("hi", undefined, fakeFetch),
    ).rejects.toMatchObject<Partial<AnalyzeClientError>>({
      kind: "validation",
      message: "Too short.",
    });
  });
});
