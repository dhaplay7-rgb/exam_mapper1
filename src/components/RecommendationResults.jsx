function percentage(value) {
  return `${Math.round((value || 0) * 100)}%`;
}

function MetricCell({ label, value }) {
  const width = Math.max(0, Math.min(100, Math.round((value || 0) * 100)));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
        <span>{label}</span>
        <span>{percentage(value)}</span>
      </div>
      <div className="metric-bar">
        <span style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function RecommendationResults({ results, targetExam, loading }) {
  return (
    <div className="panel p-6 sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label">Results Section</p>
          <h2 className="mt-3 font-display text-2xl text-slate-900">Recommended next exams</h2>
        </div>
        <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600">
          {targetExam ? `Target: ${targetExam}` : "Awaiting request"}
        </div>
      </div>

      {loading ? (
        <div className="mt-6 space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-3xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      ) : null}

      {!loading && !results.length ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
          Submit the form to see ranked recommendations with syllabus and pattern similarity.
        </div>
      ) : null}

      {!loading && results.length ? (
        <div className="mt-6 space-y-4">
          {results.map((result, index) => {
            const featured = index < 3;

            return (
              <article
                key={`${result.exam}-${index}`}
                className={[
                  "rounded-3xl border p-5 transition",
                  featured
                    ? "border-sky-300 bg-gradient-to-br from-sky-50 to-white"
                    : "border-slate-200 bg-white",
                ].join(" ")}
              >
                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_180px] xl:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={[
                          "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]",
                          featured
                            ? "bg-sky-600 text-white"
                            : "bg-slate-100 text-slate-600",
                        ].join(" ")}
                      >
                        Rank #{index + 1}
                      </span>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
                        {result.state_code}
                      </span>
                    </div>
                    <h3 className="mt-4 break-words font-display text-2xl leading-tight text-slate-900 [overflow-wrap:anywhere]">
                      {result.exam}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {result.exam_level || "Level unavailable"} |{" "}
                      {result.exam_category || "Category unavailable"}
                    </p>
                  </div>

                  <div className="w-full rounded-3xl bg-slate-900 px-4 py-4 text-white xl:justify-self-end">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-300">
                      Final score
                    </p>
                    <p className="mt-2 font-display text-3xl">{percentage(result.final_score)}</p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-3">
                  <MetricCell label="Final score" value={result.final_score} />
                  <MetricCell label="Syllabus similarity" value={result.syllabus_similarity} />
                  <MetricCell label="Pattern similarity" value={result.pattern_similarity} />
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default RecommendationResults;
