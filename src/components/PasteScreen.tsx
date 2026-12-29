import { useState, type FormEvent } from "react";
import { DEFAULT_SAMPLE, SAMPLE_REQUESTS } from "../../shared/samples";
import { MAX_INPUT_CHARS, MIN_INPUT_CHARS } from "../../shared/schema";
import { StatusBadge } from "./StatusBadge";

interface PasteScreenProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: (text: string) => void;
  isLoading: boolean;
  externalError?: string | null;
  onStartTour?: () => void;
}

export function PasteScreen({
  value,
  onChange,
  onSubmit,
  isLoading,
  externalError = null,
  onStartTour,
}: PasteScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const visibleError = error || externalError;

  const selectedSampleId =
    SAMPLE_REQUESTS.find((entry) => entry.text.trim() === value.trim())?.id ??
    "";

  const charCount = value.length;
  const trimmedLength = value.trim().length;
  const isOverLimit = charCount > MAX_INPUT_CHARS;

  function loadSampleById(sampleId: string) {
    const sample = SAMPLE_REQUESTS.find((entry) => entry.id === sampleId);
    if (!sample) return;
    onChange(sample.text);
    setError(null);
  }

  function handleTryDefaultSample() {
    loadSampleById(DEFAULT_SAMPLE.id);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    if (trimmedLength === 0) {
      setError("Paste a client message first, or use Try a sample.");
      return;
    }

    if (charCount > MAX_INPUT_CHARS) {
      setError(
        `This message is ${charCount.toLocaleString()} characters. Please trim it to ${MAX_INPUT_CHARS.toLocaleString()} characters or fewer.`,
      );
      return;
    }

    if (trimmedLength < MIN_INPUT_CHARS) {
      setError(
        `That message looks very short (${trimmedLength} characters). Paste a fuller client request with at least ${MIN_INPUT_CHARS} characters.`,
      );
      return;
    }

    setError(null);
    onSubmit(value);
  }

  return (
    <main id="main-content" className="mx-auto max-w-4xl px-5 py-7 sm:py-10">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-[2.85rem]">
          Turn a vague client message into an{" "}
          <span className="ink-mark ink-mark-animate">honest</span> brief.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted sm:text-lg">
          Paste an email, DM, or chat note. BriefReady separates what the client
          actually said from what still needs confirming—never guessing.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="paper-card mt-6 p-5 sm:p-6"
        aria-busy={isLoading}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="client-request-input"
            className="font-display text-lg font-semibold text-ink"
          >
            Client request
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {onStartTour && (
              <button
                type="button"
                id="paste-tour-chip"
                onClick={onStartTour}
                disabled={isLoading}
                className="rounded-full border border-ink bg-highlighter px-3 py-1 text-xs font-semibold text-ink hover:brightness-95 disabled:opacity-60"
              >
                Take a quick tour
              </button>
            )}

            <button
              type="button"
              id="try-sample-btn"
              data-tour="sample-btn"
              onClick={handleTryDefaultSample}
              disabled={isLoading}
              className="ink-btn bg-paper px-3.5 py-1.5 text-sm font-semibold text-ink hover:bg-highlighter disabled:cursor-not-allowed disabled:opacity-60"
            >
              Try a sample
            </button>

            <label htmlFor="sample-picker" className="sr-only">
              Choose one of the 10 sample requests
            </label>
            <select
              id="sample-picker"
              data-tour="sample-picker"
              value={selectedSampleId}
              disabled={isLoading}
              onChange={(event) => {
                if (event.target.value) {
                  loadSampleById(event.target.value);
                }
              }}
              className="rounded-[10px] border-2 border-ink bg-paper px-3 py-1.5 text-sm font-medium text-ink disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">More samples ({SAMPLE_REQUESTS.length})…</option>
              {SAMPLE_REQUESTS.map((sample) => (
                <option key={sample.id} value={sample.id}>
                  {sample.title} ({sample.channel})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3">
          <textarea
            id="client-request-input"
            data-tour="textarea"
            name="clientRequest"
            rows={5}
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
              if (error) setError(null);
            }}
            placeholder="Example: Hi! We need a modern website for our bakery, with our menu and a contact form. Need it ASAP."
            aria-invalid={visibleError !== null || isOverLimit}
            aria-describedby="input-meta privacy-notice input-error"
            className={`w-full resize-y rounded-[10px] border-2 bg-paper px-4 py-3 text-base leading-relaxed text-ink placeholder:text-ink-muted/70 ${
              visibleError || isOverLimit ? "border-red-pen" : "border-ink"
            }`}
          />
        </div>

        <div
          id="input-meta"
          className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-medium"
        >
          <span className="font-note text-base text-ink-muted">
            Tip: no matching quote means an item cannot be Confirmed.
          </span>
          <span
            className={
              isOverLimit ? "font-semibold text-red-pen" : "text-ink-muted"
            }
          >
            {charCount.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}{" "}
            characters
          </span>
        </div>

        {visibleError && (
          <div
            id="input-error"
            role="alert"
            className="mt-4 rounded-[10px] border-2 border-red-pen bg-[#fbe9e6] px-4 py-2.5 text-sm font-medium text-red-pen"
          >
            {visibleError}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-4 border-t border-ink/20 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p
            id="privacy-notice"
            className="max-w-lg text-xs leading-relaxed text-ink-muted"
          >
            Your text is sent to an AI provider for processing. Remove private
            details you don&apos;t need.
          </p>

          <button
            type="submit"
            id="analyze-submit-btn"
            data-tour="analyze-btn"
            disabled={isLoading}
            className="ink-btn shrink-0 bg-ink px-5 py-2.5 text-sm font-semibold text-paper-soft hover:bg-[#2f2d38] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? "Checking message…" : "Audit this request"}
          </button>
        </div>

        <div
          aria-live="polite"
          className="sr-only"
        >
          {isLoading ? "Checking the client message and preparing demo brief." : ""}
        </div>
      </form>

      <section
        aria-labelledby="how-it-labels"
        className="mt-8 grid gap-3 sm:grid-cols-3"
      >
        <h2 id="how-it-labels" className="sr-only">
          How BriefReady labels items
        </h2>
        <div className="rounded-[10px] border-2 border-ink bg-paper-soft p-4">
          <StatusBadge status="confirmed" />
          <p className="mt-2.5 text-sm leading-snug text-ink-muted">
            Clearly stated in the message and backed by an exact quote.
          </p>
        </div>
        <div className="rounded-[10px] border-2 border-ink bg-paper-soft p-4">
          <StatusBadge status="unclear" />
          <p className="mt-2.5 text-sm leading-snug text-ink-muted">
            Mentioned vaguely (like &ldquo;modern&rdquo; or &ldquo;ASAP&rdquo;)
            with a quote and a follow-up question.
          </p>
        </div>
        <div className="rounded-[10px] border-2 border-ink bg-paper-soft p-4">
          <StatusBadge status="missing" />
          <p className="mt-2.5 text-sm leading-snug text-ink-muted">
            Not stated at all. Marked &ldquo;To be confirmed&rdquo; with a
            question to ask.
          </p>
        </div>
      </section>
    </main>
  );
}
