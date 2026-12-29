import { useState, type FormEvent } from "react";
import { getDecisionOptions } from "../../shared/priority";
import type { Item } from "../../shared/schema";

interface DecisionCardProps {
  item: Item;
  onPropose: (itemId: string, proposedChoice: string | null) => void;
}

/**
 * Lightweight inline Decision Card for ambiguous `unclear` items.
 * Selections are strictly saved as `Proposed` — never auto-promoted
 * to `Confirmed` until the client confirms in a reply.
 */
export function DecisionCard({ item, onPropose }: DecisionCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string>(
    item.proposedChoice ?? "",
  );
  const [customText, setCustomText] = useState("");
  const [showCustom, setShowCustom] = useState(false);

  const preset = getDecisionOptions(item);

  function handleApplyOption(option: string) {
    setSelectedOption(option);
    setShowCustom(false);
    onPropose(item.id, option);
    setIsOpen(false);
  }

  function handleCustomSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = customText.trim();
    if (!cleaned) return;
    setSelectedOption(cleaned);
    onPropose(item.id, cleaned);
    setIsOpen(false);
  }

  function handleDecideLater() {
    setSelectedOption("");
    setShowCustom(false);
    onPropose(item.id, null);
    setIsOpen(false);
  }

  return (
    <div className="mt-3 rounded-lg border-2 border-dashed border-ink/40 bg-paper px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-note text-base font-semibold text-ink">
            Decision card
          </span>
          {item.proposedChoice && (
            <span className="rounded-full border border-ink bg-highlighter px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink">
              Proposed
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="rounded-md border border-ink/50 bg-paper-soft px-2.5 py-0.5 text-xs font-semibold text-ink hover:border-ink hover:bg-highlighter"
        >
          {isOpen ? "Hide options" : item.proposedChoice ? "Change proposal" : "Resolve ambiguity"}
        </button>
      </div>

      {item.proposedChoice && !isOpen && (
        <p className="mt-1.5 text-xs leading-snug text-ink">
          <strong>Proposed:</strong> {item.proposedChoice}{" "}
          <span className="text-ink-muted">
            (awaiting client confirmation — not counted as Confirmed)
          </span>
        </p>
      )}

      {isOpen && (
        <div className="mt-2.5 space-y-2 border-t border-ink/15 pt-2.5">
          <p className="text-xs font-medium text-ink-muted">{preset.prompt}</p>

          <div className="space-y-1.5">
            {preset.options.map((option) => {
              const isSelected = selectedOption === option && !showCustom;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleApplyOption(option)}
                  className={`block w-full rounded-lg border-2 px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                    isSelected
                      ? "border-ink bg-highlighter text-ink"
                      : "border-ink/40 bg-paper-soft text-ink hover:border-ink hover:bg-[#fff4d1]"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowCustom((prev) => !prev)}
              className="rounded-md border border-ink/50 bg-paper-soft px-2.5 py-1 text-xs font-semibold text-ink hover:border-ink hover:bg-highlighter"
            >
              Something else
            </button>
            <button
              type="button"
              onClick={handleDecideLater}
              className="rounded-md border border-ink/30 bg-transparent px-2.5 py-1 text-xs font-semibold text-ink-muted hover:border-ink hover:text-ink"
            >
              Decide later
            </button>
          </div>

          {showCustom && (
            <form onSubmit={handleCustomSubmit} className="flex gap-2 pt-1">
              <label htmlFor={`decision-custom-${item.id}`} className="sr-only">
                Custom proposed option
              </label>
              <input
                id={`decision-custom-${item.id}`}
                type="text"
                value={customText}
                onChange={(event) => setCustomText(event.target.value)}
                placeholder="Write a concrete option to propose..."
                className="flex-1 rounded-lg border-2 border-ink bg-paper-soft px-2.5 py-1 text-xs text-ink"
              />
              <button
                type="submit"
                className="ink-btn bg-ink px-3 py-1 text-xs font-semibold text-paper-soft"
              >
                Propose
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
