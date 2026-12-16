/** Shown instantly while the next page loads, so a click always gets a response. */
export function PageLoading() {
  return (
    <main className="mx-auto w-full max-w-4xl animate-pulse px-4 pb-16 pt-6 sm:px-6 sm:pt-10" aria-busy="true" aria-label="Loading">
      <div className="mb-8 h-7 w-56 rounded-lg bg-line" />
      <div className="space-y-5">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-2xl border border-line bg-white p-5 sm:p-6">
            <div className="mb-3 h-5 w-40 rounded bg-line" />
            <div className="mb-6 h-4 w-64 rounded bg-page" />
            <div className="grid grid-cols-2 gap-4"><div className="h-16 rounded-xl bg-page" /><div className="h-16 rounded-xl bg-page" /></div>
          </div>
        ))}
      </div>
    </main>
  );
}
