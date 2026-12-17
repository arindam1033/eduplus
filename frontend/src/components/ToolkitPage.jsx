import React, { useEffect, useMemo, useState } from "react";
import {
  Calculator,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
} from "lucide-react";
import { riskClass } from "../constants";

function scoreToGpa4(pct) {
  if (pct >= 93) return 4.0;
  if (pct >= 90) return 3.7;
  if (pct >= 87) return 3.3;
  if (pct >= 83) return 3.0;
  if (pct >= 80) return 2.7;
  if (pct >= 77) return 2.3;
  if (pct >= 73) return 2.0;
  if (pct >= 70) return 1.7;
  if (pct >= 67) return 1.3;
  if (pct >= 60) return 1.0;
  return 0.0;
}

function pctToLetter(pct) {
  if (pct >= 93) return "A";
  if (pct >= 90) return "A-";
  if (pct >= 87) return "B+";
  if (pct >= 83) return "B";
  if (pct >= 80) return "B-";
  if (pct >= 77) return "C+";
  if (pct >= 73) return "C";
  if (pct >= 70) return "C-";
  if (pct >= 60) return "D";
  return "F";
}

export default function ToolkitPage({ history, onDeleteHistory, onClearHistory }) {
  // 1. Grade scale converter
  const [scale20, setScale20] = useState(15);

  // 2. Semester GPA calculator
  const [courses, setCourses] = useState([
    { id: 1, name: "Mathematics", credits: 4, scorePct: 86 },
    { id: 2, name: "Computer Science", credits: 4, scorePct: 92 },
    { id: 3, name: "Physics / Lab", credits: 3, scorePct: 79 },
    { id: 4, name: "Literature", credits: 3, scorePct: 84 },
  ]);

  // 3. Pomodoro Focus Timer
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setSessionsDone((s) => s + 1);
          return presetMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, presetMinutes]);

  function changeTimerPreset(mins) {
    setRunning(false);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  }

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secsDisplay = String(secondsLeft % 60).padStart(2, "0");

  const semesterStats = useMemo(() => {
    const totalCredits = courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
    if (!totalCredits) return { gpa: "0.00", avgPct: "0.0", totalCredits: 0 };
    const weightedPoints = courses.reduce(
      (sum, c) => sum + scoreToGpa4(Number(c.scorePct) || 0) * (Number(c.credits) || 0),
      0
    );
    const weightedPct = courses.reduce(
      (sum, c) => sum + (Number(c.scorePct) || 0) * (Number(c.credits) || 0),
      0
    );
    return {
      gpa: (weightedPoints / totalCredits).toFixed(2),
      avgPct: (weightedPct / totalCredits).toFixed(1),
      totalCredits,
    };
  }, [courses]);

  const convertedPct = Math.round((scale20 / 20) * 1000) / 10;

  function addCourse() {
    setCourses((old) => [
      ...old,
      { id: Date.now(), name: `Course ${old.length + 1}`, credits: 3, scorePct: 80 },
    ]);
  }

  return (
    <section className="content">
      <div className="page-intro">
        <span className="eyebrow">EVERYDAY PRODUCTIVITY &amp; UTILITY SUITE</span>
        <h2>GPA Calculator, Grade Converter &amp; Focus Timer</h2>
        <p>
          Practical everyday tools for learners, parents, and educators — works
          offline right in your browser alongside your saved AI forecast reports.
        </p>
      </div>

      <div className="charts-grid">
        <div className="panel">
          <div className="panel-header-inline">
            <h3>
              <Calculator size={17} style={{ verticalAlign: "-3px" }} /> Universal Grade
              Scale Converter
            </h3>
            <span className="mini-tag">0–20 ↔ % ↔ 4.0 GPA</span>
          </div>
          <div className="converter-box">
            <label>
              Score on 20-Point Scale: <strong>{scale20}/20</strong>
            </label>
            <input
              type="range"
              min="0"
              max="20"
              step="0.5"
              value={scale20}
              onChange={(e) => setScale20(Number(e.target.value))}
            />
            <div className="converter-grid">
              <div>
                <small>Percentage</small>
                <strong>{convertedPct}%</strong>
              </div>
              <div>
                <small>US 4.0 GPA</small>
                <strong>{scoreToGpa4(convertedPct).toFixed(2)}</strong>
              </div>
              <div>
                <small>Letter Grade</small>
                <strong>{pctToLetter(convertedPct)}</strong>
              </div>
              <div>
                <small>Status</small>
                <strong>{scale20 >= 10 ? "Passing" : "At Risk"}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="panel timer-panel">
          <div className="panel-header-inline">
            <h3>
              <Timer size={17} style={{ verticalAlign: "-3px" }} /> Study Focus Timer
            </h3>
            <span className="mini-tag">{sessionsDone} sessions completed</span>
          </div>
          <div className="timer-display">
            {minsDisplay}:{secsDisplay}
          </div>
          <div className="timer-presets">
            {[
              [25, "Pomodoro 25m"],
              [50, "Deep Work 50m"],
              [5, "Short Break 5m"],
            ].map(([m, lbl]) => (
              <button
                key={m}
                className={`filter-pill ${presetMinutes === m ? "active" : ""}`}
                onClick={() => changeTimerPreset(m)}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className="timer-actions">
            <button className="primary-btn" onClick={() => setRunning((r) => !r)}>
              {running ? (
                <>
                  <Pause size={15} /> Pause
                </>
              ) : (
                <>
                  <Play size={15} /> Start Focus
                </>
              )}
            </button>
            <button
              className="secondary-btn"
              onClick={() => changeTimerPreset(presetMinutes)}
            >
              <RotateCcw size={15} /> Reset
            </button>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-header-inline">
          <div>
            <h3>Weighted Semester GPA Calculator</h3>
            <p className="muted-sm">
              Total Credits: <strong>{semesterStats.totalCredits}</strong> · Weighted
              Average: <strong>{semesterStats.avgPct}%</strong> · Cumulative GPA:{" "}
              <strong>{semesterStats.gpa} / 4.0</strong>
            </p>
          </div>
          <button className="secondary-btn" onClick={addCourse}>
            <Plus size={15} /> Add Course
          </button>
        </div>

        <div className="gpa-rows">
          {courses.map((c) => (
            <div className="gpa-row" key={c.id}>
              <input
                value={c.name}
                onChange={(e) =>
                  setCourses((old) =>
                    old.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x))
                  )
                }
                placeholder="Course name"
              />
              <label className="gpa-mini-field">
                <span>Credits</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={c.credits}
                  onChange={(e) =>
                    setCourses((old) =>
                      old.map((x) =>
                        x.id === c.id ? { ...x, credits: Number(e.target.value) } : x
                      )
                    )
                  }
                />
              </label>
              <label className="gpa-mini-field">
                <span>Score %</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={c.scorePct}
                  onChange={(e) =>
                    setCourses((old) =>
                      old.map((x) =>
                        x.id === c.id ? { ...x, scorePct: Number(e.target.value) } : x
                      )
                    )
                  }
                />
              </label>
              <div className="gpa-badge">
                {pctToLetter(c.scorePct)} ({scoreToGpa4(c.scorePct).toFixed(1)})
              </div>
              <button
                className="icon-btn"
                onClick={() => setCourses((old) => old.filter((x) => x.id !== c.id))}
                title="Remove course"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-header-inline">
          <div>
            <h3>Saved AI Prediction Reports ({history.length})</h3>
            <p className="muted-sm">Persisted locally in your browser.</p>
          </div>
          {history.length > 0 && (
            <button className="secondary-btn" onClick={onClearHistory}>
              Clear All
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="empty">
            No saved forecasts yet. Generate a prediction and click the bookmark icon
            to save it here.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Profile</th>
                  <th>Mode</th>
                  <th>Predicted</th>
                  <th>Letter / GPA</th>
                  <th>Risk</th>
                  <th>Saved</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.label}</b>
                    </td>
                    <td>{item.mode === "early" ? "Early-Term" : "Full-Term"}</td>
                    <td>
                      <b>{item.reference_prediction}/20</b> ({item.percentage}%)
                    </td>
                    <td>
                      {item.letter_grade} · {item.gpa_4_scale}
                    </td>
                    <td>
                      <span className={`pill ${riskClass(item.risk_level)}`}>
                        {item.risk_level}
                      </span>
                    </td>
                    <td>{new Date(item.createdAt).toLocaleString()}</td>
                    <td>
                      <button
                        className="icon-btn"
                        onClick={() => onDeleteHistory(item.id)}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
