import { useDeferredValue } from "react";

function RecommendationForm({
  exams,
  selectedExamId,
  onSelectExam,
  examSearch,
  onExamSearch,
  topN,
  onTopNChange,
  sameStateOnly,
  onSameStateOnlyChange,
  stateFilter,
  onStateFilterChange,
  states,
  onSubmit,
  submitting,
  resultsError,
  embedded = false,
}) {
  const deferredSearch = useDeferredValue(examSearch);
  const filteredExams = exams.filter((exam) => {
    const query = deferredSearch.trim().toLowerCase();
    if (!query) {
      return true;
    }

    return [exam.exam_id, exam.exam_level, exam.exam_category]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query));
  });

  return (
    <form className={embedded ? "" : "panel p-6 sm:p-7"} onSubmit={onSubmit}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="label">Recommendation Form</p>
          <h2 className="mt-3 font-display text-2xl text-slate-900">Tune the candidate shortlist</h2>
        </div>
        <div className="rounded-full bg-sky-100 px-4 py-2 text-xs font-semibold text-sky-700">
          POST /recommend
        </div>
      </div>

      <div className="mt-6 space-y-5">
        <div className="panel-muted p-4">
          <label className="text-sm font-semibold text-slate-700" htmlFor="exam-search">
            Search exams
          </label>
          <input
            id="exam-search"
            type="text"
            value={examSearch}
            onChange={(event) => onExamSearch(event.target.value)}
            placeholder="Type exam id, level, or category"
            className="mt-3 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-sky-400"
          />

          <label className="mt-4 block text-sm font-semibold text-slate-700" htmlFor="exam-selector">
            Select exam
          </label>
          <select
            id="exam-selector"
            className="mt-3 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-sky-400"
            value={selectedExamId}
            onChange={(event) => onSelectExam(event.target.value)}
          >
            {!filteredExams.length ? <option value="">No exams match this search</option> : null}
            {filteredExams.map((exam) => (
              <option key={exam.exam_id} value={exam.exam_id}>
                {exam.exam_id} | {exam.exam_level || "Level unavailable"} |{" "}
                {exam.exam_category || "Category unavailable"}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="panel-muted p-4">
            <label className="text-sm font-semibold text-slate-700" htmlFor="top-n">
              Number of recommendations
            </label>
            <input
              id="top-n"
              type="number"
              min="1"
              max="25"
              value={topN}
              onChange={(event) => onTopNChange(event.target.value)}
              className="mt-3 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-sky-400"
            />
          </div>

          <div className="panel-muted p-4">
            <span className="text-sm font-semibold text-slate-700">Same state only</span>
            <div className="mt-3 flex rounded-2xl bg-white p-1">
              {[true, false].map((value) => {
                const active = sameStateOnly === value;

                return (
                  <button
                    key={String(value)}
                    type="button"
                    onClick={() => onSameStateOnlyChange(value)}
                    className={[
                      "flex-1 rounded-[18px] px-4 py-3 text-sm font-semibold transition",
                      active ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100",
                    ].join(" ")}
                  >
                    {value ? "True" : "False"}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="panel-muted p-4">
          <label className="text-sm font-semibold text-slate-700" htmlFor="state-filter">
            State filter
          </label>
          <select
            id="state-filter"
            value={stateFilter}
            onChange={(event) => onStateFilterChange(event.target.value)}
            className="mt-3 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-sky-400"
          >
            {states.map((state) => (
              <option key={state.code} value={state.code} disabled={!state.active}>
                {state.name} ({state.code}){!state.active ? " - disabled" : ""}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs leading-6 text-slate-500">
            Only Rajasthan is enabled for now, matching the current backend support.
          </p>
        </div>
      </div>

      {resultsError ? (
        <p className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {resultsError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting || !selectedExamId}
        className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-slate-900 px-6 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {submitting ? "Building recommendations..." : "Get Recommendations"}
      </button>
    </form>
  );
}

export default RecommendationForm;
