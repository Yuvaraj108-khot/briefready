import { useState, type FormEvent } from "react";
import { assessReworkRisk } from "../../shared/priority";
import {
  CATEGORY_LABELS,
  RISK_TIER_LABELS,
  STATUSES,
  STATUS_LABELS,
  TO_BE_CONFIRMED,
  type Item,
  type RiskTier,
  type Status,
} from "../../shared/schema";
import { DecisionCard } from "./DecisionCard";
import { StatusBadge } from "./StatusBadge";

interface ItemCardProps {
  item: Item;
  index: number;
  isActive: boolean;
  isMuted: boolean;
  isEdited: boolean;
  isChecked: boolean;
  onSelect: () => void;
  onToggleChecked: () => void;
  onToggleLock: () => void;
  onProposeDecision: (itemId: string, proposedChoice: string | null) => void;
  onSaveEdit: (updated: Item) => void;
}

const RISK_PILL_STYLES: Record<RiskTier, string> = {
  critical: "border-red-pen bg-[#fbe9e6] text-red-pen",
  high: "border-amber-warn bg-[#fff4d1] text-amber-warn",
  medium: "border-ink/40 bg-paper text-ink",
  low: "border-green-ok/40 bg-[#e7f3ec] text-green-ok",
};

export function ItemCard({
  item,
  index,
  isActive,
  isMuted,
  isEdited,
  isChecked,
  onSelect,
  onToggleChecked,
  onToggleLock,
  onProposeDecision,
  onSaveEdit,
}: ItemCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(item.label);
  const [status, setStatus] = useState<Status>(item.status);
  const [value, setValue] = useState(item.value);
  const [question, setQuestion] = useState(item.question ?? "");
  const risk = assessReworkRisk(item);

  function openEditor() {
    setLabel(item.label);
    setStatus(item.status);
    setValue(item.value);
    setQuestion(item.question ?? "");
    setIsEditing(true);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanedLabel = label.trim() || item.label;
    const cleanedValue =
      status === "confirmed"
        ? value.trim() || TO_BE_CONFIRMED
        : TO_BE_CONFIRMED;
    const cleanedQuestion =
      status === "confirmed" ? null : question.trim() || null;

    onSaveEdit({
      ...item,
      label: cleanedLabel,
      status,
      value: cleanedValue,
      question: cleanedQuestion,
    });
    setIsEditing(false);
  }

  return (
    <li
      id={`item-card-${item.id}`}
      style={{ animationDelay: `${Math.min(index * 45, 270)}ms` }}
      className="card-arrive"
    >
      <article
        className={`rounded-[12px] border-2 border-ink bg-paper-soft transition-shadow ${
          isActive
            ? "shadow-[4px_4px_0_0_#1c1b22] ring-2 ring-highlighter"
            : "shadow-[2px_2px_0_0_#1c1b22]"
        } ${isMuted && !isEditing ? "opacity-85" : "opacity-100"}`}
      >
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={onToggleChecked}
                  aria-label={`Mark "${item.label}" deliverable as done`}
                  className="h-4 w-4 rounded border-2 border-ink accent-[#1b6b45]"
                />
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {CATEGORY_LABELS[item.category]}
                </span>
              </label>

              {isEdited && (
                <span className="rounded-full border border-ink bg-paper px-2 py-0.5 font-note text-sm font-semibold leading-none text-ink">
                  Edited by you
                </span>
              )}

              {item.locked && (
                <span className="rounded-full border border-ink bg-highlighter px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink">
                  Locked
                </span>
              )}

              {item.status !== "confirmed" && (
                <span
                  title={risk.reason}
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${RISK_PILL_STYLES[risk.tier]}`}
                >
                  {RISK_TIER_LABELS[risk.tier]} risk
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <StatusBadge status={item.status} />
              <button
                type="button"
                onClick={onToggleLock}
                aria-pressed={Boolean(item.locked)}
                aria-label={item.locked ? `Unlock ${item.label}` : `Lock ${item.label} from reply overwrites`}
                title={item.locked ? "Locked from incoming replies" : "Lock this item from reply overwrites"}
                className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                  item.locked
                    ? "border-ink bg-highlighter text-ink"
                    : "border-ink/40 bg-paper text-ink-muted hover:border-ink hover:text-ink"
                }`}
              >
                {item.locked ? "Unlock" : "Lock"}
              </button>
              {!isEditing && (
                <button
                  type="button"
                  onClick={openEditor}
                  aria-label={`Edit ${item.label}`}
                  className="rounded-md border border-ink/40 bg-paper px-2 py-0.5 text-xs font-semibold text-ink hover:border-ink hover:bg-highlighter"
                >
                  Edit
                </button>
              )}
            </div>
          </div>

          {!isEditing ? (
            <button
              type="button"
              onClick={onSelect}
              aria-pressed={isActive}
              className="mt-2.5 block w-full rounded-md text-left"
            >
              <h3
                className={`font-display text-lg font-semibold text-ink ${
                  isChecked ? "line-through opacity-65" : ""
                }`}
              >
                {item.label}
              </h3>

              <p
                className={`mt-1 text-sm font-medium ${
                  item.status === "confirmed"
                    ? "text-ink"
                    : "italic text-ink-muted"
                }`}
              >
                {item.value}
              </p>

              <div className="mt-3 border-t border-ink/15 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  Quote from message
                </p>
                {item.quote ? (
                  <blockquote
                    className={`mt-1 rounded-md px-2.5 py-1.5 text-sm leading-snug text-ink ${
                      isActive
                        ? "bg-highlighter"
                        : item.status === "confirmed"
                          ? "bg-[rgba(27,107,69,0.12)]"
                          : "bg-[rgba(255,216,77,0.38)]"
                    }`}
                  >
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                ) : (
                  <p className="mt-1 text-sm text-ink-muted">
                    No quote found &mdash; not stated in the message.
                  </p>
                )}
              </div>

              {item.reviewFlags && item.reviewFlags.length > 0 && (
                <div className="mt-3 rounded-md border border-red-pen bg-[#fbe9e6] px-3 py-2 text-xs text-red-pen">
                  <strong className="uppercase tracking-wide">Needs human review:</strong>{" "}
                  {item.reviewFlags.includes("negation_reversal")
                    ? "Possible negation/exclusion reversal detected in the quote context."
                    : "Possible over-reach beyond what the client quote supports."}
                </div>
              )}

              {item.question && (
                <div className="mt-3 rounded-md border border-ink/20 bg-paper px-3 py-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-pen">
                    Ask the client
                  </p>
                  <p className="mt-0.5 text-sm leading-snug text-ink">
                    {item.question}
                  </p>
                </div>
              )}
            </button>
          ) : (
            <form onSubmit={handleSave} className="mt-3 space-y-3 border-t border-ink/15 pt-3">
              <div>
                <label
                  htmlFor={`edit-label-${item.id}`}
                  className="block text-xs font-semibold uppercase tracking-wide text-ink-muted"
                >
                  Item title
                </label>
                <input
                  id={`edit-label-${item.id}`}
                  type="text"
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  className="mt-1 w-full rounded-lg border-2 border-ink bg-paper px-3 py-1.5 text-sm text-ink"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`edit-status-${item.id}`}
                    className="block text-xs font-semibold uppercase tracking-wide text-ink-muted"
                  >
                    Status
                  </label>
                  <select
                    id={`edit-status-${item.id}`}
                    value={status}
                    onChange={(event) => {
                      const nextStatus = event.target.value as Status;
                      setStatus(nextStatus);
                      if (nextStatus !== "confirmed") {
                        setValue(TO_BE_CONFIRMED);
                      } else if (value === TO_BE_CONFIRMED) {
                        setValue("");
                      }
                    }}
                    className="mt-1 w-full rounded-lg border-2 border-ink bg-paper px-3 py-1.5 text-sm text-ink"
                  >
                    {STATUSES.map((option) => (
                      <option key={option} value={option}>
                        {STATUS_LABELS[option]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`edit-value-${item.id}`}
                    className="block text-xs font-semibold uppercase tracking-wide text-ink-muted"
                  >
                    Agreed detail
                  </label>
                  <input
                    id={`edit-value-${item.id}`}
                    type="text"
                    value={status === "confirmed" ? value : TO_BE_CONFIRMED}
                    disabled={status !== "confirmed"}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder="State the confirmed detail"
                    className="mt-1 w-full rounded-lg border-2 border-ink bg-paper px-3 py-1.5 text-sm text-ink disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>

              {status !== "confirmed" && (
                <div>
                  <label
                    htmlFor={`edit-question-${item.id}`}
                    className="block text-xs font-semibold uppercase tracking-wide text-ink-muted"
                  >
                    Question for client
                  </label>
                  <textarea
                    id={`edit-question-${item.id}`}
                    rows={2}
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    className="mt-1 w-full rounded-lg border-2 border-ink bg-paper px-3 py-1.5 text-sm text-ink"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="ink-btn bg-ink px-3.5 py-1.5 text-xs font-semibold text-paper-soft"
                >
                  Save edit
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-lg border-2 border-ink/40 bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-ink"
                >
                  Cancel
                </button>
                <span className="font-note text-base text-ink-muted">
                  Saved changes show &ldquo;Edited by you&rdquo;.
                </span>
              </div>
            </form>
          )}

          {!isEditing && item.status === "unclear" && (
            <DecisionCard item={item} onPropose={onProposeDecision} />
          )}
        </div>
      </article>
    </li>
  );
}
