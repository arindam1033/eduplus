from datetime import datetime, timezone
from pathlib import Path
import io
import os
import time
from typing import Literal

import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles

from .ml_service import (
    DEFAULT_STUDENT,
    PRESETS,
    compute_dataset_analytics,
    get_feature_columns,
    get_random_student,
    get_sample_students,
    load_artifacts,
    predict_batch,
    run_prediction,
    simulate_what_if,
)
from .schemas import BatchPredictRequest, PredictRequest, WhatIfRequest

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parent
DATA_PATH = ROOT / "data" / "student-mat.csv"
FRONTEND_DIST = Path(os.getenv("FRONTEND_DIST", str(REPO_ROOT / "frontend" / "dist")))
START_TIME = time.monotonic()

app = FastAPI(
    title="EduPulse AI — Academic & Performance Intelligence API",
    description="Full-stack machine learning API for student grade forecasting, what-if simulation, cohort analytics, and study planning.",
    version="2.0.0",
)

raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
origins = [o.strip() for o in raw_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=500)

MODELS_BY_MODE, METRICS, FEATURE_INFO, FEATURE_IMPORTANCES = load_artifacts()
ANALYTICS_CACHE = compute_dataset_analytics()

OPTIONS = {
    "school": ["GP", "MS"],
    "sex": ["F", "M"],
    "address": ["U", "R"],
    "famsize": ["LE3", "GT3"],
    "Pstatus": ["T", "A"],
    "Mjob": ["teacher", "health", "services", "at_home", "other"],
    "Fjob": ["teacher", "health", "services", "at_home", "other"],
    "reason": ["home", "reputation", "course", "other"],
    "guardian": ["mother", "father", "other"],
    "schoolsup": ["yes", "no"],
    "famsup": ["yes", "no"],
    "paid": ["yes", "no"],
    "activities": ["yes", "no"],
    "nursery": ["yes", "no"],
    "higher": ["yes", "no"],
    "internet": ["yes", "no"],
    "romantic": ["yes", "no"],
}

FIELD_GROUPS = {
    "G1": "academics",
    "G2": "academics",
    "failures": "academics",
    "absences": "academics",
    "school": "academics",
    "reason": "academics",
    "studytime": "habits",
    "schoolsup": "habits",
    "paid": "habits",
    "higher": "habits",
    "activities": "habits",
    "internet": "habits",
    "sex": "family",
    "age": "family",
    "address": "family",
    "famsize": "family",
    "Pstatus": "family",
    "Medu": "family",
    "Fedu": "family",
    "Mjob": "family",
    "Fjob": "family",
    "guardian": "family",
    "famsup": "family",
    "nursery": "family",
    "famrel": "family",
    "traveltime": "lifestyle",
    "freetime": "lifestyle",
    "goout": "lifestyle",
    "Dalc": "lifestyle",
    "Walc": "lifestyle",
    "health": "lifestyle",
    "romantic": "lifestyle",
}

FIELD_LABELS = {
    "school": "School",
    "sex": "Gender",
    "age": "Age",
    "address": "Home area",
    "famsize": "Family size",
    "Pstatus": "Parent status",
    "Medu": "Mother's education (0–4)",
    "Fedu": "Father's education (0–4)",
    "Mjob": "Mother's occupation",
    "Fjob": "Father's occupation",
    "reason": "School choice reason",
    "guardian": "Primary guardian",
    "traveltime": "Commute time (1–4)",
    "studytime": "Weekly study time (1–4)",
    "failures": "Past class failures",
    "schoolsup": "Extra school support",
    "famsup": "Family study support",
    "paid": "Extra paid tutoring",
    "activities": "Extracurriculars",
    "nursery": "Attended preschool",
    "higher": "Aims for higher education",
    "internet": "Home internet access",
    "romantic": "In a relationship",
    "famrel": "Family relationship (1–5)",
    "freetime": "Free time after school (1–5)",
    "goout": "Socializing / going out (1–5)",
    "Dalc": "Workday alcohol (1–5)",
    "Walc": "Weekend alcohol (1–5)",
    "health": "Health status (1–5)",
    "absences": "School absences (days)",
    "G1": "First period grade (0–20)",
    "G2": "Second period grade (0–20)",
}

FIELD_HINTS = {
    "school": "GP = Gabriel Pereira, MS = Mousinho da Silveira",
    "address": "U = Urban, R = Rural",
    "famsize": "LE3 = 3 or fewer, GT3 = More than 3",
    "Pstatus": "T = Living together, A = Apart",
    "Medu": "0 = None, 1 = Primary, 2 = Middle, 3 = Secondary, 4 = Higher",
    "Fedu": "0 = None, 1 = Primary, 2 = Middle, 3 = Secondary, 4 = Higher",
    "traveltime": "1 = <15m, 2 = 15–30m, 3 = 30–60m, 4 = >1h",
    "studytime": "1 = <2h, 2 = 2–5h, 3 = 5–10h, 4 = >10h per week",
    "failures": "Number of past failed classes (0–4)",
    "famrel": "1 = Very poor to 5 = Excellent",
    "freetime": "1 = Very low to 5 = Very high",
    "goout": "1 = Rarely to 5 = Very often",
    "Dalc": "1 = Very low to 5 = Very high",
    "Walc": "1 = Very low to 5 = Very high",
    "health": "1 = Very poor to 5 = Very good",
    "G1": "Term 1 score on 0–20 scale",
    "G2": "Term 2 score on 0–20 scale",
}


def model_ready(mode: str = "full") -> bool:
    return bool(MODELS_BY_MODE.get(mode)) and bool(get_feature_columns(FEATURE_INFO, mode))


@app.api_route("/api/ping", methods=["GET", "HEAD"])
@app.api_route("/healthz", methods=["GET", "HEAD"])
def ping():
    return {
        "status": "ok",
        "service": "edupulse-ai",
        "uptime_seconds": round(time.monotonic() - START_TIME, 1),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ready": model_ready("full"),
    }


@app.api_route("/api/health", methods=["GET", "HEAD"])
def health():
    full_models = list(MODELS_BY_MODE.get("full", {}).keys())
    early_models = list(MODELS_BY_MODE.get("early", {}).keys())
    return {
        "status": "ok",
        "models_loaded": full_models,
        "early_models_loaded": early_models,
        "modes": {
            "full": model_ready("full"),
            "early": model_ready("early"),
        },
        "ready": model_ready("full"),
        "uptime_seconds": round(time.monotonic() - START_TIME, 1),
        "message": "Models loaded and ready." if model_ready("full") else "Run `python scripts/train.py`.",
    }


@app.get("/api/metadata")
def metadata(mode: Literal["full", "early"] = Query("full")):
    if not FEATURE_INFO:
        raise HTTPException(503, "Model metadata not found. Train models first.")
    columns = get_feature_columns(FEATURE_INFO, mode)
    ranges = {
        "age": (15, 22, 17),
        "Medu": (0, 4, 3),
        "Fedu": (0, 4, 2),
        "traveltime": (1, 4, 1),
        "studytime": (1, 4, 2),
        "failures": (0, 4, 0),
        "famrel": (1, 5, 4),
        "freetime": (1, 5, 3),
        "goout": (1, 5, 3),
        "Dalc": (1, 5, 1),
        "Walc": (1, 5, 1),
        "health": (1, 5, 4),
        "absences": (0, 93, 2),
        "G1": (0, 20, 12),
        "G2": (0, 20, 13),
    }
    fields = []
    for col in columns:
        base = {
            "name": col,
            "label": FIELD_LABELS.get(col, col),
            "hint": FIELD_HINTS.get(col, ""),
            "group": FIELD_GROUPS.get(col, "academics"),
        }
        if col in OPTIONS:
            fields.append({
                **base,
                "type": "select",
                "options": OPTIONS[col],
                "default": DEFAULT_STUDENT.get(col, OPTIONS[col][0]),
            })
        else:
            lo, hi, default = ranges.get(col, (0, 100, 0))
            fields.append({
                **base,
                "type": "number",
                "min": lo,
                "max": hi,
                "default": DEFAULT_STUDENT.get(col, default),
                "step": 1,
            })
    return {
        "mode": mode,
        "target": FEATURE_INFO["target"],
        "target_min": FEATURE_INFO["target_min"],
        "target_max": FEATURE_INFO["target_max"],
        "drop_early_grades": mode == "early",
        "best_model": FEATURE_INFO.get("best_models", {}).get(mode, "random_forest"),
        "available_models": list(MODELS_BY_MODE.get(mode, {}).keys()),
        "fields": fields,
    }


@app.get("/api/metrics")
def metrics():
    if not METRICS:
        raise HTTPException(503, "Metrics not found. Train models first.")
    return METRICS


@app.get("/api/summary")
def summary():
    if not DATA_PATH.exists():
        raise HTTPException(404, "Dataset not found. Run scripts/download_data.py.")
    df = pd.read_csv(DATA_PATH, sep=";")
    return {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "average_final_grade": round(float(df["G3"].mean()), 2),
        "median_final_grade": round(float(df["G3"].median()), 2),
        "pass_rate_percent": round(float((df["G3"] >= 10).mean() * 100), 2),
        "high_achievers_percent": round(float((df["G3"] >= 16).mean() * 100), 2),
        "average_absences": round(float(df["absences"].mean()), 1),
        "grade_distribution": [
            {"grade": int(k), "count": int(v)}
            for k, v in df["G3"].value_counts().sort_index().items()
        ],
    }


@app.get("/api/analytics")
def analytics():
    data = ANALYTICS_CACHE or compute_dataset_analytics()
    return {
        **data,
        "feature_importance": FEATURE_IMPORTANCES,
    }


@app.get("/api/presets")
def presets():
    return {
        "presets": PRESETS,
        "default_student": DEFAULT_STUDENT,
    }


@app.get("/api/sample-student")
def sample_student():
    return {"student": get_random_student()}


@app.get("/api/sample-csv")
def sample_csv():
    rows = get_sample_students(25)
    df = pd.DataFrame(rows)
    cols = ["student_id"] + [c for c in df.columns if c != "student_id"]
    buf = io.StringIO()
    df[cols].to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=edupulse_sample_cohort.csv"},
    )


@app.post("/api/predict")
def predict(payload: PredictRequest):
    if not model_ready(payload.mode):
        raise HTTPException(503, f"Models for mode '{payload.mode}' are not ready.")
    try:
        return run_prediction(
            MODELS_BY_MODE,
            FEATURE_INFO,
            payload.student,
            model_choice=payload.model,
            mode=payload.mode,
        )
    except KeyError as exc:
        raise HTTPException(400, str(exc))
    except (ValueError, TypeError) as exc:
        raise HTTPException(422, str(exc))


@app.post("/api/what-if")
def what_if(payload: WhatIfRequest):
    if not model_ready(payload.mode):
        raise HTTPException(503, f"Models for mode '{payload.mode}' are not ready.")
    try:
        return simulate_what_if(
            MODELS_BY_MODE,
            FEATURE_INFO,
            baseline=payload.baseline,
            changes=payload.changes,
            model_choice=payload.model,
            mode=payload.mode,
            target_grade=payload.target_grade or 14.0,
        )
    except KeyError as exc:
        raise HTTPException(400, str(exc))
    except (ValueError, TypeError) as exc:
        raise HTTPException(422, str(exc))


@app.post("/api/predict/batch")
def predict_batch_json(payload: BatchPredictRequest):
    if not model_ready(payload.mode):
        raise HTTPException(503, f"Models for mode '{payload.mode}' are not ready.")
    try:
        return predict_batch(
            MODELS_BY_MODE,
            FEATURE_INFO,
            payload.students,
            model_choice=payload.model,
            mode=payload.mode,
        )
    except KeyError as exc:
        raise HTTPException(400, str(exc))
    except (ValueError, TypeError) as exc:
        raise HTTPException(422, str(exc))


@app.post("/api/predict/batch-csv")
async def predict_batch_csv(
    file: UploadFile = File(...),
    mode: Literal["full", "early"] = Form("full"),
    model: str = Form("random_forest"),
):
    if not model_ready(mode):
        raise HTTPException(503, f"Models for mode '{mode}' are not ready.")
    content = await file.read()
    if not content:
        raise HTTPException(400, "Uploaded CSV file is empty.")
    text = content.decode("utf-8-sig", errors="replace")
    sep = ";" if text.splitlines()[0].count(";") > text.splitlines()[0].count(",") else ","
    try:
        df = pd.read_csv(io.StringIO(text), sep=sep)
    except Exception as exc:
        raise HTTPException(422, f"Unable to parse CSV file: {exc}")
    if df.empty:
        raise HTTPException(400, "CSV file contains no data rows.")
    if len(df) > 500:
        df = df.head(500)
    rows = df.where(pd.notna(df), None).to_dict(orient="records")
    try:
        return predict_batch(MODELS_BY_MODE, FEATURE_INFO, rows, model_choice=model, mode=mode)
    except KeyError as exc:
        raise HTTPException(400, str(exc))
    except (ValueError, TypeError) as exc:
        raise HTTPException(422, str(exc))


# Serve built React frontend in production (unified Render/Docker deployment).
if (FRONTEND_DIST / "index.html").exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.api_route("/", methods=["GET", "HEAD"], include_in_schema=False)
    def serve_index():
        return FileResponse(FRONTEND_DIST / "index.html")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            return JSONResponse(status_code=404, content={"detail": "API endpoint not found"})
        candidate = (FRONTEND_DIST / full_path).resolve()
        if candidate.is_file() and str(candidate).startswith(str(FRONTEND_DIST.resolve())):
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
else:

    @app.api_route("/", methods=["GET", "HEAD"])
    def root():
        return {
            "message": "EduPulse AI API is running",
            "docs": "/docs",
            "health": "/api/health",
            "ping": "/api/ping",
        }
