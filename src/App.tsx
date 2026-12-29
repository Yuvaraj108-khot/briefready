import { useState } from "react";
import { detectDomain, getDomainPack } from "../shared/domainPacks";
import {
  mergeReplyResult,
  type PatchHistoryEntry,
  type ReplyChange,
} from "../shared/priority";
import { SAMPLE_REQUESTS } from "../shared/samples";
import type { DomainId, DomainInfo, Item } from "../shared/schema";
import { Header } from "./components/Header";
import { PasteScreen } from "./components/PasteScreen";
import { ResultsScreen } from "./components/ResultsScreen";
import { TourOverlay, type TourStep } from "./components/TourOverlay";
import { analyzeRequest } from "./lib/analyzeClient";

const PASTE_TOUR_STEPS: readonly TourStep[] = [
  {
    selector: '[data-tour="sample-btn"]',
    title: "Start in 1 click",
    body: "Loads a realistic bakery email and runs it live through /api/analyze (no mock outputs).",
  },
  {
    selector: '[data-tour="sample-picker"]',
    title: "10 real scenarios",
    body: "Switch between Email, DM, WhatsApp, Chat, and Note examples.",
  },
  {
    selector: '[data-tour="analyze-btn"]',
    title: "Audit & verify",
    body: "Extracts requirements, checks domain gaps, and verifies every quote deterministically in code.",
  },
];

const RESULTS_TOUR_STEPS: readonly TourStep[] = [
  {
    selector: '[data-tour="readiness-bar"]',
    title: "Readiness & blockers",
    body: "Shows Ready / Needs Attention / Blocked with explicit reasons plus Confirmed / Unclear / Missing counts.",
  },
  {
    selector: '[data-tour="source-pane"]',
    title: "Bidirectional proof",
    body: "Click any green/yellow highlighted quote to jump to its requirement card (and vice versa).",
  },
  {
    selector: '[data-tour="questions-tab"]',
    title: "Ask what matters first",
    body: "Priority-sorted follow-up questions ranked by rework risk with one-click Copy.",
  },
  {
    selector: '[data-tour="reply-tab"]',
    title: "Paste client replies safely",
    body: "Diffs updates, flags contradictions, and protects locked manual edits.",
  },
];

const PASTE_TEST_GUIDE_STEPS: readonly TourStep[] = [
  {
    selector: '[data-tour="textarea"]',
    title: "Test 1: Input Validation",
    body: "Submit fewer than 20 characters to verify inline blocking.",
    sampleInput: "Need a website",
    expectedResult: "Inline validation blocks submission.",
  },
  {
    selector: '[data-tour="textarea"]',
    title: "Test 2: Non-Project Guard",
    body: "Load a casual chat message to verify we don't hallucinate deliverables.",
    sampleInput:
      "Hey bro, are you free for lunch tomorrow at 1 PM near the canteen?",
    expectedResult: "Non-project warning banner appears after auditing.",
  },
  {
    selector: '[data-tour="textarea"]',
    title: "Test 3: Domain Uncertain + Override",
    body: "Test an ambiguous booking request, then override the domain on the next screen.",
    sampleInput:
      "Build a booking platform for my business. Needs to be clean and ready next month.",
    expectedResult: "Shows 'Domain uncertain' without forcing a category.",
  },
  {
    selector: '[data-tour="analyze-btn"]',
    title: "Test 4: Negation & Over-reach Trap",
    body: "Try a negative requirement to check our verifier catches reversals.",
    sampleInput:
      "Build a bakery website where customers can view cakes and place orders. Do not allow online payments. Keep it simple.",
    expectedResult:
      "Online payments are NOT marked as Confirmed required scope.",
  },
];

const RESULTS_TEST_GUIDE_STEPS: readonly TourStep[] = [
  {
    selector: '[data-tour="source-pane"]',
    title: "Test 5: Bidirectional Proof",
    body: "Click any green or yellow highlight here to jump to its brief card (and vice versa).",
    expectedResult: "Matching quote/card scrolls and highlights in sync.",
  },
  {
    selector: '[data-tour="audit-list"]',
    title: "Test 6: Decision Cards",
    body: "Click 'Resolve ambiguity' on an Unclear item, pick an option, or try 'Something else' / 'Decide later'.",
    expectedResult: "Choice stays 'Proposed' — never auto-promoted to Confirmed.",
  },
  {
    selector: '[data-tour="readiness-bar"]',
    title: "Test 7: Readiness & Rework-Risk",
    body: "Check the advisory status and explicit blockers, then open the Questions tab.",
    expectedResult:
      "Shows Ready / Needs Attention / Blocked with priority-sorted questions.",
  },
  {
    selector: '[data-tour="reply-tab"]',
    title: "Test 8: Lock Protection + Reply Diff",
    body: "Lock one item in Audit & Brief, then paste a client reply (or click 'Try a sample reply').",
    expectedResult:
      "'What changed' shows Resolution, Contradiction, and 'Kept your edit'.",
  },
  {
    selector: '[data-tour="header-tour-btn"]',
    title: "Test 9: Keyboard Spotlight Tour",
    body: "Use ArrowLeft, ArrowRight, and Esc to navigate or dismiss this spotlight tour anytime.",
    expectedResult:
      "Soft cream veil and yellow ring track every target cleanly.",
  },
  {
    selector: '[data-tour="export-btn"]',
    title: "Test 10: Export & Zero-Storage Privacy",
    body: "Copy or download the Markdown brief, then check DevTools → Application → localStorage.",
    expectedResult:
      "Export includes locks, Proposed notes, & Recommended; localStorage is empty.",
  },
];

interface AuditState {
  originalText: string;
  replyText: string | null;
  summary: string;
  summaryEdited: boolean;
  items: Item[];
  editedIds: Set<string>;
  checkedDeliverableIds: Set<string>;
  warnings: string[];
  nonProject: boolean;
  domain: DomainInfo;
  sampleTitle: string | null;
  replyChanges: ReplyChange[];
  patchHistory: PatchHistoryEntry[];
}

function findMatchingSampleTitle(text: string): string | null {
  const normalized = text.trim().replace(/\s+/g, " ");
  return (
    SAMPLE_REQUESTS.find(
      (sample) => sample.text.trim().replace(/\s+/g, " ") === normalized,
    )?.title ?? null
  );
}

export function App() {
  const [draftText, setDraftText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [audit, setAudit] = useState<AuditState | null>(null);
  const [tourMode, setTourMode] = useState<"none" | "tour" | "test_guide">("tour");

  async function handleAnalyze(text: string) {
    setIsLoading(true);
    setApiError(null);

    try {
      const response = await analyzeRequest(text);
      setAudit({
        originalText: text,
        replyText: null,
        summary: response.result.summary,
        summaryEdited: false,
        items: response.result.items,
        editedIds: new Set<string>(),
        checkedDeliverableIds: new Set<string>(),
        warnings: response.warnings,
        nonProject: Boolean(response.nonProject),
        domain: response.domain ?? detectDomain(text),
        sampleTitle: findMatchingSampleTitle(text),
        replyChanges: [],
        patchHistory: [],
      });
      setTourMode("none");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Something went wrong while checking this message.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmitReply(replyText: string) {
    if (!audit) return;
    setIsReanalyzing(true);
    setReplyError(null);

    try {
      const response = await analyzeRequest(audit.originalText, replyText);
      const { mergedItems, changes } = mergeReplyResult(
        audit.items,
        audit.editedIds,
        response.result.items,
      );

      const entry: PatchHistoryEntry = {
        id: `patch-${Date.now()}`,
        timestampLabel: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        summary: `Applied client reply (${changes.length} ${changes.length === 1 ? "change" : "changes"}).`,
        changes,
      };

      setAudit((current) => {
        if (!current) return current;
        return {
          ...current,
          replyText,
          summary: current.summaryEdited
            ? current.summary
            : response.result.summary,
          items: mergedItems,
          warnings: response.warnings,
          nonProject: Boolean(response.nonProject),
          replyChanges: changes,
          patchHistory: [entry, ...current.patchHistory],
        };
      });
    } catch (error) {
      setReplyError(
        error instanceof Error
          ? error.message
          : "Could not re-analyse this reply. Please try again.",
      );
    } finally {
      setIsReanalyzing(false);
    }
  }

  function handleDecideChange(itemId: string, decision: "accepted" | "rejected") {
    setAudit((current) => {
      if (!current) return current;
      const targetChange = current.replyChanges.find((c) => c.itemId === itemId);
      if (!targetChange || targetChange.kind === "kept_user_edit") return current;

      let nextItems = current.items;
      if (decision === "rejected") {
        if (targetChange.kind === "added") {
          nextItems = current.items.filter((item) => item.id !== itemId);
        } else if (targetChange.previousItem) {
          nextItems = current.items.map((item) =>
            item.id === itemId ? targetChange.previousItem! : item,
          );
        }
      } else if (decision === "accepted" && targetChange.proposedItem) {
        const exists = current.items.some((item) => item.id === itemId);
        nextItems = exists
          ? current.items.map((item) =>
              item.id === itemId ? targetChange.proposedItem! : item,
            )
          : [...current.items, targetChange.proposedItem];
      }

      const nextChanges = current.replyChanges.map((change) =>
        change.itemId === itemId ? { ...change, decision } : change,
      );

      return {
        ...current,
        items: nextItems,
        replyChanges: nextChanges,
      };
    });
  }

  function handleToggleLock(itemId: string) {
    setAudit((current) => {
      if (!current) return current;
      return {
        ...current,
        items: current.items.map((item) =>
          item.id === itemId ? { ...item, locked: !item.locked } : item,
        ),
      };
    });
  }

  function handleProposeDecision(itemId: string, proposedChoice: string | null) {
    setAudit((current) => {
      if (!current) return current;
      return {
        ...current,
        items: current.items.map((item) =>
          item.id === itemId ? { ...item, proposedChoice } : item,
        ),
      };
    });
  }

  function handleOverrideDomain(packId: DomainId | null) {
    setAudit((current) => {
      if (!current) return current;
      if (!packId) {
        return {
          ...current,
          domain: {
            ...current.domain,
            industry: "Uncertain",
            packId: null,
            uncertain: true,
            reason: "Cleared manually — no domain pack applied.",
          },
        };
      }
      const pack = getDomainPack(packId);
      if (!pack) return current;
      return {
        ...current,
        domain: {
          industry: pack.industry,
          projectType: pack.projectType,
          packId: pack.id,
          uncertain: false,
          reason: "Overridden manually by you.",
        },
      };
    });
  }

  function handleSaveSummary(nextSummary: string) {
    setAudit((current) => {
      if (!current) return current;
      return {
        ...current,
        summary: nextSummary,
        summaryEdited: true,
      };
    });
  }

  function handleSaveItem(updatedItem: Item) {
    setAudit((current) => {
      if (!current) return current;
      const nextEdited = new Set(current.editedIds);
      nextEdited.add(updatedItem.id);

      return {
        ...current,
        items: current.items.map((item) =>
          item.id === updatedItem.id ? updatedItem : item,
        ),
        editedIds: nextEdited,
      };
    });
  }

  function handleToggleDeliverable(itemId: string) {
    setAudit((current) => {
      if (!current) return current;
      const nextChecked = new Set(current.checkedDeliverableIds);
      if (nextChecked.has(itemId)) {
        nextChecked.delete(itemId);
      } else {
        nextChecked.add(itemId);
      }
      return {
        ...current,
        checkedDeliverableIds: nextChecked,
      };
    });
  }

  function handleBackToPaste() {
    setAudit(null);
    setApiError(null);
    setReplyError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Header
        onResetHome={audit ? handleBackToPaste : undefined}
        onStartTour={() => setTourMode("tour")}
        onStartTestGuide={() => setTourMode("test_guide")}
      />

      <div className="flex-1">
        {audit ? (
          <ResultsScreen
            originalText={audit.originalText}
            replyText={audit.replyText}
            summary={audit.summary}
            summaryEdited={audit.summaryEdited}
            items={audit.items}
            editedIds={audit.editedIds}
            checkedDeliverableIds={audit.checkedDeliverableIds}
            warnings={audit.warnings}
            nonProject={audit.nonProject}
            domain={audit.domain}
            sampleTitle={audit.sampleTitle}
            isReanalyzing={isReanalyzing}
            replyError={replyError}
            replyChanges={audit.replyChanges}
            patchHistory={audit.patchHistory}
            onBack={handleBackToPaste}
            onSaveSummary={handleSaveSummary}
            onSaveItem={handleSaveItem}
            onToggleDeliverable={handleToggleDeliverable}
            onToggleLock={handleToggleLock}
            onProposeDecision={handleProposeDecision}
            onOverrideDomain={handleOverrideDomain}
            onSubmitReply={handleSubmitReply}
            onDecideChange={handleDecideChange}
          />
        ) : (
          <PasteScreen
            value={draftText}
            onChange={(nextValue) => {
              setDraftText(nextValue);
              if (apiError) setApiError(null);
            }}
            onSubmit={handleAnalyze}
            isLoading={isLoading}
            externalError={apiError}
            onStartTour={() => setTourMode("tour")}
          />
        )}
      </div>

      <TourOverlay
        key={`${audit ? "results" : "paste"}-${tourMode}`}
        steps={
          tourMode === "test_guide"
            ? audit
              ? RESULTS_TEST_GUIDE_STEPS
              : PASTE_TEST_GUIDE_STEPS
            : audit
              ? RESULTS_TOUR_STEPS
              : PASTE_TOUR_STEPS
        }
        isOpen={tourMode !== "none"}
        onClose={() => setTourMode("none")}
        onLoadSample={(text) => {
          setDraftText(text);
          setApiError(null);
        }}
        stepOffset={tourMode === "test_guide" && audit ? 4 : 0}
        totalSteps={tourMode === "test_guide" ? 10 : undefined}
      />

      <footer className="border-t-2 border-ink/15 bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-ink-muted">
          <span>BriefReady &middot; Built by VaultX</span>
          <span>Nothing is saved to your browser or logged.</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
