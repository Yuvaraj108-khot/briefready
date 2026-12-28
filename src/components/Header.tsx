interface HeaderProps {
  onResetHome?: () => void;
}

export function Header({ onResetHome }: HeaderProps) {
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
      </div>
    </header>
  );
}
