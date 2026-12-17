import React, { useMemo, useState } from "react";
import {
  BookmarkPlus,
  BrainCircuit,
  Check,
  Copy,
  Download,
  Printer,
  RotateCcw,
  Shuffle,
  Sparkles,
} from "lucide-react";
import {
  API_BASE,
  GROUP_TABS,
  MODEL_LABELS,
  OPTION_FRIENDLY,
  gradeColor,
  riskClass,
} from "../constants";

export default function PredictorPage({
  mode,
  onModeChange,
  metadata,
  presets,
  form,
  setForm,
  selectedModel,
  setSelectedModel,
  result,
  setResult,
  busy,
  health,
  onSubmit,
  onSaveHistory,
  onSendToSimulator,
}) {
  const [activeGroup, setActiveGroup] = useState("academics");
  const [profileLabel, setProfileLabel] = useState("Custom Student");
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const groupedFields = useMemo(() => {
    if (!metadata?.fields) return {};
    const map = { academics: [], habits: [], family: [], lifestyle: [] };
    metadata.fields.forEach((f) => {
      const grp = map[f.group] ? f.group : "academics";
      map[grp].push(f);
    });
    return map;
  }, [metadata]);

  function applyPreset(preset) {
    setForm((old) => ({ ...old, ...preset.student }));
    setProfileLabel(preset.name);
    setResult(null);
  }

  async function loadRandomStudent() {
    try {
      const res = await fetch(`${API_BASE}/api/sample-student`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.student) {
        setForm((old) => ({ ...old, ...data.student }));
        setProfileLabel("Dataset Sample");
        setResult(null);
      }
    } catch {
      // ignore transient network error
    }
  }

  function resetDefaults() {
    if (!metadata?.fields) return;
    const fresh = {};
    metadata.fields.forEach((f) => {
      fresh[f.name] = f.default;
    });
    setForm((old) => ({ ...old, ...fresh }));
    setProfileLabel("Default Profile");
    setResult(null);
  }

  function copyReport() {
    if (!result) return;
    const lines = [
      `EduPulse AI Report — ${profileLabel} (${mode === "full" ? "Full-Term" : "Early-Term"})`,
      `Predicted Grade: ${result.reference_prediction}/20 (${result.percentage}%, Letter ${result.letter_grade}, GPA ${result.gpa_4_scale})`,
      `Category: ${result.category} | Risk Level: ${result.risk_level} | Pass Probability: ${result.pass_probability}%`,
      "",
      "Recommendations:",
      ...(result.recommendations || []).map((r) => `- [${r.area}] ${r.action}`),
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function downloadJsonReport() {
    if (!result) return;
    const blob = new Blob(
      [JSON.stringify({ label: profileLabel, input: form, result }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `edupulse-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSave() {
    if (!result) return;
    onSaveHistory(profileLabel, result, form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  }

  const gaugePct = result
    ? Math.max(0, Math.min(100, (result.reference_prediction / 20) * 100))
    : 0;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (gaugePct / 100) * circumference;

  return (
    <section className="content">
      <div className="page-intro-row">
        <div>
          <span className="eyebrow">AI GRADE FORECAST &amp; ADVISORY</span>
          <h2>Predict performance &amp; build an action plan</h2>
          <p>
            Choose Full-Term (with Term 1 &amp; 2 grades) or Early-Term (before
            exams exist), fill or load a preset, and inspect multi-model output.
          </p>
        </div>

        <div className="mode-switch">
          <button
            type="button"
            className={mode === "full" ? "active" : ""}
            onClick={() => onModeChange("full")}
          >
            Full-Term (with G1/G2)
          </button>
          <button
            type="button"
            className={mode === "early" ? "active" : ""}
            onClick={() => onModeChange("early")}
          >
            Early-Term (no G1/G2)
          </button>
        </div>
      </div>

      <div className="preset-bar">
        <span className="preset-label">
          <Sparkles size={14} /> Quick Profiles:
        </span>
        <div className="preset-chips">
          {(presets || []).map((p) => (
            <button
              key={p.id}
              type="button"
              className="preset-chip"
              onClick={() => applyPreset(p)}
              title={p.description}
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            className="preset-chip outline"
            onClick={loadRandomStudent}
          >
            <Shuffle size={13} /> Random Record
          </button>
          <button
            type="button"
            className="preset-chip outline"
            onClick={resetDefaults}
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </div>

      {!metadata ? (
        <div className="panel">
          Model metadata is unavailable. Ensure the backend is running.
        </div>
      ) : (
        <div className="predict-layout">
          <form className="panel form-panel" onSubmit={onSubmit}>
            <div className="form-title">
              <div>
                <h3>Student profile inputs</h3>
                <p>
                  {metadata.fields.length} features ·{" "}
                  {mode === "early"
                    ? "Early-term forecast (pre-exam)"
                    : "Full-term forecast (includes G1 & G2)"}
                </p>
              </div>
              <input
                className="label-input"
                value={profileLabel}
                onChange={(e) => setProfileLabel(e.target.value)}
                placeholder="Student name or label"
                aria-label="Profile label"
              />
            </div>

            <div className="group-tabs">
              {GROUP_TABS.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  className={`group-tab ${activeGroup === t.id ? "active" : ""}`}
                  onClick={() => setActiveGroup(t.id)}
                >
                  {t.label}
                  <span className="count-pill">
                    {groupedFields[t.id]?.length || 0}
                  </span>
                </button>
              ))}
            </div>

            <div className="form-grid">
              {(groupedFields[activeGroup] || []).map((field) => (
                <label className="field" key={field.name}>
                  <div className="field-head">
                    <span>{field.label}</span>
                    {field.type === "number" && (
                      <small className="range-tag">
                        {field.min}–{field.max}
                      </small>
                    )}
                  </div>
                  {field.type === "select" ? (
                    <select
                      value={form[field.name] ?? field.default}
                      onChange={(e) =>
                        setForm({ ...form, [field.name]: e.target.value })
                      }
                    >
                      {field.options.map((o) => (
                        <option key={o} value={o}>
                          {OPTION_FRIENDLY[o] || o}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      step={field.step || 1}
                      value={form[field.name] ?? field.default}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          [field.name]: Number(e.target.value),
                        })
                      }
                      required
                    />
                  )}
                  {field.hint && <small className="field-hint">{field.hint}</small>}
                </label>
              ))}
            </div>

            <div className="form-footer-controls">
              <div className="model-select">
                <label htmlFor="model-choice">Prediction model</label>
                <select
                  id="model-choice"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                >
                  <option value="compare">Compare all 5 models (Recommended)</option>
                  {Object.entries(MODEL_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
              <button
                className="primary-btn submit-btn"
                disabled={busy || !health?.ready}
              >
                {busy ? "Running ML ensemble…" : "Generate AI Forecast →"}
              </button>
            </div>
          </form>

          <div className="result-column">
            <div className="panel result-panel">
              {!result ? (
                <div className="empty-result">
                  <div className="result-icon">
                    <BrainCircuit size={24} />
                  </div>
                  <h3>Ready to forecast</h3>
                  <p>
                    Fill out the tabs or pick a quick profile above, then click{" "}
                    <strong>Generate AI Forecast</strong> to inspect scores,
                    pass probability, and personalized advice.
                  </p>
                </div>
              ) : (
                <>
                  <div className="result-top-actions">
                    <span className={`pill ${riskClass(result.risk_level)}`}>
                      {result.risk_level} Risk
                    </span>
                    <div className="icon-btn-row">
                      <button
                        type="button"
                        onClick={handleSave}
                        title="Save to History"
                        className="icon-btn"
                      >
                        {savedNotice ? <Check size={15} /> : <BookmarkPlus size={15} />}
                      </button>
                      <button
                        type="button"
                        onClick={copyReport}
                        title="Copy Summary"
                        className="icon-btn"
                      >
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                      </button>
                      <button
                        type="button"
                        onClick={downloadJsonReport}
                        title="Download JSON"
                        className="icon-btn"
                      >
                        <Download size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        title="Print Report"
                        className="icon-btn"
                      >
                        <Printer size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="gauge-wrap">
                    <svg className="gauge-svg" viewBox="0 0 140 140">
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        stroke="var(--border)"
                        strokeWidth="10"
                        fill="none"
                      />
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        stroke={gradeColor(result.reference_prediction)}
                        strokeWidth="10"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 70 70)"
                      />
                    </svg>
                    <div className="gauge-center">
                      <strong>{result.reference_prediction}</strong>
                      <small>/ 20</small>
                    </div>
                  </div>

                  <div className="grade-equivalents">
                    <div>
                      <small>Percent</small>
                      <b>{result.percentage}%</b>
                    </div>
                    <div>
                      <small>Letter</small>
                      <b>{result.letter_grade}</b>
                    </div>
                    <div>
                      <small>4.0 GPA</small>
                      <b>{result.gpa_4_scale}</b>
                    </div>
                    <div>
                      <small>Pass Prob</small>
                      <b>{result.pass_probability}%</b>
                    </div>
                  </div>

                  <div className="prediction-list">
                    <div className="list-head">
                      <span>Model Breakdown</span>
                      <small>
                        Range {result.model_spread?.min}–{result.model_spread?.max}
                      </small>
                    </div>
                    {Object.entries(result.predictions).map(([k, v]) => (
                      <div key={k} className="model-bar-row">
                        <div className="model-bar-meta">
                          <span>
                            {MODEL_LABELS[k] || k}
                            {k === result.reference_model && (
                              <em className="ref-tag">Ref</em>
                            )}
                          </span>
                          <b>{v.toFixed(2)}</b>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${Math.min(100, (v / 20) * 100)}%`,
                              background: gradeColor(v),
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="secondary-btn full-width"
                    onClick={onSendToSimulator}
                  >
                    Simulate Improvements in What-If Lab →
                  </button>
                </>
              )}
            </div>

            {result?.drivers?.length > 0 && (
              <div className="panel">
                <h4 className="subpanel-title">Key Signal Drivers</h4>
                <div className="driver-list">
                  {result.drivers.map((d) => (
                    <div className="driver-row" key={d.factor}>
                      <div>
                        <strong>{d.factor}</strong>
                        <small>{d.value}</small>
                      </div>
                      <span
                        className={`pill ${
                          d.impact === "Positive"
                            ? "pill-emerald"
                            : d.impact === "Neutral"
                            ? "pill-amber"
                            : "pill-rose"
                        }`}
                      >
                        {d.impact}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result?.recommendations?.length > 0 && (
              <div className="panel">
                <h4 className="subpanel-title">Personalized Action Plan</h4>
                <div className="rec-list">
                  {result.recommendations.map((rec, i) => (
                    <div className="rec-item" key={i}>
                      <div className="rec-top">
                        <strong>{rec.area}</strong>
                        <span className="mini-tag">{rec.priority}</span>
                      </div>
                      <p>{rec.action}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
