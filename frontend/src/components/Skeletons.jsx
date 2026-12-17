export function CardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 animate-pulse"
        >
          <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
          <div className="h-7 w-32 bg-slate-200 dark:bg-slate-800 rounded mb-2" />
          <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/70 rounded" />
        </div>
      ))}
    </div>
  );
}

export function PanelSkeleton({ height = 'h-64' }) {
  return (
    <div
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 animate-pulse ${height}`}
    >
      <div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
      <div className="space-y-3">
        <div className="h-4 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
        <div className="h-4 bg-slate-100 dark:bg-slate-800/70 rounded w-5/6" />
        <div className="h-4 bg-slate-100 dark:bg-slate-800/70 rounded w-4/6" />
      </div>
    </div>
  );
}
