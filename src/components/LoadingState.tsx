export function LoadingState() {
  return (
    <div className="space-y-4 px-4 py-4" aria-busy="true" aria-label="Loading">
      {[1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white"
        >
          <div className="aspect-[16/9] w-full animate-pulse bg-[var(--bg-muted)]" />
          <div className="space-y-2.5 p-3.5">
            <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--bg-muted)]" />
            <div className="h-3 w-1/3 animate-pulse rounded bg-[var(--bg-muted)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
