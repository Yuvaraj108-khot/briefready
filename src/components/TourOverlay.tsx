import { useCallback, useEffect, useState } from "react";

export interface TourStep {
  selector: string;
  title: string;
  body: string;
  sampleInput?: string;
  expectedResult?: string;
}

interface TourOverlayProps {
  steps: readonly TourStep[];
  isOpen: boolean;
  onClose: () => void;
  onLoadSample?: (text: string) => void;
  /** Optional offset so contextual multi-screen tours display e.g. "Step 5 of 10". */
  stepOffset?: number;
  totalSteps?: number;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PADDING = 6;
const TOOLTIP_WIDTH = 310;
const TOOLTIP_GAP = 14;

/**
 * Light editorial spotlight walkthrough tour (zero external dependencies).
 * Uses a soft translucent paper veil — never a dark/black overlay.
 */
export function TourOverlay({
  steps,
  isOpen,
  onClose,
  onLoadSample,
  stepOffset = 0,
  totalSteps,
}: TourOverlayProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [loadedIndex, setLoadedIndex] = useState<number | null>(null);

  const safeIndex = stepIndex < steps.length ? stepIndex : 0;
  const activeStep = steps[safeIndex];
  const displayStepNumber = stepOffset + safeIndex + 1;
  const displayTotalSteps = totalSteps ?? steps.length;

  const measureTarget = useCallback(() => {
    if (!isOpen || !activeStep) {
      return;
    }
    const el = document.querySelector<HTMLElement>(activeStep.selector);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({
      top: r.top - PADDING,
      left: r.left - PADDING,
      width: r.width + PADDING * 2,
      height: r.height + PADDING * 2,
    });
  }, [activeStep, isOpen]);

  useEffect(() => {
    if (!isOpen || !activeStep) return;

    const el = document.querySelector<HTMLElement>(activeStep.selector);
    if (el) {
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "center",
      });
    }

    const immediateTimer = window.setTimeout(measureTarget, 0);
    const settleTimer = window.setTimeout(measureTarget, 240);

    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);
    return () => {
      window.clearTimeout(immediateTimer);
      window.clearTimeout(settleTimer);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [activeStep, isOpen, measureTarget]);

  const handleClose = useCallback(() => {
    setStepIndex(0);
    setLoadedIndex(null);
    setRect(null);
    onClose();
  }, [onClose]);

  const handleNext = useCallback(() => {
    if (safeIndex < steps.length - 1) {
      setStepIndex(safeIndex + 1);
      setLoadedIndex(null);
    } else {
      handleClose();
    }
  }, [handleClose, safeIndex, steps.length]);

  const handleBack = useCallback(() => {
    if (safeIndex > 0) {
      setStepIndex(safeIndex - 1);
      setLoadedIndex(null);
    }
  }, [safeIndex]);

  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        handleBack();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleBack, handleClose, handleNext, isOpen]);

  if (!isOpen || !activeStep) return null;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;

  const maxCardWidth = Math.min(TOOLTIP_WIDTH, vw - 24);
  let tooltipTop = Math.max(16, vh / 2 - 110);
  let tooltipLeft = Math.max(12, (vw - maxCardWidth) / 2);

  if (rect) {
    const spaceBelow = vh - (rect.top + rect.height);
    const estimatedHeight = activeStep.sampleInput || activeStep.expectedResult ? 250 : 190;
    if (spaceBelow >= estimatedHeight + TOOLTIP_GAP || rect.top < estimatedHeight) {
      tooltipTop = Math.min(
        vh - estimatedHeight - 12,
        Math.max(12, rect.top + rect.height + TOOLTIP_GAP),
      );
    } else {
      tooltipTop = Math.max(12, rect.top - estimatedHeight - TOOLTIP_GAP);
    }
    tooltipLeft = Math.min(
      Math.max(12, rect.left),
      vw - maxCardWidth - 12,
    );
  }

  const isFirst = safeIndex === 0;
  const isLast = safeIndex === steps.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-step-title"
      aria-live="polite"
      className="fixed inset-0 z-50"
    >
      {/* Soft paper veil with a real transparent cutout over the active element */}
      {rect ? (
        <>
          <div
            className="fixed inset-0 bg-transparent"
            onClick={handleClose}
            aria-hidden="true"
          />
          <div
            aria-hidden="true"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              boxShadow:
                "0 0 0 5px #ffd84d, 0 0 0 7px #1c1b22, 0 0 0 9999px rgba(244, 239, 227, 0.82)",
            }}
            className="pointer-events-none fixed z-50 rounded-[12px] border-2 border-ink bg-transparent transition-all duration-150"
          />
        </>
      ) : (
        <div
          className="fixed inset-0 bg-[#f4efe3]/82"
          onClick={handleClose}
          aria-hidden="true"
        />
      )}

      {/* Miniature paper-card tooltip */}
      <div
        style={{
          top: tooltipTop,
          left: tooltipLeft,
          width: maxCardWidth,
        }}
        className="paper-card fixed z-50 max-h-[calc(100vh-24px)] overflow-y-auto p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-note text-lg font-semibold leading-none text-ink-muted">
            Step {displayStepNumber} of {displayTotalSteps}
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="text-xs font-semibold text-ink-muted underline hover:text-ink"
          >
            Skip tour
          </button>
        </div>

        <h2
          id="tour-step-title"
          className="mt-1.5 font-display text-lg font-bold text-ink"
        >
          {activeStep.title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          {activeStep.body}
        </p>

        {activeStep.expectedResult && (
          <p className="mt-2.5 rounded-md border border-ink/20 bg-paper px-2.5 py-1.5 text-xs leading-snug text-ink">
            <strong className="font-semibold text-green-ok">Expected:</strong>{" "}
            {activeStep.expectedResult}
          </p>
        )}

        {activeStep.sampleInput && onLoadSample && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                onLoadSample(activeStep.sampleInput!);
                setLoadedIndex(safeIndex);
              }}
              className="ink-btn w-full bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:bg-highlighter"
            >
              {loadedIndex === safeIndex ? "Loaded test into box" : "Load this test"}
            </button>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBack}
            disabled={isFirst}
            className="rounded-lg border-2 border-ink/40 bg-paper px-3 py-1 text-xs font-semibold text-ink hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Back
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="ink-btn bg-highlighter px-3.5 py-1 text-xs font-semibold text-ink"
          >
            {isLast ? "Done" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
