interface HeaderProps {
  onResetHome?: () => void;
  onStartTour?: () => void;
  onStartTestGuide?: () => void;
}

export function Header({
  onResetHome,
  onStartTour,
  onStartTestGuide,
}: HeaderProps) {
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

        {(onStartTour || onStartTestGuide) && (
          <div className="flex items-center gap-2">
            {onStartTour && (
              <button
                type="button"
                id="header-tour-btn"
                data-tour="header-tour-btn"
                onClick={onStartTour}
                className="rounded-full border-2 border-ink bg-paper px-3 py-1 text-xs font-semibold text-ink shadow-[2px_2px_0_0_#1c1b22] transition-transform hover:-translate-x-[1px] hover:-translate-y-[1px] hover:bg-highlighter"
              >
                ? Tour
              </button>
            )}
            {onStartTestGuide && (
              <button
                type="button"
                id="header-test-guide-btn"
                onClick={onStartTestGuide}
                className="ink-btn rounded-full bg-highlighter px-3 py-1 text-xs font-semibold text-ink hover:brightness-95"
              >
                Tutorial
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
