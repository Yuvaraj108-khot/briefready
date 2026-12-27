import { useState } from "react";
import { mergeReplyResult, type ReplyChange } from "../shared/priority";
import { SAMPLE_REQUESTS } from "../shared/samples";
import type { Item } from "../shared/schema";
import { Header } from "./components/Header";
import { PasteScreen } from "./components/PasteScreen";
import { ResultsScreen } from "./components/ResultsScreen";
import { analyzeRequest } from "./lib/analyzeClient";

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
  isDemo: boolean;
  sampleTitle: string | null;
  replyChanges: ReplyChange[];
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
        isDemo: response.isDemo,
        sampleTitle: findMatchingSampleTitle(text),
        replyChanges: [],
      });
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
          isDemo: response.isDemo,
          replyChanges: changes,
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
        isDemo={audit?.isDemo ?? false}
        onResetHome={audit ? handleBackToPaste : undefined}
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
            isDemo={audit.isDemo}
            sampleTitle={audit.sampleTitle}
            isReanalyzing={isReanalyzing}
            replyError={replyError}
            replyChanges={audit.replyChanges}
            onBack={handleBackToPaste}
            onSaveSummary={handleSaveSummary}
            onSaveItem={handleSaveItem}
            onToggleDeliverable={handleToggleDeliverable}
            onSubmitReply={handleSubmitReply}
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
          />
        )}
      </div>

      <footer className="border-t-2 border-ink/15 bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-ink-muted">
          <span>BriefReady &middot; Built by VaultX</span>
          <span>
            Nothing is saved to your browser or logged.
            {audit?.isDemo ? " Showing Demo data." : ""}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
