import bakeryPack from "./domainPacks/bakery.json" with { type: "json" };
import educationPack from "./domainPacks/education.json" with { type: "json" };
import healthcarePack from "./domainPacks/healthcare.json" with { type: "json" };
import retailPack from "./domainPacks/retail.json" with { type: "json" };
import type { Category, DomainId, DomainInfo } from "./schema.ts";

export interface DomainRecommendation {
  id: string;
  category: Category;
  title: string;
  reason: string;
  question: string;
}

export interface DomainPack {
  id: DomainId;
  industry: string;
  projectType: string;
  label: string;
  keywords: readonly string[];
  recommendations: readonly DomainRecommendation[];
}

export const DOMAIN_PACKS: readonly DomainPack[] = [
  bakeryPack as DomainPack,
  healthcarePack as DomainPack,
  retailPack as DomainPack,
  educationPack as DomainPack,
];

const PROJECT_TYPE_PATTERNS: ReadonlyArray<{
  label: string;
  patterns: readonly RegExp[];
}> = [
  { label: "Booking platform", patterns: [/\bbooking\b/i, /\bappointments?\b/i, /\bschedule\b/i, /\breservations?\b/i] },
  { label: "E-commerce store", patterns: [/\bshopify\b/i, /\be-?commerce\b/i, /\bstore\b/i, /\bshop\b/i, /\bcheckout\b/i, /\bcart\b/i] },
  { label: "Online ordering", patterns: [/\border(?:s|ing)?\b/i, /\bmenu\b/i, /\bdelivery\b/i] },
  { label: "Learning platform", patterns: [/\btutor(?:ing)?\b/i, /\bcourses?\b/i, /\bassignments?\b/i, /\bstudents?\b/i, /\blearning\b/i] },
  { label: "Landing page", patterns: [/\blanding page\b/i, /\bwaitlist\b/i, /\bone page\b/i, /\bsingle page\b/i] },
  { label: "Portfolio site", patterns: [/\bportfolio\b/i, /\bgaller(?:y|ies)\b/i] },
  { label: "Careers page", patterns: [/\bcareers?\b/i, /\bopen roles\b/i, /\bapplication form\b/i] },
  { label: "Website redesign", patterns: [/\bredesign\b/i, /\boutdated\b/i, /\brefresh\b/i] },
  { label: "Web application", patterns: [/\bplatform\b/i, /\bapp\b/i, /\bdashboard\b/i, /\bportal\b/i] },
  { label: "Website", patterns: [/\bwebsite\b/i, /\bsite\b/i] },
];

export function getDomainPack(domainId: DomainId | null | undefined): DomainPack | null {
  if (!domainId) return null;
  return DOMAIN_PACKS.find((pack) => pack.id === domainId) ?? null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function detectProjectType(text: string, fallback: string): string {
  for (const candidate of PROJECT_TYPE_PATTERNS) {
    if (candidate.patterns.some((pattern) => pattern.test(text))) {
      return candidate.label;
    }
  }
  return fallback;
}

/**
 * Detects industry and project type separately using lightweight keyword packs.
 * When the message lacks clear domain evidence (or matches multiple domains
 * equally), marks `uncertain: true` and leaves `packId: null` so the UI
 * asks the user rather than forcing a category.
 */
export function detectDomain(text: string): DomainInfo {
  const lower = text.toLowerCase();

  const scored = DOMAIN_PACKS.map((pack) => {
    const matchedKeywords = pack.keywords.filter((keyword) => {
      const re = new RegExp(`\\b${escapeRegExp(keyword.toLowerCase())}\\b`, "i");
      return re.test(lower);
    });
    return { pack, score: matchedKeywords.length, matchedKeywords };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const detectedProjectType = detectProjectType(text, "General web project");

  if (scored.length === 0) {
    return {
      industry: "Uncertain",
      projectType: detectedProjectType,
      packId: null,
      uncertain: true,
      reason:
        "No specific industry pack matched this message. Pick a domain manually if you want outside-scope recommendations.",
    };
  }

  const [top, second] = scored;
  if (second && second.score === top.score) {
    return {
      industry: "Uncertain",
      projectType: detectedProjectType,
      packId: null,
      uncertain: true,
      reason: `Matched ${top.pack.industry} and ${second.pack.industry} equally. Confirm the domain manually instead of guessing.`,
    };
  }

  return {
    industry: top.pack.industry,
    projectType:
      detectedProjectType === "General web project" || detectedProjectType === "Website"
        ? top.pack.projectType
        : detectedProjectType,
    packId: top.pack.id,
    uncertain: false,
    reason: `Matched ${top.pack.industry} keywords: ${top.matchedKeywords.slice(0, 3).join(", ")}.`,
  };
}
