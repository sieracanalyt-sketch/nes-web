/** Static shell shown while the session is read (Cache Components streams the rest). */
export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-20" aria-busy="true">
      <div className="h-4 w-40 animate-pulse rounded bg-line" />
      <div className="mt-3 h-6 w-64 animate-pulse rounded bg-line" />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="h-48 animate-pulse rounded-lg border border-line bg-panel" />
        <div className="h-48 animate-pulse rounded-lg border border-line bg-panel" />
      </div>
    </div>
  );
}
