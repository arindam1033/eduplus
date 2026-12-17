from pathlib import Path
import json
import math
import sys
from typing import Any

import joblib
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "models"
EARLY_MODEL_DIR = MODEL_DIR / "early"
DATA_PATH = ROOT / "data" / "student-mat.csv"

MODEL_FILES = {
    "linear_regression": "linear_regression.joblib",
    "ridge_regression": "ridge_regression.joblib",
    "decision_tree": "decision_tree.joblib",
    "random_forest": "random_forest.joblib",
    "gradient_boosting": "gradient_boosting.joblib",
}

DEFAULT_STUDENT = {
    "school": "GP",
    "sex": "F",
    "age": 17,
    "address": "U",
    "famsize": "GT3",
    "Pstatus": "T",
    "Medu": 3,
    "Fedu": 2,
    "Mjob": "services",
    "Fjob": "other",
    "reason": "course",
    "guardian": "mother",
    "traveltime": 1,
    "studytime": 2,
    "failures": 0,
    "schoolsup": "no",
    "famsup": "yes",
    "paid": "no",
    "activities": "yes",
    "nursery": "yes",
    "higher": "yes",
    "internet": "yes",
    "romantic": "no",
    "famrel": 4,
    "freetime": 3,
    "goout": 3,
    "Dalc": 1,
    "Walc": 1,
    "health": 4,
    "absences": 2,
    "G1": 12,
    "G2": 13,
}

PRESETS = [
    {
        "id": "high_achiever",
        "name": "High Achiever",
        "badge": "On Track",
        "description": "Consistent study habits, low absences, strong prior assessments.",
        "student": {
            **DEFAULT_STUDENT,
            "studytime": 4,
            "failures": 0,
            "absences": 1,
            "Medu": 4,
            "Fedu": 4,
            "higher": "yes",
            "activities": "yes",
            "goout": 2,
            "Dalc": 1,
            "Walc": 1,
            "G1": 16,
            "G2": 17,
        },
    },
    {
        "id": "at_risk",
        "name": "At-Risk Attendance",
        "badge": "Needs Support",
        "description": "High absences, prior class failure, and minimal weekly study time.",
        "student": {
            **DEFAULT_STUDENT,
            "sex": "M",
            "age": 18,
            "studytime": 1,
            "failures": 2,
            "absences": 18,
            "schoolsup": "no",
            "famsup": "no",
            "goout": 5,
            "Dalc": 3,
            "Walc": 4,
            "G1": 7,
            "G2": 6,
        },
    },
    {
        "id": "late_bloomer",
        "name": "Upward Momentum",
        "badge": "Improving",
        "description": "Moderate start in G1 with strong G2 improvement and active support.",
        "student": {
            **DEFAULT_STUDENT,
            "studytime": 3,
            "failures": 0,
            "absences": 3,
            "schoolsup": "yes",
            "paid": "yes",
            "G1": 10,
            "G2": 14,
        },
    },
    {
        "id": "balanced_allrounder",
        "name": "Balanced All-Rounder",
        "badge": "Steady",
        "description": "Healthy social balance, extracurriculars, and steady B-level scores.",
        "student": {
            **DEFAULT_STUDENT,
            "studytime": 2,
            "activities": "yes",
            "freetime": 3,
            "goout": 3,
            "health": 5,
            "absences": 4,
            "G1": 12,
            "G2": 12,
        },
    },
]


def _load_dir_models(directory: Path) -> dict[str, Any]:
    loaded = {}
    for key, filename in MODEL_FILES.items():
        path = directory / filename
        if path.exists():
            loaded[key] = joblib.load(path)
    return loaded


def ensure_artifacts():
    """Auto-train models if artifacts are missing on cold deploy."""
    required = [MODEL_DIR / f for f in MODEL_FILES.values()] + [
        EARLY_MODEL_DIR / f for f in MODEL_FILES.values()
    ]
    if all(p.exists() for p in required) and (MODEL_DIR / "metrics.json").exists():
        return
    scripts_dir = str(ROOT / "scripts")
    if scripts_dir not in sys.path:
        sys.path.insert(0, scripts_dir)
    from train import train_all  # type: ignore

    train_all()


def load_artifacts():
    ensure_artifacts()
    full_models = _load_dir_models(MODEL_DIR)
    early_models = _load_dir_models(EARLY_MODEL_DIR)

    metrics_path = MODEL_DIR / "metrics.json"
    info_path = MODEL_DIR / "feature_info.json"
    importance_path = MODEL_DIR / "feature_importance.json"

    metrics = json.loads(metrics_path.read_text()) if metrics_path.exists() else {}
    info = json.loads(info_path.read_text()) if info_path.exists() else {}
    importances = (
        json.loads(importance_path.read_text()) if importance_path.exists() else {}
    )
    return {"full": full_models, "early": early_models}, metrics, info, importances


def get_feature_columns(feature_info: dict, mode: str) -> list[str]:
    if mode == "early" and feature_info.get("early_feature_columns"):
        return feature_info["early_feature_columns"]
    return feature_info.get("feature_columns", [])


def sanitize_student_record(
    student: dict[str, Any], feature_columns: list[str], numeric_columns: list[str]
) -> dict[str, Any]:
    missing = [col for col in feature_columns if col not in student]
    if missing:
        raise ValueError(f"Missing required feature(s): {', '.join(missing)}")

    cleaned: dict[str, Any] = {}
    num_set = set(numeric_columns)
    for col in feature_columns:
        val = student[col]
        if col in num_set:
            try:
                num = float(val)
                if math.isnan(num):
                    raise ValueError(f"Invalid numeric value for {col}")
                cleaned[col] = num
            except (TypeError, ValueError) as exc:
                raise ValueError(f"Feature '{col}' must be numeric") from exc
        else:
            cleaned[col] = str(val)
    return cleaned


def predict_one(model, student: dict, feature_columns: list[str]) -> float:
    missing = [col for col in feature_columns if col not in student]
    if missing:
        raise ValueError(f"Missing required feature(s): {', '.join(missing)}")
    frame = pd.DataFrame([{col: student[col] for col in feature_columns}])
    return float(model.predict(frame)[0])


def grade_to_letter(grade: float) -> str:
    if grade >= 18:
        return "A+"
    if grade >= 16:
        return "A"
    if grade >= 14:
        return "B+"
    if grade >= 12:
        return "B"
    if grade >= 10:
        return "C"
    if grade >= 8:
        return "D"
    return "F"


def grade_to_gpa(grade: float) -> float:
    pct = max(0.0, min(100.0, (grade / 20.0) * 100.0))
    if pct >= 90:
        return 4.0
    if pct >= 80:
        return round(3.5 + (pct - 80) * 0.05, 2)
    if pct >= 70:
        return round(3.0 + (pct - 70) * 0.05, 2)
    if pct >= 60:
        return round(2.3 + (pct - 60) * 0.07, 2)
    if pct >= 50:
        return round(1.5 + (pct - 50) * 0.08, 2)
    return round(max(0.0, pct / 50.0 * 1.4), 2)


def classify_grade(grade: float) -> tuple[str, str]:
    if grade >= 16:
        return "Excellent", "Low"
    if grade >= 12:
        return "Good", "Low"
    if grade >= 10:
        return "Average", "Moderate"
    return "Needs improvement", "High"


def estimate_pass_probability(predictions: dict[str, float], ref_grade: float) -> int:
    vals = list(predictions.values()) or [ref_grade]
    spread = float(np.std(vals)) if len(vals) > 1 else 1.5
    scale = max(1.2, spread + 1.0)
    # Logistic curve centered at passing threshold 10.0/20
    prob = 1.0 / (1.0 + math.exp(-(ref_grade - 9.8) / scale))
    return int(round(max(2.0, min(99.0, prob * 100.0))))


def build_recommendations(student: dict[str, Any], grade: float, mode: str) -> list[dict[str, str]]:
    recs: list[dict[str, str]] = []
    absences = float(student.get("absences", 0))
    studytime = float(student.get("studytime", 2))
    failures = float(student.get("failures", 0))
    dalc = float(student.get("Dalc", 1))
    walc = float(student.get("Walc", 1))
    goout = float(student.get("goout", 3))
    schoolsup = str(student.get("schoolsup", "no"))
    higher = str(student.get("higher", "yes"))

    if absences >= 10:
        recs.append({
            "area": "Attendance",
            "priority": "High",
            "action": f"Reduce absences (currently {int(absences)}). Missing 10+ classes strongly correlates with lower final scores; set a weekly attendance check-in.",
        })
    elif absences >= 5:
        recs.append({
            "area": "Attendance",
            "priority": "Medium",
            "action": f"Keep absences under control ({int(absences)} logged). Pair missed lessons with peer notes within 48 hours.",
        })

    if studytime <= 1:
        recs.append({
            "area": "Study Habits",
            "priority": "High",
            "action": "Weekly study time is under 2 hours. Increasing to 2–5 hours/week using structured 45-minute blocks is the highest-leverage habit shift.",
        })
    elif studytime == 2 and grade < 14:
        recs.append({
            "area": "Study Habits",
            "priority": "Medium",
            "action": "Stepping up from 2–5 hrs to 5–10 hrs/week of active practice problems can add +1 to +2 grade points.",
        })

    if failures >= 1:
        recs.append({
            "area": "Academic Recovery",
            "priority": "High",
            "action": f"With {int(failures)} prior class failure(s), focus on foundational prerequisites and targeted tutoring early.",
        })

    if mode == "full" and "G1" in student and "G2" in student:
        g1 = float(student["G1"])
        g2 = float(student["G2"])
        if g2 < g1 - 1:
            recs.append({
                "area": "Momentum",
                "priority": "High",
                "action": f"Mid-term drop detected (G1: {g1:.0f} → G2: {g2:.0f}). Review recent test errors immediately before final exams.",
            })
        elif g2 > g1 + 1:
            recs.append({
                "area": "Momentum",
                "priority": "Positive",
                "action": f"Strong upward trend (G1: {g1:.0f} → G2: {g2:.0f}). Maintain current study rhythm through finals.",
            })

    if dalc >= 3 or walc >= 4 or goout >= 4:
        recs.append({
            "area": "Lifestyle Balance",
            "priority": "Medium",
            "action": "High social/going-out frequency or alcohol intake can erode exam focus. Reserve pre-exam evenings for rest and light review.",
        })

    if grade < 11 and schoolsup == "no":
        recs.append({
            "area": "Support",
            "priority": "Medium",
            "action": "Consider enrolling in extra school educational support or peer study groups.",
        })

    if higher == "no":
        recs.append({
            "area": "Goal Setting",
            "priority": "Low",
            "action": "Clarifying post-secondary or career milestones often boosts intrinsic motivation and long-term consistency.",
        })

    if not recs:
        recs.append({
            "area": "Performance",
            "priority": "Positive",
            "action": "Strong profile across attendance, habits, and support. Focus on mock exams and spaced repetition to lock in top marks.",
        })

    return recs[:5]


def build_driver_insights(student: dict[str, Any], mode: str) -> list[dict[str, str]]:
    drivers = []
    if mode == "full" and "G2" in student:
        g2 = float(student["G2"])
        drivers.append({
            "factor": "Second Period Grade (G2)",
            "value": f"{g2:.0f}/20",
            "impact": "Positive" if g2 >= 12 else "Neutral" if g2 >= 10 else "Risk",
        })
    if mode == "full" and "G1" in student:
        g1 = float(student["G1"])
        drivers.append({
            "factor": "First Period Grade (G1)",
            "value": f"{g1:.0f}/20",
            "impact": "Positive" if g1 >= 12 else "Neutral" if g1 >= 10 else "Risk",
        })

    failures = int(float(student.get("failures", 0)))
    drivers.append({
        "factor": "Past Failures",
        "value": str(failures),
        "impact": "Positive" if failures == 0 else "Risk",
    })
    absences = int(float(student.get("absences", 0)))
    drivers.append({
        "factor": "Absences",
        "value": f"{absences} days",
        "impact": "Positive" if absences <= 4 else "Neutral" if absences <= 9 else "Risk",
    })
    studytime = int(float(student.get("studytime", 2)))
    study_map = {1: "<2 hrs/wk", 2: "2–5 hrs/wk", 3: "5–10 hrs/wk", 4: ">10 hrs/wk"}
    drivers.append({
        "factor": "Weekly Study Time",
        "value": study_map.get(studytime, str(studytime)),
        "impact": "Positive" if studytime >= 3 else "Neutral" if studytime == 2 else "Risk",
    })
    higher = str(student.get("higher", "yes"))
    drivers.append({
        "factor": "Higher Education Goal",
        "value": "Yes" if higher == "yes" else "No",
        "impact": "Positive" if higher == "yes" else "Risk",
    })
    return drivers


def run_prediction(
    models_by_mode: dict[str, dict[str, Any]],
    feature_info: dict,
    student: dict[str, Any],
    model_choice: str = "compare",
    mode: str = "full",
) -> dict[str, Any]:
    mode_models = models_by_mode.get(mode, {})
    if not mode_models:
        raise ValueError(f"Models for mode '{mode}' are not loaded.")

    features = get_feature_columns(feature_info, mode)
    numeric_cols = (
        feature_info.get("early_numeric_columns", [])
        if mode == "early"
        else feature_info.get("numeric_columns", [])
    )
    cleaned = sanitize_student_record(student, features, numeric_cols)

    names = list(mode_models.keys()) if model_choice == "compare" else [model_choice]
    for name in names:
        if name not in mode_models:
            raise KeyError(f"Model not available: {name}")

    predictions = {
        name: round(max(0.0, min(20.0, predict_one(mode_models[name], cleaned, features))), 2)
        for name in names
    }

    best_for_mode = feature_info.get("best_models", {}).get(mode, "random_forest")
    if model_choice == "compare":
        reference_model = best_for_mode if best_for_mode in predictions else names[0]
    else:
        reference_model = names[0]

    grade = round(max(0.0, min(20.0, float(predictions[reference_model]))), 2)
    category, risk_level = classify_grade(grade)

    vals = list(predictions.values())
    return {
        "mode": mode,
        "predictions": predictions,
        "reference_model": reference_model,
        "reference_prediction": grade,
        "percentage": round((grade / 20.0) * 100.0, 1),
        "gpa_4_scale": grade_to_gpa(grade),
        "letter_grade": grade_to_letter(grade),
        "category": category,
        "risk_level": risk_level,
        "pass_probability": estimate_pass_probability(predictions, grade),
        "model_spread": {
            "min": round(min(vals), 2),
            "max": round(max(vals), 2),
            "std": round(float(np.std(vals)), 2),
        },
        "drivers": build_driver_insights(cleaned, mode),
        "recommendations": build_recommendations(cleaned, grade, mode),
        "note": "AI forecast calibrated on UCI Student Performance patterns; combine with educator judgement.",
    }


def simulate_what_if(
    models_by_mode: dict[str, dict[str, Any]],
    feature_info: dict,
    baseline: dict[str, Any],
    changes: dict[str, Any],
    model_choice: str = "compare",
    mode: str = "full",
    target_grade: float = 14.0,
) -> dict[str, Any]:
    base_res = run_prediction(models_by_mode, feature_info, baseline, model_choice, mode)
    modified = {**baseline, **changes}
    sim_res = run_prediction(models_by_mode, feature_info, modified, model_choice, mode)

    delta = round(sim_res["reference_prediction"] - base_res["reference_prediction"], 2)

    # Single-lever sensitivity probes from the baseline
    probes = [
        ("Increase Study Time (+1 level)", {"studytime": min(4, int(float(baseline.get("studytime", 2))) + 1)}),
        ("Zero Absences (0 days)", {"absences": 0}),
        ("Add School Support (yes)", {"schoolsup": "yes"}),
        ("Lower Going Out (-1 level)", {"goout": max(1, int(float(baseline.get("goout", 3))) - 1)}),
    ]
    if mode == "full":
        probes.append(("Improve G2 by +2 pts", {"G2": min(20, float(baseline.get("G2", 12)) + 2)}))
        probes.append(("Improve G1 by +2 pts", {"G1": min(20, float(baseline.get("G1", 12)) + 2)}))

    sensitivity = []
    ref_model = base_res["reference_model"]
    for label, override in probes:
        probe_student = {**baseline, **override}
        probe_res = run_prediction(models_by_mode, feature_info, probe_student, ref_model, mode)
        probe_delta = round(probe_res["reference_prediction"] - base_res["reference_prediction"], 2)
        sensitivity.append({
            "lever": label,
            "predicted": probe_res["reference_prediction"],
            "delta": probe_delta,
        })
    sensitivity.sort(key=lambda item: item["delta"], reverse=True)

    return {
        "mode": mode,
        "baseline": base_res,
        "simulated": sim_res,
        "delta": delta,
        "target_grade": target_grade,
        "gap_to_target": round(target_grade - sim_res["reference_prediction"], 2),
        "target_met": sim_res["reference_prediction"] >= target_grade,
        "sensitivity": sensitivity,
    }


def predict_batch(
    models_by_mode: dict[str, dict[str, Any]],
    feature_info: dict,
    rows: list[dict[str, Any]],
    model_choice: str = "random_forest",
    mode: str = "full",
) -> dict[str, Any]:
    mode_models = models_by_mode.get(mode, {})
    if not mode_models:
        raise ValueError(f"Models for mode '{mode}' are not loaded.")

    chosen = (
        feature_info.get("best_models", {}).get(mode, "random_forest")
        if model_choice == "compare"
        else model_choice
    )
    if chosen not in mode_models:
        raise KeyError(f"Model not available: {chosen}")

    features = get_feature_columns(feature_info, mode)
    numeric_cols = set(
        feature_info.get("early_numeric_columns", [])
        if mode == "early"
        else feature_info.get("numeric_columns", [])
    )

    normalized_rows = []
    display_meta = []
    for idx, row in enumerate(rows):
        merged = {**DEFAULT_STUDENT, **row}
        cleaned = {}
        for col in features:
            val = merged.get(col, DEFAULT_STUDENT.get(col))
            if col in numeric_cols:
                try:
                    cleaned[col] = float(val)
                except (TypeError, ValueError):
                    cleaned[col] = float(DEFAULT_STUDENT.get(col, 0))
            else:
                cleaned[col] = str(val)
        normalized_rows.append(cleaned)
        display_meta.append({
            "row_index": idx + 1,
            "student_id": str(row.get("student_id") or row.get("name") or f"STU-{idx + 1:03d}"),
            "school": cleaned.get("school", "GP"),
            "studytime": int(cleaned.get("studytime", 2)),
            "absences": int(cleaned.get("absences", 0)),
            "failures": int(cleaned.get("failures", 0)),
            "G1": cleaned.get("G1"),
            "G2": cleaned.get("G2"),
        })

    frame = pd.DataFrame(normalized_rows, columns=features)
    raw_preds = mode_models[chosen].predict(frame)

    results = []
    grades = []
    for meta, pred in zip(display_meta, raw_preds):
        grade = round(max(0.0, min(20.0, float(pred))), 2)
        category, risk_level = classify_grade(grade)
        grades.append(grade)
        results.append({
            **meta,
            "predicted_g3": grade,
            "percentage": round((grade / 20.0) * 100.0, 1),
            "letter_grade": grade_to_letter(grade),
            "category": category,
            "risk_level": risk_level,
        })

    at_risk = sum(1 for r in results if r["predicted_g3"] < 10.0)
    high_achievers = sum(1 for r in results if r["predicted_g3"] >= 16.0)
    pass_count = len(results) - at_risk

    bins = [
        {"band": "0–9 (At Risk)", "count": sum(1 for g in grades if g < 10)},
        {"band": "10–11 (Average)", "count": sum(1 for g in grades if 10 <= g < 12)},
        {"band": "12–15 (Good)", "count": sum(1 for g in grades if 12 <= g < 16)},
        {"band": "16–20 (Excellent)", "count": sum(1 for g in grades if g >= 16)},
    ]

    return {
        "mode": mode,
        "model": chosen,
        "total_students": len(results),
        "average_predicted_g3": round(float(np.mean(grades)), 2),
        "median_predicted_g3": round(float(np.median(grades)), 2),
        "pass_rate_percent": round((pass_count / len(results)) * 100.0, 1),
        "at_risk_count": at_risk,
        "high_achievers_count": high_achievers,
        "distribution": bins,
        "students": results,
    }


def compute_dataset_analytics() -> dict[str, Any]:
    if not DATA_PATH.exists():
        return {}
    df = pd.read_csv(DATA_PATH, sep=";")

    study_labels = {1: "<2 hrs", 2: "2–5 hrs", 3: "5–10 hrs", 4: ">10 hrs"}
    study_breakdown = []
    for lvl, grp in df.groupby("studytime"):
        study_breakdown.append({
            "level": int(lvl),
            "label": study_labels.get(int(lvl), str(lvl)),
            "count": int(len(grp)),
            "avg_g3": round(float(grp["G3"].mean()), 2),
            "pass_rate": round(float((grp["G3"] >= 10).mean() * 100), 1),
        })

    absence_buckets = [
        ("0 days", df["absences"] == 0),
        ("1–4 days", (df["absences"] >= 1) & (df["absences"] <= 4)),
        ("5–10 days", (df["absences"] >= 5) & (df["absences"] <= 10)),
        ("11–20 days", (df["absences"] >= 11) & (df["absences"] <= 20)),
        ("20+ days", df["absences"] > 20),
    ]
    absences_breakdown = []
    for label, mask in absence_buckets:
        sub = df.loc[mask]
        if len(sub):
            absences_breakdown.append({
                "bucket": label,
                "count": int(len(sub)),
                "avg_g3": round(float(sub["G3"].mean()), 2),
                "pass_rate": round(float((sub["G3"] >= 10).mean() * 100), 1),
            })

    support_factors = []
    for col, title in [
        ("higher", "Wants Higher Ed"),
        ("internet", "Home Internet"),
        ("schoolsup", "School Support"),
        ("famsup", "Family Support"),
        ("paid", "Extra Paid Classes"),
        ("activities", "Extracurriculars"),
    ]:
        yes_g3 = df.loc[df[col] == "yes", "G3"].mean()
        no_g3 = df.loc[df[col] == "no", "G3"].mean()
        support_factors.append({
            "factor": title,
            "yes_avg": round(float(yes_g3), 2),
            "no_avg": round(float(no_g3), 2),
        })

    alcohol_breakdown = []
    for lvl, grp in df.groupby("Walc"):
        alcohol_breakdown.append({
            "level": f"Level {int(lvl)}",
            "avg_g3": round(float(grp["G3"].mean()), 2),
            "count": int(len(grp)),
        })

    period_progression = [
        {"period": "Period 1 (G1)", "average": round(float(df["G1"].mean()), 2)},
        {"period": "Period 2 (G2)", "average": round(float(df["G2"].mean()), 2)},
        {"period": "Final (G3)", "average": round(float(df["G3"].mean()), 2)},
    ]

    numeric_df = df.select_dtypes(include=["number"])
    corrs = numeric_df.corr(numeric_only=True)["G3"].drop("G3", errors="ignore").dropna()
    top_correlations = [
        {"feature": col, "correlation": round(float(val), 3)}
        for col, val in corrs.reindex(corrs.abs().sort_values(ascending=False).index).head(10).items()
    ]

    return {
        "study_time_impact": study_breakdown,
        "absences_impact": absences_breakdown,
        "support_factors": support_factors,
        "weekend_alcohol_impact": alcohol_breakdown,
        "period_progression": period_progression,
        "top_correlations": top_correlations,
    }


def get_sample_students(limit: int = 25) -> list[dict[str, Any]]:
    if not DATA_PATH.exists():
        return [p["student"] for p in PRESETS]
    df = pd.read_csv(DATA_PATH, sep=";")
    sample = df.sample(n=min(limit, len(df)), random_state=42).drop(columns=["G3"], errors="ignore")
    records = sample.to_dict(orient="records")
    for idx, rec in enumerate(records, start=1):
        rec["student_id"] = f"STU-{idx:03d}"
    return records


def get_random_student() -> dict[str, Any]:
    if not DATA_PATH.exists():
        return DEFAULT_STUDENT
    df = pd.read_csv(DATA_PATH, sep=";")
    row = df.sample(n=1).drop(columns=["G3"], errors="ignore").iloc[0].to_dict()
    return {
        k: (int(v) if isinstance(v, (np.integer, int)) else float(v) if isinstance(v, (np.floating, float)) else str(v))
        for k, v in row.items()
    }
