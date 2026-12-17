from fastapi.testclient import TestClient
from app.main import app
from app.ml_service import DEFAULT_STUDENT

client = TestClient(app)


def test_health_and_ping_endpoints():
    ping_res = client.get("/api/ping")
    assert ping_res.status_code == 200
    assert ping_res.json()["status"] == "ok"

    head_res = client.head("/api/ping")
    assert head_res.status_code == 200

    healthz_res = client.get("/healthz")
    assert healthz_res.status_code == 200

    health_res = client.get("/api/health")
    assert health_res.status_code == 200
    body = health_res.json()
    assert "ready" in body
    assert body["ready"] is True
    assert len(body["models_loaded"]) == 5
    assert len(body["early_models_loaded"]) == 5


def test_metadata_modes():
    full_meta = client.get("/api/metadata?mode=full")
    assert full_meta.status_code == 200
    full_names = {f["name"] for f in full_meta.json()["fields"]}
    assert "G1" in full_names and "G2" in full_names

    early_meta = client.get("/api/metadata?mode=early")
    assert early_meta.status_code == 200
    early_names = {f["name"] for f in early_meta.json()["fields"]}
    assert "G1" not in early_names and "G2" not in early_names


def test_metrics_summary_and_analytics():
    metrics_res = client.get("/api/metrics")
    assert metrics_res.status_code == 200
    assert "modes" in metrics_res.json()
    assert "gradient_boosting" in metrics_res.json()["modes"]["full"]

    summary_res = client.get("/api/summary")
    assert summary_res.status_code == 200
    assert summary_res.json()["rows"] > 300

    analytics_res = client.get("/api/analytics")
    assert analytics_res.status_code == 200
    data = analytics_res.json()
    assert len(data["study_time_impact"]) >= 4
    assert "feature_importance" in data


def test_predict_full_and_early():
    full_res = client.post(
        "/api/predict",
        json={"model": "compare", "mode": "full", "student": DEFAULT_STUDENT},
    )
    assert full_res.status_code == 200
    full_body = full_res.json()
    assert len(full_body["predictions"]) == 5
    assert 0 <= full_body["reference_prediction"] <= 20
    assert full_body["risk_level"] in {"Low", "Moderate", "High"}
    assert len(full_body["recommendations"]) >= 1

    early_student = {k: v for k, v in DEFAULT_STUDENT.items() if k not in ("G1", "G2")}
    early_res = client.post(
        "/api/predict",
        json={"model": "compare", "mode": "early", "student": early_student},
    )
    assert early_res.status_code == 200
    assert early_res.json()["mode"] == "early"


def test_what_if_simulator():
    res = client.post(
        "/api/what-if",
        json={
            "mode": "full",
            "model": "compare",
            "baseline": DEFAULT_STUDENT,
            "changes": {"studytime": 4, "absences": 0, "G2": 16},
            "target_grade": 15.0,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert "delta" in body
    assert len(body["sensitivity"]) >= 4
    assert body["simulated"]["reference_prediction"] >= body["baseline"]["reference_prediction"]


def test_batch_json_and_csv():
    batch_res = client.post(
        "/api/predict/batch",
        json={
            "mode": "full",
            "model": "random_forest",
            "students": [
                {**DEFAULT_STUDENT, "student_id": "A1", "G1": 16, "G2": 17},
                {**DEFAULT_STUDENT, "student_id": "A2", "G1": 7, "G2": 6, "absences": 20},
            ],
        },
    )
    assert batch_res.status_code == 200
    batch_body = batch_res.json()
    assert batch_body["total_students"] == 2
    assert len(batch_body["students"]) == 2

    csv_sample = client.get("/api/sample-csv")
    assert csv_sample.status_code == 200
    upload_res = client.post(
        "/api/predict/batch-csv",
        data={"mode": "full", "model": "random_forest"},
        files={"file": ("cohort.csv", csv_sample.content, "text/csv")},
    )
    assert upload_res.status_code == 200
    assert upload_res.json()["total_students"] == 25


def test_root_and_spa_fallback():
    res = client.get("/")
    assert res.status_code == 200
    missing_api = client.get("/api/does-not-exist")
    assert missing_api.status_code == 404

