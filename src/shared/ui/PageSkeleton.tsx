export function PageSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="mb-6 space-y-2.5">
        <div className="h-3 w-24 rounded bg-muted" />
        <div className="h-7 w-72 max-w-full rounded bg-muted" />
        <div className="h-4 w-full max-w-md rounded bg-muted/60" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl border border-border bg-muted/30" />
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className="h-72 rounded-xl border border-border bg-muted/30 lg:col-span-2" />
        <div className="h-72 rounded-xl border border-border bg-muted/30" />
      </div>
    </div>
  );
}
