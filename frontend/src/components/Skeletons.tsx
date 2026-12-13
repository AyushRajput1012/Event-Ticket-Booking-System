/** Placeholder cards shown while data is loading. */
export function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex h-52 animate-pulse overflow-hidden rounded-2xl bg-card shadow-ticket">
          <div className="w-24 bg-line/70" />
          <div className="flex-1 space-y-3 p-5">
            <div className="h-5 w-24 rounded-full bg-line/70" />
            <div className="h-5 w-3/4 rounded bg-line/70" />
            <div className="h-4 w-1/2 rounded bg-line/50" />
          </div>
        </div>
      ))}
    </div>
  );
}
