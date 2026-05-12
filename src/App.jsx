import { useEffect, useState } from "react";
import StateSelector from "./components/StateSelector";
import ExamList from "./components/ExamList";
import RecommendationForm from "./components/RecommendationForm";
import RecommendationResults from "./components/RecommendationResults";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const FALLBACK_STATES = [
  { code: "RAJ", name: "Rajasthan", active: true },
  { code: "UP", name: "Uttar Pradesh", active: false },
  { code: "MP", name: "Madhya Pradesh", active: false },
  { code: "BHAR", name: "Bihar", active: false },
];

function App() {
  const [states, setStates] = useState(FALLBACK_STATES);
  const [selectedState, setSelectedState] = useState("RAJ");
  const [apiStates, setApiStates] = useState([]);
  const [statesError, setStatesError] = useState("");
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [examSearch, setExamSearch] = useState("");
  const [topN, setTopN] = useState(10);
  const [sameStateOnly, setSameStateOnly] = useState(true);
  const [stateFilter, setStateFilter] = useState("RAJ");
  const [results, setResults] = useState([]);
  const [targetExam, setTargetExam] = useState("");
  const [loadingStates, setLoadingStates] = useState(true);
  const [loadingExams, setLoadingExams] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [examError, setExamError] = useState("");
  const [resultsError, setResultsError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStates() {
      setLoadingStates(true);
      setStatesError("");

      try {
        const response = await fetch(`${API_BASE_URL}/states`);
        if (!response.ok) {
          throw new Error(`Failed to load states (${response.status})`);
        }

        const data = await response.json();
        if (!active) {
          return;
        }

        const backendStates = Array.isArray(data.states) ? data.states : [];
        setApiStates(backendStates);

        setStates((currentStates) =>
          currentStates.map((state) => {
            const matched = backendStates.find((item) => item.state_code === state.code);
            return matched ? { ...state, name: matched.state_name || state.name } : state;
          }),
        );
      } catch (error) {
        if (!active) {
          return;
        }
        setStatesError(error.message || "Unable to load states.");
      } finally {
        if (active) {
          setLoadingStates(false);
        }
      }
    }

    loadStates();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadExams() {
      setLoadingExams(true);
      setExamError("");
      setResults([]);
      setTargetExam("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/exams?state_code=${encodeURIComponent(selectedState)}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error(`Failed to load exams (${response.status})`);
        }

        const data = await response.json();
        const examRows = Array.isArray(data.exams) ? data.exams : [];

        setExams(examRows);
        setSelectedExamId((current) => {
          if (examRows.some((exam) => exam.exam_id === current)) {
            return current;
          }
          return examRows[0]?.exam_id || "";
        });
        setExamSearch("");
      } catch (error) {
        if (error.name === "AbortError") {
          return;
        }
        setExamError(error.message || "Unable to load exams.");
        setExams([]);
        setSelectedExamId("");
      } finally {
        if (!controller.signal.aborted) {
          setLoadingExams(false);
        }
      }
    }

    loadExams();
    return () => controller.abort();
  }, [selectedState]);

  async function handleRecommend(event) {
    event.preventDefault();

    if (!selectedExamId) {
      setResultsError("Select an exam before requesting recommendations.");
      return;
    }

    setSubmitting(true);
    setResultsError("");

    try {
      const response = await fetch(`${API_BASE_URL}/recommend`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          exam_id: selectedExamId,
          top_n: Number(topN),
          state_filter: stateFilter,
          same_state_only: sameStateOnly,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || `Recommendation request failed (${response.status})`);
      }

      setTargetExam(data.target_exam || selectedExamId);
      setResults(
        Array.isArray(data.recommendations)
          ? [...data.recommendations].sort((a, b) => b.final_score - a.final_score)
          : [],
      );
    } catch (error) {
      setResults([]);
      setTargetExam("");
      setResultsError(error.message || "Unable to fetch recommendations.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleExamSelection(examId) {
    setSelectedExamId(examId);
    setResultsError("");
  }

  return (
    <div className="min-h-screen bg-mesh text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center px-4 py-8 sm:px-6 lg:px-8">
        <main className="flex w-full max-w-5xl flex-1 flex-col items-center gap-6">
          <section className="panel w-full max-w-5xl px-6 py-7 sm:px-8 sm:py-8">
            <div className="space-y-8">
              <StateSelector
                states={states}
                selectedState={selectedState}
                onSelectState={setSelectedState}
                loading={loadingStates}
                statesError={statesError}
                apiStates={apiStates}
                embedded
              />

              <ExamList
                exams={exams}
                selectedExamId={selectedExamId}
                onSelectExam={handleExamSelection}
                loading={loadingExams}
                error={examError}
                embedded
              />

              <RecommendationForm
                exams={exams}
                selectedExamId={selectedExamId}
                onSelectExam={handleExamSelection}
                examSearch={examSearch}
                onExamSearch={setExamSearch}
                topN={topN}
                onTopNChange={setTopN}
                sameStateOnly={sameStateOnly}
                onSameStateOnlyChange={setSameStateOnly}
                stateFilter={stateFilter}
                onStateFilterChange={setStateFilter}
                states={states}
                onSubmit={handleRecommend}
                submitting={submitting}
                resultsError={resultsError}
                embedded
              />
            </div>
          </section>

          <section className="w-full max-w-5xl">
            <RecommendationResults
              results={results}
              targetExam={targetExam}
              loading={submitting}
            />
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
