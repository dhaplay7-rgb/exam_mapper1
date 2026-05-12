function ExamList({ exams, selectedExamId, onSelectExam, loading, error, embedded = false }) {
  return (
    <div className={embedded ? "border-b border-slate-200/80 pb-8" : "panel p-6 sm:p-7"}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="label">Exam List</p>
          <h2 className="mt-3 font-display text-2xl text-slate-900">Available Rajasthan exams</h2>
        </div>
        <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600">
          {loading ? "Loading..." : `${exams.length} exams`}
        </div>
      </div>

      {error ? (
        <p className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="mt-6 max-h-[430px] space-y-3 overflow-y-auto pr-1">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-3xl border border-slate-200 bg-slate-100"
              />
            ))
          : null}

        {!loading && !exams.length ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
            No exams available for this state.
          </div>
        ) : null}

        {!loading
          ? exams.map((exam) => {
              const selected = exam.exam_id === selectedExamId;

              return (
                <button
                  key={exam.exam_id}
                  type="button"
                  onClick={() => onSelectExam(exam.exam_id)}
                  className={[
                    "w-full rounded-3xl border p-5 text-left transition",
                    selected
                      ? "border-sky-400 bg-gradient-to-br from-sky-50 to-white shadow-lg"
                      : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-sky-300 hover:bg-slate-50",
                  ].join(" ")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-xl text-slate-900">{exam.exam_id}</p>
                      <p className="mt-1 text-sm text-slate-500">{exam.state_name || exam.state_code}</p>
                    </div>
                    <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                      {exam.state_code}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
                      {exam.exam_level || "Level unavailable"}
                    </span>
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                      {exam.exam_category || "Category unavailable"}
                    </span>
                  </div>
                </button>
              );
            })
          : null}
      </div>
    </div>
  );
}

export default ExamList;
