import React, { useMemo, useState } from "react";
import { Award, CheckCircle2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MODEL_DESCRIPTIONS, MODEL_LABELS } from "../constants";

export default function ModelsPage({ metrics }) {
  const [evalMode, setEvalMode] = useState("full");

  const activeMetrics = useMemo(() => {
    if (!metrics) return {};
    if (metrics.modes && metrics.modes[evalMode]) return metrics.modes[evalMode];
    return metrics;
  }, [metrics, evalMode]);

  const bestModel = metrics?.best_models?.[evalMode];

  const rows = useMemo(
    () =>
      Object.entries(activeMetrics)
        .filter(([, v]) => v && typeof v.r2 === "number")
        .map(([key, v]) => ({
          key,
          model: MODEL_LABELS[key] || key,
          mae: v.mae,
          rmse: v.rmse,
          mse: v.mse,
          r2: v.r2,
          cv_r2: v.cv_r2,
        })),
    [activeMetrics]
  );

  return (
    <section className="content">
      <div className="page-intro-row">
        <div>
          <span className="eyebrow">MODEL BENCHMARKING LAB</span>
          <h2>5-Model Evaluation &amp; Cross-Validation</h2>
          <p>
            All pipelines bundle imputation, scaling, and one-hot encoding inside
            scikit-learn to prevent data leakage.
          </p>
        </div>
        <div className="mode-switch">
          <button
            className={evalMode === "full" ? "active" : ""}
            onClick={() => setEvalMode("full")}
          >
            Full-Term (G1 &amp; G2)
          </button>
          <button
            className={evalMode === "early" ? "active" : ""}
            onClick={() => setEvalMode("early")}
          >
            Early-Term (No G1/G2)
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Algorithm</th>
                <th>MAE ↓</th>
                <th>RMSE ↓</th>
                <th>MSE ↓</th>
                <th>Test R² ↑</th>
                <th>5-Fold CV R² ↑</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>
                    <div className="model-name-cell">
                      <b>{r.model}</b>
                      {r.key === bestModel && (
                        <span className="pill pill-emerald">
                          <Award size={12} /> Best R²
                        </span>
                      )}
                    </div>
                  </td>
                  <td>{Number(r.mae).toFixed(3)}</td>
                  <td>{Number(r.rmse).toFixed(3)}</td>
                  <td>{Number(r.mse).toFixed(3)}</td>
                  <td>
                    <b>{Number(r.r2).toFixed(3)}</b>
                  </td>
                  <td>{r.cv_r2 !== undefined ? Number(r.cv_r2).toFixed(3) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="charts-grid" style={{ marginTop: 20 }}>
        <div className="panel chart-panel">
          <h3>R² Explained Variance (Higher is Better)</h3>
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="model" stroke="var(--text-muted)" fontSize={10} />
              <YAxis stroke="var(--text-muted)" fontSize={11} />
              <Tooltip />
              <Bar dataKey="r2" name="Test R²" fill="#6366f1" radius={[7, 7, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="panel chart-panel">
          <h3>Prediction Error RMSE (Lower is Better)</h3>
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="model" stroke="var(--text-muted)" fontSize={10} />
              <YAxis stroke="var(--text-muted)" fontSize={11} />
              <Tooltip />
              <Bar dataKey="rmse" name="RMSE (pts)" fill="#10b981" radius={[7, 7, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="algo-cards">
        {rows.map((r) => (
          <div className="panel algo-card" key={r.key}>
            <div className="algo-head">
              <CheckCircle2 size={18} />
              <h4>{r.model}</h4>
            </div>
            <p>{MODEL_DESCRIPTIONS[r.key] || ""}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
