import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function AnalyticsPage({ analytics }) {
  const [importanceMode, setImportanceMode] = useState("full");

  if (!analytics) {
    return (
      <section className="content">
        <div className="panel">Analytics data is loading or unavailable.</div>
      </section>
    );
  }

  const featureImportance =
    analytics.feature_importance?.[importanceMode]?.slice(0, 10) || [];

  return (
    <section className="content">
      <div className="page-intro">
        <span className="eyebrow">DATA EXPLORER &amp; EXPLAINABILITY</span>
        <h2>What actually drives academic outcomes?</h2>
        <p>
          Explore empirical patterns across study habits, attendance, support
          systems, and machine learning feature importance.
        </p>
      </div>

      <div className="charts-grid">
        <div className="panel chart-panel">
          <h3>Study Time vs. Average Final Grade</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={analytics.study_time_impact || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} />
              <YAxis domain={[0, 20]} stroke="var(--text-muted)" fontSize={11} />
              <Tooltip />
              <Bar dataKey="avg_g3" name="Avg G3 (/20)" fill="#6366f1" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="panel chart-panel">
          <h3>Absences vs. Average Final Grade</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={analytics.absences_impact || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="bucket" stroke="var(--text-muted)" fontSize={11} />
              <YAxis domain={[0, 20]} stroke="var(--text-muted)" fontSize={11} />
              <Tooltip />
              <Bar dataKey="avg_g3" name="Avg G3 (/20)" fill="#f59e0b" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="panel chart-panel">
          <h3>Support &amp; Aspiration Factors (Yes vs No)</h3>
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={analytics.support_factors || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="factor" stroke="var(--text-muted)" fontSize={10} />
              <YAxis domain={[0, 20]} stroke="var(--text-muted)" fontSize={11} />
              <Tooltip />
              <Legend />
              <Bar dataKey="yes_avg" name="Yes (Avg G3)" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="no_avg" name="No (Avg G3)" fill="#94a3b8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="panel chart-panel">
          <h3>Term Progression (G1 → G2 → G3)</h3>
          <ResponsiveContainer width="100%" height={270}>
            <LineChart data={analytics.period_progression || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="period" stroke="var(--text-muted)" fontSize={11} />
              <YAxis domain={[8, 14]} stroke="var(--text-muted)" fontSize={11} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="average"
                name="Cohort Mean"
                stroke="#6366f1"
                strokeWidth={3}
                dot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="charts-grid" style={{ marginTop: 20 }}>
        <div className="panel chart-panel">
          <div className="panel-header-inline">
            <h3>Top ML Feature Importance (%)</h3>
            <div className="mode-switch compact">
              <button
                className={importanceMode === "full" ? "active" : ""}
                onClick={() => setImportanceMode("full")}
              >
                Full-Term
              </button>
              <button
                className={importanceMode === "early" ? "active" : ""}
                onClick={() => setImportanceMode("early")}
              >
                Early-Term
              </button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={290}>
            <BarChart
              data={featureImportance}
              layout="vertical"
              margin={{ left: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
              <XAxis type="number" stroke="var(--text-muted)" fontSize={11} />
              <YAxis
                dataKey="feature"
                type="category"
                width={90}
                stroke="var(--text-muted)"
                fontSize={11}
              />
              <Tooltip />
              <Bar dataKey="importance" name="Importance (%)" fill="#8b5cf6" radius={[0, 7, 7, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="panel">
          <h3>Top Numeric Correlations with Final Grade (G3)</h3>
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Pearson r</th>
                  <th>Direction</th>
                </tr>
              </thead>
              <tbody>
                {(analytics.top_correlations || []).map((c) => (
                  <tr key={c.feature}>
                    <td>
                      <b>{c.feature}</b>
                    </td>
                    <td>{c.correlation}</td>
                    <td>
                      <span
                        className={`pill ${
                          c.correlation >= 0 ? "pill-emerald" : "pill-rose"
                        }`}
                      >
                        {c.correlation >= 0 ? "Positive" : "Negative"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
