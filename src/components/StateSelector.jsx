function StateSelector({
  states,
  selectedState,
  onSelectState,
  loading,
  statesError,
  apiStates,
  embedded = false,
}) {
  return (
    <div className={embedded ? "border-b border-slate-200/80 pb-8" : "panel p-6 sm:p-7"}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label">State Selector</p>
          <h2 className="mt-3 font-display text-2xl text-slate-900">Choose the source state</h2>
        </div>
        <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600">
          {apiStates.length ? `${apiStates.length} backend states detected` : "Using configured state map"}
        </div>
      </div>

      <div className="mt-6 panel-muted p-4">
        <label className="text-sm font-semibold text-slate-700" htmlFor="state-selector">
          Active state
        </label>
        <select
          id="state-selector"
          className="mt-3 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-sky-400"
          value={selectedState}
          onChange={(event) => onSelectState(event.target.value)}
          disabled={loading}
        >
          {states.map((state) => (
            <option key={state.code} value={state.code} disabled={!state.active}>
              {state.name} ({state.code}){!state.active ? " - Currently only Rajasthan supported" : ""}
            </option>
          ))}
        </select>
      </div>

      {statesError ? (
        <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {statesError}
        </p>
      ) : null}
    </div>
  );
}

export default StateSelector;
