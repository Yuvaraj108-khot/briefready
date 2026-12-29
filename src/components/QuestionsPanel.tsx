import { useState } from "react";
import {
  assessReworkRisk,
  formatQuestionsText,
  sortQuestionsByPriority,
} from "../../shared/priority";
import { CATEGORY_LABELS, RISK_TIER_LABELS, type Item, type RiskTier } from "../../shared/schema";
import { copyToClipboard } from "../lib/clipboard";
import { StatusBadge } from "./StatusBadge";

const RISK_STYLES: Record<RiskTier, string> = {
  critical: "border-red-pen bg-[#fbe9e6] text-red-pen",
  high: "border-amber-warn bg-[#fff4d1] text-amber-warn",
  medium: "border-ink/40 bg-paper text-ink",
  low: "border-green-ok/50 bg-[#e7f3ec] text-green-ok",
};

interface QuestionsPanelProps {
  items: readonly Item[];
  onSelectItem: (itemId: string) => void;
}

export function QuestionsPanel({ items, onSelectItem }: QuestionsPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const questions = sortQuestionsByPriority(items);

  async function handleCopyOne(item: Item) {
    const text = item.question?.trim() || `Can you clarify ${item.label}?`;
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopyError(null);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1800);
    } else {
      setCopyError("Could not copy automatically. Select the text and copy manually.");
    }
  }

  async function handleCopyAll() {
    const ok = await copyToClipboard(formatQuestionsText(questions));
    if (ok) {
      setCopyError(null);
      setCopiedId("__all__");
      window.setTimeout(() => setCopiedId((cur) => (cur === "__all__" ? null : cur)), 1800);
    } else {
      setCopyError("Could not copy automatically. Select the text and copy manually.");
    }
  }

  return (
    <section aria-labelledby="questions-heading" className="space-y-4">
      <div className="paper-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="questions-heading"
              className="font-display text-xl font-bold text-ink"
            >
              Client questions
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Ordered most blocking first: done criteria, pages, features,
              deadline, content, style (missing before unclear).
            </p>
          </div>

          {questions.length > 0 && (
            <button
              type="button"
              id="copy-all-questions-btn"
              onClick={handleCopyAll}
              className="ink-btn shrink-0 bg-highlighter px-3.5 py-1.5 text-xs font-semibold text-ink"
            >
              {copiedId === "__all__" ? "Copied all" : "Copy all"}
            </button>
          )}
        </div>

        <p aria-live="polite" className="sr-only">
          {copiedId === "__all__"
            ? "Copied all questions to clipboard."
            : copiedId
              ? "Copied question to clipboard."
              : ""}
        </p>

        {copyError && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-pen">
            {copyError}
          </p>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="paper-card p-6 text-center">
          <p className="font-display text-lg font-bold text-green-ok">
            All items are confirmed
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            There are no open client questions right now. You can copy or
            download the brief.
          </p>
        </div>
      ) : (
        <ol className="space-y-3" aria-label="Prioritised client questions">
          {questions.map((item, idx) => {
            const risk = assessReworkRisk(item);
            return (
              <li
                key={item.id}
                className="rounded-[12px] border-2 border-ink bg-paper-soft p-4 shadow-[2px_2px_0_0_#1c1b22]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-paper text-xs font-bold">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    <StatusBadge status={item.status} />
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${RISK_STYLES[risk.tier]}`}
                    >
                      {RISK_TIER_LABELS[risk.tier]} risk
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyOne(item)}
                    className="rounded-md border border-ink/50 bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink hover:bg-highlighter"
                  >
                    {copiedId === item.id ? "Copied" : "Copy one"}
                  </button>
                </div>

                <p className="mt-2.5 text-sm font-medium leading-relaxed text-ink">
                  {item.question?.trim() || `Can you clarify ${item.label}?`}
                </p>

                <p className="mt-1 text-xs leading-snug text-ink-muted">
                  <strong className="text-ink">Why it matters:</strong> {risk.reason}
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <span>For: {item.label}</span>
                  {item.quote && (
                    <button
                      type="button"
                      onClick={() => onSelectItem(item.id)}
                      className="font-semibold text-ink underline hover:text-amber-warn"
                    >
                      Highlight quote
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
