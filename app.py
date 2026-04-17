import os
import numpy as np
import pandas as pd
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ─────────────────────────────────────────────────────────────────────────────
# CONFIG — update these paths before running
# ─────────────────────────────────────────────────────────────────────────────
TOPIC_CSV   = "/Users/dharavbhatt/exam_mapper/final_cleaned_dataset_cleaned_multi_state.csv"
PATTERN_CSV = "/Users/dharavbhatt/exam_mapper/exam_pattern_features_final4_3.csv"

# ─────────────────────────────────────────────────────────────────────────────
# FASTAPI APP
# ─────────────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Exam Recommender API",
    description="Recommends similar exams based on syllabus + exam pattern similarity.",
    version="1.0.0",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
# Allow all origins during development.
# For production, replace ["*"] with your frontend domain:
#   e.g. ["https://yourapp.com", "https://www.yourapp.com"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],       # ← restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────────────────────────────────────
# PYDANTIC MODELS
# ─────────────────────────────────────────────────────────────────────────────
class RecommendRequest(BaseModel):
    exam_id:      str
    top_n:        Optional[int]  = 10
    state_filter: Optional[str] = None   # e.g. "RAJ" — only return exams from this state
    same_state_only: Optional[bool] = False  # if True, filter to same state as target

class ExamInfo(BaseModel):
    exam_id:      str
    state_code:   Optional[str] = None
    state_name:   Optional[str] = None
    exam_level:   Optional[str] = None
    exam_category: Optional[str] = None

class SimilarityRow(BaseModel):
    exam_1:               str
    exam_2:               str
    syllabus_similarity:  float
    pattern_similarity:   float
    final_score:          float

class RecommendResult(BaseModel):
    exam:                str
    state_code:          Optional[str] = None
    state_name:          Optional[str] = None
    exam_level:          Optional[str] = None
    exam_category:       Optional[str] = None
    final_score:         float
    syllabus_similarity: float
    pattern_similarity:  float

class RecommendResponse(BaseModel):
    target_exam:     str
    recommendations: list[RecommendResult]

# ─────────────────────────────────────────────────────────────────────────────
# CORE FUNCTIONS  (from examrecom.py)
# ─────────────────────────────────────────────────────────────────────────────
META_COLS = ["state_code", "state_name", "exam_level", "exam_category", "exam_id"]

def cosine_similarity(v1, v2) -> float:
    v1, v2 = np.array(v1, dtype=float), np.array(v2, dtype=float)
    n1, n2 = np.linalg.norm(v1), np.linalg.norm(v2)
    if n1 == 0 or n2 == 0:
        return 0.0
    return float(np.dot(v1, v2) / (n1 * n2))

def pattern_similarity(p1: dict, p2: dict) -> float:
    score = 1.0
    if p1["mode_online"]      != p2["mode_online"]:         score -= 0.25
    if abs(p1["duration_minutes"] - p2["duration_minutes"]) > 45: score -= 0.20
    if p1["negative_marking"] != p2["negative_marking"]:    score -= 0.20
    if p1["stages"]           != p2["stages"]:              score -= 0.15
    return max(round(score, 3), 0.0)

def load_exam_data(topic_csv: str, pattern_csv: str) -> tuple[list, dict]:
    """
    Returns:
        exams    : list of exam dicts with topic_vector + pattern
        meta_map : exam_id → metadata dict (state_code, state_name, etc.)
    """
    topic_df   = pd.read_csv(topic_csv)
    pattern_df = pd.read_csv(pattern_csv)

    # Detect whether topic CSV has metadata columns
    has_meta = "state_code" in topic_df.columns

    exams    = []
    meta_map = {}

    for _, row in topic_df.iterrows():
        exam_id = row["exam_id"]

        pattern_match = pattern_df[pattern_df["exam_id"] == exam_id]
        if pattern_match.empty:
            continue  # skip exams with no pattern data

        p = pattern_match.iloc[0]

        # Topic vector = all non-meta, non-exam_id columns
        drop_cols = META_COLS if has_meta else ["exam_id"]
        topic_vector = row.drop([c for c in drop_cols if c in row.index]).tolist()

        exam_entry = {
            "exam_id":      exam_id,
            "topic_vector": topic_vector,
            "pattern": {
                "mode_online":        int(p["mode_online"]),
                "duration_minutes":   int(p["duration_minutes"]),
                "negative_marking":   int(p["negative_marking"]),
                "stages":             int(p["stages"]),
            },
        }
        exams.append(exam_entry)

        # Store metadata if available
        if has_meta:
            meta_map[exam_id] = {
                "state_code":    row.get("state_code",    None),
                "state_name":    row.get("state_name",    None),
                "exam_level":    row.get("exam_level",    None),
                "exam_category": row.get("exam_category", None),
            }

    return exams, meta_map

def build_matrix(exams: list) -> list[dict]:
    results = []
    for i in range(len(exams)):
        for j in range(i + 1, len(exams)):
            e1, e2 = exams[i], exams[j]
            s_sim = cosine_similarity(e1["topic_vector"], e2["topic_vector"])
            p_sim = pattern_similarity(e1["pattern"],     e2["pattern"])
            results.append({
                "exam_1":               e1["exam_id"],
                "exam_2":               e2["exam_id"],
                "syllabus_similarity":  round(s_sim, 3),
                "pattern_similarity":   round(p_sim, 3),
                "final_score":          round(0.6 * s_sim + 0.4 * p_sim, 3),
            })
    return results

# ─────────────────────────────────────────────────────────────────────────────
# STARTUP — load data once, keep in memory
# ─────────────────────────────────────────────────────────────────────────────
EXAMS:    list = []
META_MAP: dict = {}
MATRIX:   list = []

@app.on_event("startup")
def startup_event():
    global EXAMS, META_MAP, MATRIX
    if not os.path.exists(TOPIC_CSV):
        print(f"⚠  Topic CSV not found: {TOPIC_CSV} — API will return empty data")
        return
    if not os.path.exists(PATTERN_CSV):
        print(f"⚠  Pattern CSV not found: {PATTERN_CSV} — API will return empty data")
        return
    EXAMS, META_MAP = load_exam_data(TOPIC_CSV, PATTERN_CSV)
    MATRIX = build_matrix(EXAMS)
    print(f"Loaded {len(EXAMS)} exams, {len(MATRIX)} pairs")

# ─────────────────────────────────────────────────────────────────────────────
# ROUTES
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"])
def root():
    return {
        "status":      "ok",
        "exams_loaded": len(EXAMS),
        "pairs_built":  len(MATRIX),
    }


@app.get("/states", tags=["Exams"])
def get_states():
    """Return all unique state codes and names present in the DB."""
    states = {}
    for exam_id, meta in META_MAP.items():
        sc = meta.get("state_code")
        sn = meta.get("state_name")
        if sc and sc not in states:
            states[sc] = sn
    return {"states": [{"state_code": k, "state_name": v} for k, v in sorted(states.items())]}


@app.get("/exams", tags=["Exams"])
def get_exams(state_code: Optional[str] = Query(None, description="Filter by state code e.g. RAJ, UP")):
    """
    List all available exams.
    Optional: ?state_code=RAJ to filter by state.
    """
    result = []
    for exam in EXAMS:
        eid  = exam["exam_id"]
        meta = META_MAP.get(eid, {})
        if state_code and meta.get("state_code") != state_code:
            continue
        result.append({
            "exam_id":       eid,
            "state_code":    meta.get("state_code"),
            "state_name":    meta.get("state_name"),
            "exam_level":    meta.get("exam_level"),
            "exam_category": meta.get("exam_category"),
        })
    return {"total": len(result), "exams": result}


@app.get("/exams/{state_code}", tags=["Exams"])
def get_exams_by_state(state_code: str):
    """List all exams for a specific state code."""
    result = []
    for exam in EXAMS:
        eid  = exam["exam_id"]
        meta = META_MAP.get(eid, {})
        if meta.get("state_code", "").upper() == state_code.upper():
            result.append({
                "exam_id":       eid,
                "state_code":    meta.get("state_code"),
                "state_name":    meta.get("state_name"),
                "exam_level":    meta.get("exam_level"),
                "exam_category": meta.get("exam_category"),
            })
    if not result:
        raise HTTPException(status_code=404, detail=f"No exams found for state: {state_code}")
    return {"state_code": state_code, "total": len(result), "exams": result}


@app.post("/recommend", tags=["Recommender"], response_model=RecommendResponse)
def recommend(req: RecommendRequest):
    """
    Returns top-N most similar exams for the given exam_id.

    - same_state_only=true  → only returns exams from the same state
    - state_filter="UP"     → only returns exams from state UP
    - top_n                 → number of results (default 10)
    """
    all_ids = [e["exam_id"] for e in EXAMS]
    if req.exam_id not in all_ids:
        raise HTTPException(
            status_code=404,
            detail=f"Exam '{req.exam_id}' not found. Use GET /exams to see all available exams."
        )

    target_meta = META_MAP.get(req.exam_id, {})
    target_state = target_meta.get("state_code")

    ranked = []
    for row in MATRIX:
        if row["exam_1"] == req.exam_id:
            other = row["exam_2"]
        elif row["exam_2"] == req.exam_id:
            other = row["exam_1"]
        else:
            continue

        other_meta = META_MAP.get(other, {})
        other_state = other_meta.get("state_code")

        # Apply state filters
        if req.same_state_only and other_state != target_state:
            continue
        if req.state_filter and other_state != req.state_filter.upper():
            continue

        ranked.append({
            "exam":                other,
            "state_code":          other_meta.get("state_code"),
            "state_name":          other_meta.get("state_name"),
            "exam_level":          other_meta.get("exam_level"),
            "exam_category":       other_meta.get("exam_category"),
            "final_score":         row["final_score"],
            "syllabus_similarity": row["syllabus_similarity"],
            "pattern_similarity":  row["pattern_similarity"],
        })

    ranked.sort(key=lambda x: x["final_score"], reverse=True)

    return {
        "target_exam":     req.exam_id,
        "recommendations": ranked[: req.top_n],
    }


@app.get("/matrix", tags=["Matrix"])
def get_matrix(
    state_code: Optional[str] = Query(None, description="Filter pairs to only this state"),
    min_score:  Optional[float] = Query(None, description="Only return pairs with final_score >= this value"),
):
    """
    Returns full pairwise similarity matrix.
    Optional filters: ?state_code=RAJ&min_score=0.3
    """
    result = MATRIX

    if state_code:
        sc = state_code.upper()
        result = [
            r for r in result
            if META_MAP.get(r["exam_1"], {}).get("state_code") == sc
            or META_MAP.get(r["exam_2"], {}).get("state_code") == sc
        ]

    if min_score is not None:
        result = [r for r in result if r["final_score"] >= min_score]

    return {"total_pairs": len(result), "matrix": result}
