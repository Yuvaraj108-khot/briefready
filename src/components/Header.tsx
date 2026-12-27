interface HeaderProps {
  isDemo: boolean;
  onResetHome?: () => void;
}

export function Header({ isDemo, onResetHome }: HeaderProps) {
  return (
    <header className="border-b-2 border-ink bg-paper-soft">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <div className="flex items-baseline gap-2.5">
          {onResetHome ? (
            <button
              type="button"
              onClick={onResetHome}
              className="rounded-sm font-display text-xl font-bold tracking-tight text-ink hover:underline"
            >
              BriefReady
            </button>
          ) : (
            <span className="font-display text-xl font-bold tracking-tight text-ink">
              BriefReady
            </span>
          )}
          <span className="font-note text-lg text-ink-muted">by VaultX</span>
        </div>

        <div className="flex items-center gap-2">
          {isDemo && (
            <span
              className="rounded-full border-2 border-ink bg-highlighter px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-ink"
              title="Running on local sample data without calling an AI provider"
            >
              Demo data
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
