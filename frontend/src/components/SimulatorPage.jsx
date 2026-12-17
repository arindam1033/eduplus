import React, { useEffect, useState } from "react";
import { RotateCcw, SlidersHorizontal, Target, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { API_BASE, gradeColor, riskClass } from "../constants";

export default function SimulatorPage({ baselineForm, mode }) {
  const [changes, setChanges] = useState({
    studytime: baselineForm?.studytime ?? 2,
    absences: baselineForm?.absences ?? 2,
    failures: baselineForm?.failures ?? 0,
    goout: baselineForm?.goout ?? 3,
    Dalc: baselineForm?.Dalc ?? 1,
    Walc: baselineForm?.Walc ?? 1,
    schoolsup: baselineForm?.schoolsup ?? "no",
    higher: baselineForm?.higher ?? "yes",
    G1: baselineForm?.G1 ?? 12,
    G2: baselineForm?.G2 ?? 13,
  });
  const [targetGrade, setTargetGrade] = useState(15);
  const [simResult, setSimResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!baselineForm || !Object.keys(baselineForm).length) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/what-if`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            model: "compare",
            baseline: baselineForm,
            changes,
            target_grade: targetGrade,
          }),
        });
        if (res.ok && active) {
          setSimResult(await res.json());
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [baselineForm, changes, mode, targetGrade]);

  function resetSliders() {
    setChanges({
      studytime: baselineForm?.studytime ?? 2,
      absences: baselineForm?.absences ?? 2,
      failures: baselineForm?.failures ?? 0,
      goout: baselineForm?.goout ?? 3,
      Dalc: baselineForm?.Dalc ?? 1,
      Walc: baselineForm?.Walc ?? 1,
      schoolsup: baselineForm?.schoolsup ?? "no",
      higher: baselineForm?.higher ?? "yes",
      G1: baselineForm?.G1 ?? 12,
      G2: baselineForm?.G2 ?? 13,
    });
  }

  const compareChartData = simResult
    ? [
        {
          scenario: "Baseline",
          grade: simResult.baseline.reference_prediction,
        },
        {
          scenario: "Simulated",
          grade: simResult.simulated.reference_prediction,
        },
        {
          scenario: "Target Goal",
          grade: targetGrade,
        },
      ]
    : [];

  return (
    <section className="content">
      <div className="page-intro-row">
        <div>
          <span className="eyebrow">INTERACTIVE SCENARIO ENGINE</span>
          <h2>What-If Simulator &amp; Target Planner</h2>
          <p>
            Adjust study habits, attendance, and exam levers in real time to
            discover the fastest path to your target score.
          </p>
        </div>
        <button className="secondary-btn" onClick={resetSliders}>
          <RotateCcw size={15} /> Reset to Baseline
        </button>
      </div>

      <div className="predict-layout">
        <div className="panel">
          <div className="panel-header-inline">
            <div>
              <h3>
                <SlidersHorizontal size={17} style={{ verticalAlign: "-3px" }} />{" "}
                Adjustable Levers
              </h3>
              <p className="muted-sm">
                Active mode: <strong>{mode === "full" ? "Full-Term" : "Early-Term"}</strong>
              </p>
            </div>
            <div className="goal-box">
              <label>
                <Target size={14} /> Target Goal: <strong>{targetGrade}/20</strong>
              </label>
              <input
                type="range"
                min="8"
                max="20"
                step="0.5"
                value={targetGrade}
                onChange={(e) => setTargetGrade(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="slider-grid">
            {mode === "full" && (
              <>
                <div className="slider-card">
                  <div className="slider-head">
                    <span>First Period Grade (G1)</span>
                    <strong>{changes.G1}/20</strong>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    value={changes.G1}
                    onChange={(e) =>
                      setChanges({ ...changes, G1: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="slider-card">
                  <div className="slider-head">
                    <span>Second Period Grade (G2)</span>
                    <strong>{changes.G2}/20</strong>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    value={changes.G2}
                    onChange={(e) =>
                      setChanges({ ...changes, G2: Number(e.target.value) })
                    }
                  />
                </div>
              </>
            )}

            <div className="slider-card">
              <div className="slider-head">
                <span>Weekly Study Time Level</span>
                <strong>Level {changes.studytime}/4</strong>
              </div>
              <input
                type="range"
                min="1"
                max="4"
                value={changes.studytime}
                onChange={(e) =>
                  setChanges({ ...changes, studytime: Number(e.target.value) })
                }
              />
              <small>1: &lt;2h · 2: 2–5h · 3: 5–10h · 4: &gt;10h/wk</small>
            </div>

            <div className="slider-card">
              <div className="slider-head">
                <span>School Absences</span>
                <strong>{changes.absences} days</strong>
              </div>
              <input
                type="range"
                min="0"
                max="40"
                value={changes.absences}
                onChange={(e) =>
                  setChanges({ ...changes, absences: Number(e.target.value) })
                }
              />
            </div>

            <div className="slider-card">
              <div className="slider-head">
                <span>Past Failures</span>
                <strong>{changes.failures}</strong>
              </div>
              <input
                type="range"
                min="0"
                max="3"
                value={changes.failures}
                onChange={(e) =>
                  setChanges({ ...changes, failures: Number(e.target.value) })
                }
              />
            </div>

            <div className="slider-card">
              <div className="slider-head">
                <span>Socializing / Going Out</span>
                <strong>{changes.goout}/5</strong>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={changes.goout}
                onChange={(e) =>
                  setChanges({ ...changes, goout: Number(e.target.value) })
                }
              />
            </div>

            <div className="slider-card">
              <div className="slider-head">
                <span>School Support</span>
                <strong>{changes.schoolsup}</strong>
              </div>
              <select
                value={changes.schoolsup}
                onChange={(e) =>
                  setChanges({ ...changes, schoolsup: e.target.value })
                }
              >
                <option value="yes">Yes — Extra Support</option>
                <option value="no">No Support</option>
              </select>
            </div>

            <div className="slider-card">
              <div className="slider-head">
                <span>Higher Education Goal</span>
                <strong>{changes.higher}</strong>
              </div>
              <select
                value={changes.higher}
                onChange={(e) =>
                  setChanges({ ...changes, higher: e.target.value })
                }
              >
                <option value="yes">Yes — Aspires Higher Ed</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>
        </div>

        <div className="result-column">
          <div className="panel sim-score-card">
            <div className="sim-kpis">
              <div>
                <small>Baseline</small>
                <strong>
                  {simResult ? simResult.baseline.reference_prediction : "—"}
                </strong>
              </div>
              <div className="sim-arrow">→</div>
              <div>
                <small>Simulated</small>
                <strong
                  style={{
                    color: simResult
                      ? gradeColor(simResult.simulated.reference_prediction)
                      : undefined,
                  }}
                >
                  {simResult ? simResult.simulated.reference_prediction : "—"}
                </strong>
              </div>
              <div>
                <small>Net Change</small>
                <strong
                  className={
                    simResult?.delta > 0
                      ? "delta-pos"
                      : simResult?.delta < 0
                      ? "delta-neg"
                      : ""
                  }
                >
                  {simResult
                    ? `${simResult.delta >= 0 ? "+" : ""}${simResult.delta}`
                    : "—"}
                </strong>
              </div>
            </div>

            {simResult && (
              <div className="target-status">
                <span
                  className={`pill ${
                    simResult.target_met
                      ? "pill-emerald"
                      : riskClass(simResult.simulated.risk_level)
                  }`}
                >
                  {simResult.target_met
                    ? `Target ${targetGrade}/20 Reached!`
                    : `${simResult.gap_to_target} pts away from ${targetGrade}/20`}
                </span>
                {loading && <small className="muted-sm">Updating…</small>}
              </div>
            )}

            {compareChartData.length > 0 && (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={compareChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="scenario" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis domain={[0, 20]} stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="grade" radius={[8, 8, 0, 0]}>
                    {compareChartData.map((entry, idx) => (
                      <Cell
                        key={entry.scenario}
                        fill={idx === 0 ? "#94a3b8" : idx === 1 ? "#6366f1" : "#10b981"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {simResult?.sensitivity?.length > 0 && (
            <div className="panel">
              <h4 className="subpanel-title">
                <TrendingUp size={15} style={{ verticalAlign: "-2px" }} />{" "}
                Single-Change Sensitivity from Baseline
              </h4>
              <div className="driver-list">
                {simResult.sensitivity.map((item) => (
                  <div className="driver-row" key={item.lever}>
                    <div>
                      <strong>{item.lever}</strong>
                      <small>New score: {item.predicted}/20</small>
                    </div>
                    <span
                      className={`pill ${
                        item.delta > 0
                          ? "pill-emerald"
                          : item.delta < 0
                          ? "pill-rose"
                          : "pill-amber"
                      }`}
                    >
                      {item.delta >= 0 ? "+" : ""}
                      {item.delta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
