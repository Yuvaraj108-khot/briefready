import { useMemo, useState, type FormEvent } from "react";
import {
  formatBriefMarkdown,
  sortQuestionsByPriority,
  type ReplyChange,
} from "../../shared/priority";
import type { Item } from "../../shared/schema";
import { copyToClipboard, downloadMarkdownFile } from "../lib/clipboard";
import { buildHighlightedSegments } from "../lib/highlight";
import { ClientReplyPanel } from "./ClientReplyPanel";
import { ItemCard } from "./ItemCard";
import { QuestionsPanel } from "./QuestionsPanel";
import { ReadinessBar } from "./ReadinessBar";

type RightTab = "brief" | "questions" | "reply";

interface ResultsScreenProps {
  originalText: string;
  replyText: string | null;
  summary: string;
  summaryEdited: boolean;
  items: readonly Item[];
  editedIds: ReadonlySet<string>;
  checkedDeliverableIds: ReadonlySet<string>;
  warnings: readonly string[];
  nonProject: boolean;
  isDemo: boolean;
  sampleTitle: string | null;
  isReanalyzing: boolean;
  replyError: string | null;
  replyChanges: readonly ReplyChange[];
  onBack: () => void;
  onSaveSummary: (nextSummary: string) => void;
  onSaveItem: (updatedItem: Item) => void;
  onToggleDeliverable: (itemId: string) => void;
  onSubmitReply: (replyText: string) => void;
}

export function ResultsScreen({
  originalText,
  replyText,
  summary,
  summaryEdited,
  items,
  editedIds,
  checkedDeliverableIds,
  warnings,
  nonProject,
  isDemo,
  sampleTitle,
  isReanalyzing,
  replyError,
  replyChanges,
  onBack,
  onSaveSummary,
  onSaveItem,
  onToggleDeliverable,
  onSubmitReply,
}: ResultsScreenProps) {
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<RightTab>("brief");
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState(summary);
  const [briefCopied, setBriefCopied] = useState(false);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const itemsById = useMemo(() => {
    const map = new Map<string, Item>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const originalSegments = useMemo(
    () => buildHighlightedSegments(originalText, items, activeItemId),
    [originalText, items, activeItemId],
  );

  const replySegments = useMemo(
    () =>
      replyText ? buildHighlightedSegments(replyText, items, activeItemId) : [],
    [replyText, items, activeItemId],
  );

  const openQuestionsCount = useMemo(
    () => sortQuestionsByPriority(items).length,
    [items],
  );

  function scrollToElement(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function handleSelectFromQuote(itemId: string) {
    const nextId = activeItemId === itemId ? null : itemId;
    setActiveItemId(nextId);
    if (nextId) {
      setActiveTab("brief");
      window.setTimeout(() => scrollToElement(`item-card-${nextId}`), 60);
    }
  }

  function handleSelectFromCard(itemId: string) {
    const nextId = activeItemId === itemId ? null : itemId;
    setActiveItemId(nextId);
    if (nextId) {
      window.setTimeout(() => {
        const quoteEl = document.querySelector<HTMLElement>(
          `[data-quote-item="${CSS.escape(nextId)}"]`,
        );
        quoteEl?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 40);
    }
  }

  function handleJumpToQuote(itemId: string) {
    setActiveItemId(itemId);
    window.setTimeout(() => {
      const quoteEl = document.querySelector<HTMLElement>(
        `[data-quote-item="${CSS.escape(itemId)}"]`,
      );
      quoteEl?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 40);
  }

  function handleSaveSummaryForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = summaryDraft.trim();
    if (!cleaned) return;
    onSaveSummary(cleaned);
    setIsEditingSummary(false);
  }

  function buildMarkdown(): string {
    return formatBriefMarkdown({
      summary,
      items,
      editedIds,
      summaryEdited,
      checkedDeliverableIds,
      isDemo,
    });
  }

  async function handleCopyBrief() {
    const ok = await copyToClipboard(buildMarkdown());
    if (ok) {
      setBriefCopied(true);
      setExportNote("Brief copied as Markdown.");
      window.setTimeout(() => {
        setBriefCopied(false);
        setExportNote(null);
      }, 2200);
    } else {
      setExportNote("Copy failed. Try Download as Markdown instead.");
    }
  }

  function handleDownloadMarkdown() {
    const slug = (sampleTitle || "project")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    downloadMarkdownFile(`briefready-${slug || "project"}.md`, buildMarkdown());
    setExportNote("Downloaded brief Markdown file.");
    window.setTimeout(() => setExportNote(null), 2200);
  }

  function renderHighlightedText(segments: ReturnType<typeof buildHighlightedSegments>) {
    return segments.map((segment, index) => {
      if (!segment.itemId) {
        return <span key={`plain-${index}`}>{segment.text}</span>;
      }
      const linkedItem = itemsById.get(segment.itemId);
      if (!linkedItem) {
        return <span key={`plain-${index}`}>{segment.text}</span>;
      }

      const isActive = linkedItem.id === activeItemId;
      const statusClass = isActive
        ? "quote-mark-active"
        : linkedItem.status === "confirmed"
          ? "quote-mark-confirmed"
          : "quote-mark-unclear";

      return (
        <button
          key={`${linkedItem.id}-${index}`}
          type="button"
          data-quote-item={linkedItem.id}
          onClick={() => handleSelectFromQuote(linkedItem.id)}
          aria-pressed={isActive}
          aria-label={`Highlight quote for ${linkedItem.label} (${linkedItem.status})`}
          className={`quote-mark ${statusClass}`}
        >
          {segment.text}
        </button>
      );
    });
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl px-5 py-7 sm:py-9">
      {/* Top action strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            id="back-to-paste-btn"
            onClick={onBack}
            className="ink-btn bg-paper-soft px-3.5 py-1.5 text-sm font-semibold text-ink hover:bg-highlighter"
          >
            &larr; Edit message
          </button>

          {sampleTitle && (
            <span className="text-sm font-medium text-ink-muted">
              Sample: <strong className="text-ink">{sampleTitle}</strong>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="copy-brief-btn"
            onClick={handleCopyBrief}
            className="ink-btn bg-paper-soft px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-highlighter"
          >
            {briefCopied ? "Copied brief" : "Copy brief"}
          </button>
          <button
            type="button"
            id="download-md-btn"
            onClick={handleDownloadMarkdown}
            className="ink-btn bg-ink px-3.5 py-1.5 text-xs font-semibold text-paper-soft hover:bg-[#2f2d38]"
          >
            Download as Markdown
          </button>
        </div>
      </div>

      {exportNote && (
        <p aria-live="polite" className="mt-2 text-right text-xs font-medium text-green-ok">
          {exportNote}
        </p>
      )}

      {/* Readiness indicator */}
      <div className="mt-5">
        <ReadinessBar items={items} />
      </div>

      {/* Verifier or non-project notices */}
      {(nonProject || warnings.length > 0) && (
        <div
          role="status"
          className={`mt-4 rounded-[10px] border-2 px-4 py-3 text-sm leading-relaxed text-ink ${
            nonProject
              ? "border-red-pen bg-[#fbe9e6]"
              : "border-ink bg-[#fff4d1]"
          }`}
        >
          <p className="font-semibold">
            {nonProject ? "Check this message" : "Verification notes"}
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs sm:text-sm">
            {warnings.map((warning, i) => (
              <li key={i}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Two-pane audit layout (stacks on phones) */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        {/* Left pane: marked-up original message (+ client reply) */}
        <section
          aria-labelledby="original-message-heading"
          className="paper-card p-5 sm:p-6 lg:sticky lg:top-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink/20 pb-3">
            <h1
              id="original-message-heading"
              className="font-display text-xl font-bold text-ink"
            >
              Original message
            </h1>
            <span className="font-note text-lg text-ink-muted">
              Click a highlight or an item
            </span>
          </div>

          <p className="mt-4 whitespace-pre-wrap text-base leading-[1.8] text-ink">
            {renderHighlightedText(originalSegments)}
          </p>

          {replyText && (
            <div className="mt-5 border-t-2 border-dashed border-ink/30 pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-bold text-ink">
                  Client reply
                </h2>
                <span className="font-note text-base text-green-ok">
                  Merged into brief
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-base leading-[1.8] text-ink">
                {renderHighlightedText(replySegments)}
              </p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink/20 pt-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-4 rounded-sm bg-[rgba(27,107,69,0.2)] ring-1 ring-green-ok/60"
              />
              Confirmed quote
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-4 rounded-sm bg-[rgba(255,216,77,0.65)] ring-1 ring-amber-warn/60"
              />
              Unclear quote
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-4 rounded-sm bg-highlighter ring-2 ring-ink"
              />
              Selected
            </span>
          </div>
        </section>

        {/* Right pane: tabbed brief editor, questions, and client reply */}
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label="Brief workspace sections"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              id="tab-brief"
              aria-selected={activeTab === "brief"}
              aria-controls="panel-brief"
              onClick={() => setActiveTab("brief")}
              className={`ink-btn px-3.5 py-2 text-xs font-semibold sm:text-sm ${
                activeTab === "brief"
                  ? "bg-highlighter text-ink"
                  : "bg-paper-soft text-ink-muted hover:text-ink"
              }`}
            >
              Audit &amp; Brief
            </button>
            <button
              type="button"
              role="tab"
              id="tab-questions"
              aria-selected={activeTab === "questions"}
              aria-controls="panel-questions"
              onClick={() => setActiveTab("questions")}
              className={`ink-btn px-3.5 py-2 text-xs font-semibold sm:text-sm ${
                activeTab === "questions"
                  ? "bg-highlighter text-ink"
                  : "bg-paper-soft text-ink-muted hover:text-ink"
              }`}
            >
              Questions ({openQuestionsCount})
            </button>
            <button
              type="button"
              role="tab"
              id="tab-reply"
              aria-selected={activeTab === "reply"}
              aria-controls="panel-reply"
              onClick={() => setActiveTab("reply")}
              className={`ink-btn px-3.5 py-2 text-xs font-semibold sm:text-sm ${
                activeTab === "reply"
                  ? "bg-highlighter text-ink"
                  : "bg-paper-soft text-ink-muted hover:text-ink"
              }`}
            >
              Paste client reply
            </button>
          </div>

          {activeTab === "brief" && (
            <section
              id="panel-brief"
              role="tabpanel"
              aria-labelledby="tab-brief"
              className="space-y-4"
            >
              {/* Editable draft summary */}
              <div className="paper-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-bold text-ink">
                      Draft brief summary
                    </h2>
                    {summaryEdited && (
                      <span className="rounded-full border border-ink bg-paper px-2 py-0.5 font-note text-sm font-semibold leading-none text-ink">
                        Edited by you
                      </span>
                    )}
                  </div>
                  {!isEditingSummary && (
                    <button
                      type="button"
                      onClick={() => {
                        setSummaryDraft(summary);
                        setIsEditingSummary(true);
                      }}
                      className="rounded-md border border-ink/40 bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink hover:bg-highlighter"
                    >
                      Edit
                    </button>
                  )}
                </div>

                {!isEditingSummary ? (
                  <p className="mt-2.5 text-sm leading-relaxed text-ink">
                    {summary}
                  </p>
                ) : (
                  <form onSubmit={handleSaveSummaryForm} className="mt-3 space-y-3">
                    <label htmlFor="edit-summary-textarea" className="sr-only">
                      Edit draft brief summary
                    </label>
                    <textarea
                      id="edit-summary-textarea"
                      rows={3}
                      value={summaryDraft}
                      onChange={(event) => setSummaryDraft(event.target.value)}
                      className="w-full rounded-lg border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="ink-btn bg-ink px-3.5 py-1.5 text-xs font-semibold text-paper-soft"
                      >
                        Save summary
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingSummary(false)}
                        className="rounded-lg border-2 border-ink/40 bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <p className="mt-3 text-xs text-ink-muted">
                  Built from confirmed facts only. Use checkboxes below to track
                  deliverables.
                  {replyText && editedIds.size > 0 && !summaryEdited && (
                    <span className="mt-1 block font-medium text-amber-warn">
                      Summary refreshed from reply &mdash; check wording against
                      items marked &ldquo;Edited by you&rdquo;.
                    </span>
                  )}
                </p>
              </div>

              {/* Editable brief & deliverables checklist */}
              <ul className="space-y-3" aria-label="Deliverables and brief items">
                {items.map((item, index) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    index={index}
                    isActive={item.id === activeItemId}
                    isMuted={activeItemId !== null && item.id !== activeItemId}
                    isEdited={editedIds.has(item.id)}
                    isChecked={checkedDeliverableIds.has(item.id)}
                    onSelect={() => handleSelectFromCard(item.id)}
                    onToggleChecked={() => onToggleDeliverable(item.id)}
                    onSaveEdit={onSaveItem}
                  />
                ))}
              </ul>
            </section>
          )}

          {activeTab === "questions" && (
            <div
              id="panel-questions"
              role="tabpanel"
              aria-labelledby="tab-questions"
            >
              <QuestionsPanel items={items} onSelectItem={handleJumpToQuote} />
            </div>
          )}

          {activeTab === "reply" && (
            <div
              id="panel-reply"
              role="tabpanel"
              aria-labelledby="tab-reply"
            >
              <ClientReplyPanel
                originalText={originalText}
                isDemo={isDemo}
                isSubmitting={isReanalyzing}
                error={replyError}
                changes={replyChanges}
                onSubmitReply={onSubmitReply}
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
