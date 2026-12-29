import { describe, expect, it } from "vitest";
import { DOMAIN_PACKS, detectDomain, getDomainPack } from "./domainPacks";
import { formatBriefMarkdown } from "./priority";
import { DEFAULT_SAMPLE } from "./testFixtures.ts";

describe("domainPacks", () => {
  it("loads all 4 JSON domain packs cleanly", () => {
    expect(DOMAIN_PACKS.map((p) => p.id)).toEqual([
      "bakery",
      "healthcare",
      "retail",
      "education",
    ]);
    for (const pack of DOMAIN_PACKS) {
      expect(pack.recommendations.length).toBeGreaterThanOrEqual(3);
      expect(getDomainPack(pack.id)?.industry).toBe(pack.industry);
    }
  });

  it("detects industry and project type separately", () => {
    const bakery = detectDomain(
      "We need a modern website for our bakery, with our menu and online orders.",
    );
    expect(bakery.packId).toBe("bakery");
    expect(bakery.industry).toBe("Food & Bakery");
    expect(bakery.uncertain).toBe(false);

    const clinic = detectDomain(
      "Our dental clinic needs online appointments for patients.",
    );
    expect(clinic.packId).toBe("healthcare");
    expect(clinic.projectType).toBe("Booking platform");
    expect(clinic.uncertain).toBe(false);
  });

  it("marks uncertain domains without forcing a category", () => {
    const vague = detectDomain("Build a booking platform for my business.");
    expect(vague.uncertain).toBe(true);
    expect(vague.packId).toBeNull();
    expect(vague.industry).toBe("Uncertain");
    expect(vague.projectType).toBe("Booking platform");
  });

  it("keeps domain recommendations in a separate outside-scope section in Markdown export", () => {
    const pack = getDomainPack("bakery")!;
    const md = formatBriefMarkdown({
      summary: "Bakery site with menu.",
      items: DEFAULT_SAMPLE.expected.items,
      editedIds: new Set(),
      summaryEdited: false,
      checkedDeliverableIds: new Set(),
      domainLabel: pack.label,
      recommendedItems: pack.recommendations,
    });

    expect(md).toContain("## Recommended (outside scope)");
    expect(md).toContain("not part of confirmed client scope");
    const recIndex = md.indexOf("## Recommended (outside scope)");
    const delivIndex = md.indexOf("## Deliverables & Requirements");
    expect(recIndex).toBeGreaterThan(delivIndex);
  });
});
