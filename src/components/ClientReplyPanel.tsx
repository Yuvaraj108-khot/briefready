import { useState, type FormEvent } from "react";
import type { PatchHistoryEntry, ReplyChange } from "../../shared/priority";
import {
  DEFAULT_SAMPLE,
  SAMPLE_BAKERY_REPLY,
} from "../../shared/samples";
import { CATEGORY_LABELS, MAX_REPLY_CHARS } from "../../shared/schema";

interface ClientReplyPanelProps {
  originalText: string;
  isSubmitting: boolean;
  error: string | null;
  changes: readonly ReplyChange[];
  patchHistory: readonly PatchHistoryEntry[];
  onSubmitReply: (replyText: string) => void;
  onDecideChange: (itemId: string, decision: "accepted" | "rejected") => void;
}

const CHANGE_BADGE: Record<ReplyChange["kind"], { label: string; className: string }> = {
  confirmed: {
    label: "Resolution",
    className: "bg-[#e7f3ec] text-green-ok border-green-ok",
  },
  updated: {
    label: "Modification / Contradiction",
    className: "bg-[#fff4d1] text-amber-warn border-amber-warn",
  },
  kept_user_edit: {
    label: "Kept your edit",
    className: "bg-paper text-ink border-ink",
  },
  added: {
    label: "Addition",
    className: "bg-highlighter text-ink border-ink",
  },
};

export function ClientReplyPanel({
  originalText,
  isSubmitting,
  error,
  changes,
  patchHistory,
  onSubmitReply,
  onDecideChange,
}: ClientReplyPanelProps) {
  const [replyText, setReplyText] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const isBakerySample =
    originalText.trim().replace(/\s+/g, " ") ===
    DEFAULT_SAMPLE.text.trim().replace(/\s+/g, " ");

  const charCount = replyText.length;
  const isOverLimit = charCount > MAX_REPLY_CHARS;
  const visibleError = localError || error;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    if (!replyText.trim()) {
      setLocalError("Paste the client's reply before re-analysing.");
      return;
    }
    if (charCount > MAX_REPLY_CHARS) {
      setLocalError(
        `Keep the reply under ${MAX_REPLY_CHARS.toLocaleString()} characters.`,
      );
      return;
    }

    setLocalError(null);
    onSubmitReply(replyText.trim());
  }

  return (
    <section aria-labelledby="reply-heading" className="space-y-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="paper-card p-5"
        aria-busy={isSubmitting}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="reply-heading"
              className="font-display text-xl font-bold text-ink"
            >
              Paste client reply
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Re-analyses the original message plus this reply, closes answered
              items, and keeps your manual edits.
            </p>
          </div>

          {isBakerySample && (
            <button
              type="button"
              id="try-sample-reply-btn"
              onClick={() => {
                setReplyText(SAMPLE_BAKERY_REPLY);
                setLocalError(null);
              }}
              className="ink-btn shrink-0 bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:bg-highlighter"
            >
              Try a sample reply
            </button>
          )}
        </div>

        <label htmlFor="client-reply-input" className="sr-only">
          Client reply message
        </label>
        <textarea
          id="client-reply-input"
          rows={5}
          value={replyText}
          onChange={(event) => {
            setReplyText(event.target.value);
            if (localError) setLocalError(null);
          }}
          placeholder="Paste what the client replied (for example, launch date, assets, colours, and what done means)..."
          aria-invalid={visibleError !== null || isOverLimit}
          className={`mt-3 w-full resize-y rounded-[10px] border-2 bg-paper px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 ${
            visibleError || isOverLimit ? "border-red-pen" : "border-ink"
          }`}
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span>
            Nothing is ever sent to the client automatically.
          </span>
          <span className={isOverLimit ? "font-semibold text-red-pen" : ""}>
            {charCount.toLocaleString()} / {MAX_REPLY_CHARS.toLocaleString()}{" "}
            characters
          </span>
        </div>

        {visibleError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border-2 border-red-pen bg-[#fbe9e6] px-3.5 py-2 text-sm font-medium text-red-pen"
          >
            {visibleError}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/20 pt-4">
          <p className="max-w-sm text-xs text-ink-muted">
            Your text is sent to an AI provider for processing. Remove private
            details you don&apos;t need.
          </p>
          <button
            type="submit"
            id="reanalyze-reply-btn"
            disabled={isSubmitting}
            className="ink-btn shrink-0 bg-ink px-4 py-2 text-xs font-semibold text-paper-soft hover:bg-[#2f2d38] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? "Re-checking brief…" : "Re-analyse with reply"}
          </button>
        </div>

        <p aria-live="polite" className="sr-only">
          {isSubmitting ? "Re-analysing original request with client reply." : ""}
        </p>
      </form>

      {changes.length > 0 && (
        <section
          aria-labelledby="what-changed-heading"
          className="paper-card p-5"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h3
              id="what-changed-heading"
              className="font-display text-lg font-bold text-ink"
            >
              What changed
            </h3>
            <span className="font-note text-lg text-ink-muted">
              {changes.length} {changes.length === 1 ? "update" : "updates"}
            </span>
          </div>

          <ul className="mt-3 space-y-2.5">
            {changes.map((change) => {
              const style = CHANGE_BADGE[change.kind];
              const canReview =
                change.kind !== "kept_user_edit" &&
                (change.previousItem !== undefined || change.proposedItem !== undefined);
              const decision = change.decision ?? "accepted";
              return (
                <li
                  key={`${change.kind}-${change.itemId}`}
                  className="rounded-lg border border-ink/25 bg-paper px-3.5 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${style.className}`}
                      >
                        {change.changeLabel || style.label}
                      </span>
                      <span className="text-xs font-semibold text-ink-muted">
                        {CATEGORY_LABELS[change.category]}
                      </span>
                    </div>

                    {canReview && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onDecideChange(change.itemId, "accepted")}
                          aria-pressed={decision === "accepted"}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            decision === "accepted"
                              ? "border-green-ok bg-[#e7f3ec] text-green-ok"
                              : "border-ink/30 bg-paper-soft text-ink-muted hover:border-ink hover:text-ink"
                          }`}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => onDecideChange(change.itemId, "rejected")}
                          aria-pressed={decision === "rejected"}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            decision === "rejected"
                              ? "border-red-pen bg-[#fbe9e6] text-red-pen"
                              : "border-ink/30 bg-paper-soft text-ink-muted hover:border-ink hover:text-ink"
                          }`}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {change.label}
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-ink-muted">
                    {change.summary}
                    {decision === "rejected" && (
                      <span className="ml-1 font-semibold text-red-pen">
                        (Rejected — reverted to previous state)
                      </span>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {patchHistory.length > 0 && (
        <section
          aria-labelledby="patch-history-heading"
          className="paper-card p-5"
        >
          <h3
            id="patch-history-heading"
            className="font-display text-base font-bold text-ink"
          >
            Session patch history
          </h3>
          <ol className="mt-2.5 space-y-2 text-xs text-ink-muted">
            {patchHistory.map((entry) => (
              <li
                key={entry.id}
                className="rounded-md border border-ink/20 bg-paper px-3 py-2"
              >
                <span className="font-semibold text-ink">{entry.timestampLabel}</span>
                {" · "}
                <span>{entry.summary}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}
