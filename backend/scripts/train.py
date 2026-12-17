from pathlib import Path
import json
import sys

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "student-mat.csv"
MODEL_DIR = ROOT / "models"
EARLY_MODEL_DIR = MODEL_DIR / "early"
TARGET = "G3"


def make_one_hot_encoder():
    # Compatible with scikit-learn versions before and after 1.2.
    try:
        return OneHotEncoder(handle_unknown="ignore", sparse_output=False)
    except TypeError:
        return OneHotEncoder(handle_unknown="ignore", sparse=False)


def build_preprocessor(X: pd.DataFrame):
    numeric_cols = X.select_dtypes(include=["number"]).columns.tolist()
    categorical_cols = X.select_dtypes(exclude=["number"]).columns.tolist()

    numeric_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    categorical_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", make_one_hot_encoder()),
    ])
    preprocess = ColumnTransformer([
        ("numeric", numeric_pipe, numeric_cols),
        ("categorical", categorical_pipe, categorical_cols),
    ])
    return preprocess, numeric_cols, categorical_cols


def build_estimators():
    return {
        "linear_regression": LinearRegression(),
        "ridge_regression": Ridge(alpha=3.0),
        "decision_tree": DecisionTreeRegressor(
            max_depth=5, min_samples_leaf=4, random_state=42
        ),
        "random_forest": RandomForestRegressor(
            n_estimators=180,
            max_depth=12,
            min_samples_leaf=2,
            random_state=42,
            n_jobs=1,
        ),
        "gradient_boosting": GradientBoostingRegressor(
            n_estimators=150,
            learning_rate=0.05,
            max_depth=3,
            subsample=0.9,
            random_state=42,
        ),
    }


def extract_feature_importance(pipeline: Pipeline, numeric_cols: list[str], categorical_cols: list[str]) -> list[dict]:
    """Aggregate transformed feature importances back to original input feature names."""
    preprocessor = pipeline.named_steps["preprocessor"]
    estimator = pipeline.named_steps["model"]

    if hasattr(estimator, "feature_importances_"):
        raw_scores = np.asarray(estimator.feature_importances_, dtype=float)
    elif hasattr(estimator, "coef_"):
        raw_scores = np.abs(np.asarray(estimator.coef_, dtype=float))
    else:
        return []

    ohe = preprocessor.named_transformers_["categorical"].named_steps["onehot"]
    cat_feature_names = []
    if categorical_cols:
        for col, cats in zip(categorical_cols, ohe.categories_):
            for _ in cats:
                cat_feature_names.append(col)

    mapped_names = list(numeric_cols) + cat_feature_names
    aggregated: dict[str, float] = {}
    for feat_name, score in zip(mapped_names, raw_scores):
        aggregated[feat_name] = aggregated.get(feat_name, 0.0) + float(score)

    total = sum(aggregated.values()) or 1.0
    items = [
        {"feature": feat, "importance": round((val / total) * 100, 2)}
        for feat, val in aggregated.items()
    ]
    items.sort(key=lambda x: x["importance"], reverse=True)
    return items


def train_suite(X: pd.DataFrame, y: pd.Series, out_dir: Path, label: str):
    out_dir.mkdir(parents=True, exist_ok=True)
    preprocess, numeric_cols, categorical_cols = build_preprocessor(X)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42
    )

    estimators = build_estimators()
    metrics = {}
    importances = {}

    for name, estimator in estimators.items():
        pipeline = Pipeline([
            ("preprocessor", preprocess),
            ("model", estimator),
        ])
        pipeline.fit(X_train, y_train)
        pred = pipeline.predict(X_test)
        mse = mean_squared_error(y_test, pred)
        cv_scores = cross_val_score(pipeline, X, y, cv=5, scoring="r2")

        metrics[name] = {
            "mae": round(float(mean_absolute_error(y_test, pred)), 4),
            "mse": round(float(mse), 4),
            "rmse": round(float(np.sqrt(mse)), 4),
            "r2": round(float(r2_score(y_test, pred)), 4),
            "cv_r2": round(float(np.mean(cv_scores)), 4),
        }
        joblib.dump(pipeline, out_dir / f"{name}.joblib", compress=3)
        importances[name] = extract_feature_importance(pipeline, numeric_cols, categorical_cols)
        print(f"[{label}] {name}: {metrics[name]}")

    best_model = max(metrics.items(), key=lambda item: item[1]["r2"])[0]
    return metrics, importances, best_model, numeric_cols, categorical_cols


def train_all():
    if not DATA_PATH.exists():
        print("Dataset not found. Attempting download...")
        try:
            from download_data import main as download_main
            download_main()
        except Exception as exc:
            print(f"Dataset missing and download failed: {exc}")
            sys.exit(1)

    df = pd.read_csv(DATA_PATH, sep=";").drop_duplicates()
    if TARGET not in df.columns:
        raise ValueError(f"Target column {TARGET!r} is missing.")

    X_full = df.drop(columns=[TARGET]).copy()
    y = pd.to_numeric(df[TARGET], errors="coerce")
    valid = y.notna()
    X_full, y = X_full.loc[valid], y.loc[valid]
    X_early = X_full.drop(columns=["G1", "G2"], errors="ignore")

    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    full_metrics, full_importances, best_full, full_num, full_cat = train_suite(
        X_full, y, MODEL_DIR, "full"
    )
    early_metrics, early_importances, best_early, early_num, early_cat = train_suite(
        X_early, y, EARLY_MODEL_DIR, "early"
    )

    combined_metrics = {
        **full_metrics,
        "modes": {
            "full": full_metrics,
            "early": early_metrics,
        },
        "best_models": {
            "full": best_full,
            "early": best_early,
        },
    }
    (MODEL_DIR / "metrics.json").write_text(json.dumps(combined_metrics, indent=2))

    feature_info = {
        "target": TARGET,
        "target_min": float(y.min()),
        "target_max": float(y.max()),
        "feature_columns": X_full.columns.tolist(),
        "numeric_columns": full_num,
        "categorical_columns": full_cat,
        "early_feature_columns": X_early.columns.tolist(),
        "early_numeric_columns": early_num,
        "early_categorical_columns": early_cat,
        "drop_early_grades": False,
        "rows": int(len(df)),
        "best_models": {
            "full": best_full,
            "early": best_early,
        },
    }
    (MODEL_DIR / "feature_info.json").write_text(json.dumps(feature_info, indent=2))

    importance_payload = {
        "full": full_importances.get(best_full, []),
        "early": early_importances.get(best_early, []),
        "by_model": {
            "full": full_importances,
            "early": early_importances,
        },
    }
    (MODEL_DIR / "feature_importance.json").write_text(json.dumps(importance_payload, indent=2))
    print(f"\nSaved all trained pipelines (full + early), metrics, and importances in {MODEL_DIR}")


if __name__ == "__main__":
    train_all()
