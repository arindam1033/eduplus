import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Play,
  Search,
  UploadCloud,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { API_BASE, MODEL_LABELS, riskClass } from "../constants";

export default function BatchPage({ mode }) {
  const [batchResult, setBatchResult] = useState(null);
  const [selectedModel, setSelectedModel] = useState("gradient_boosting");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [filterRisk, setFilterRisk] = useState("ALL");
  const [search, setSearch] = useState("");

  async function handleFileUpload(file) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", mode);
      formData.append("model", selectedModel);
      const res = await fetch(`${API_BASE}/api/predict/batch-csv`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Batch CSV prediction failed.");
      setBatchResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function runDemoClass() {
    setBusy(true);
    setError("");
    try {
      const csvRes = await fetch(`${API_BASE}/api/sample-csv`);
      if (!csvRes.ok) throw new Error("Unable to fetch sample class CSV.");
      const csvBlob = await csvRes.blob();
      const file = new File([csvBlob], "demo_cohort.csv", { type: "text/csv" });
      await handleFileUpload(file);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function exportResultsCsv() {
    if (!batchResult?.students?.length) return;
    const headers = [
      "student_id",
      "school",
      "studytime",
      "absences",
      "failures",
      "G1",
      "G2",
      "predicted_g3",
      "percentage",
      "letter_grade",
      "category",
      "risk_level",
    ];
    const lines = [
      headers.join(","),
      ...batchResult.students.map((row) =>
        headers.map((h) => JSON.stringify(row[h] ?? "")).join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `edupulse-cohort-predictions-${mode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredStudents = useMemo(() => {
    if (!batchResult?.students) return [];
    return batchResult.students.filter((s) => {
      if (filterRisk !== "ALL" && s.risk_level !== filterRisk) return false;
      if (
        search &&
        !s.student_id.toLowerCase().includes(search.toLowerCase()) &&
        !s.category.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [batchResult, filterRisk, search]);

  return (
    <section className="content">
      <div className="page-intro-row">
        <div>
          <span className="eyebrow">EDUCATOR &amp; INSTITUTION WORKFLOW</span>
          <h2>Cohort Batch CSV Analyzer</h2>
          <p>
            Screen an entire classroom or school roster (up to 500 students per
            upload). Missing optional columns automatically use safe cohort
            defaults.
          </p>
        </div>
        <div className="hero-actions">
          <a
            className="secondary-btn"
            href={`${API_BASE}/api/sample-csv`}
            download="edupulse_sample_cohort.csv"
          >
            <Download size={15} /> Sample CSV Template
          </a>
          <button className="primary-btn" onClick={runDemoClass} disabled={busy}>
            <Play size={15} /> {busy ? "Processing…" : "Run Demo Class (25)"}
          </button>
        </div>
      </div>

      <div className="panel batch-upload-panel">
        <div className="upload-controls">
          <label className="drop-zone">
            <UploadCloud size={30} />
            <div>
              <strong>Click to upload a student CSV file</strong>
              <small>Supports comma (,) or semicolon (;) delimited CSVs</small>
            </div>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
              hidden
            />
          </label>
          <div className="upload-model-box">
            <label>Model for Cohort Run ({mode === "full" ? "Full-Term" : "Early-Term"})</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
            >
              {Object.entries(MODEL_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}

      {batchResult && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon accent-indigo">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <p className="stat-label">Students screened</p>
                <strong className="stat-value">{batchResult.total_students}</strong>
                <small className="stat-sub">{MODEL_LABELS[batchResult.model]}</small>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon accent-emerald">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <p className="stat-label">Predicted average</p>
                <strong className="stat-value">
                  {batchResult.average_predicted_g3}/20
                </strong>
                <small className="stat-sub">
                  Median {batchResult.median_predicted_g3}/20
                </small>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon accent-violet">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <p className="stat-label">Projected pass rate</p>
                <strong className="stat-value">
                  {batchResult.pass_rate_percent}%
                </strong>
                <small className="stat-sub">
                  {batchResult.high_achievers_count} high achievers
                </small>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon accent-rose">
                <AlertTriangle size={20} />
              </div>
              <div>
                <p className="stat-label">At-risk flagged</p>
                <strong className="stat-value">{batchResult.at_risk_count}</strong>
                <small className="stat-sub">Predicted G3 &lt; 10/20</small>
              </div>
            </div>
          </div>

          <div className="panel chart-panel" style={{ marginBottom: 20 }}>
            <div className="panel-header-inline">
              <h3>Cohort Performance Bands</h3>
              <button className="secondary-btn" onClick={exportResultsCsv}>
                <Download size={14} /> Export Enriched CSV
              </button>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={batchResult.distribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="band" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="panel">
            <div className="table-toolbar">
              <div className="search-box">
                <Search size={15} />
                <input
                  placeholder="Search Student ID or status..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="filter-pills">
                {["ALL", "High", "Moderate", "Low"].map((lvl) => (
                  <button
                    key={lvl}
                    className={`filter-pill ${filterRisk === lvl ? "active" : ""}`}
                    onClick={() => setFilterRisk(lvl)}
                  >
                    {lvl === "ALL" ? "All Students" : `${lvl} Risk`}
                  </button>
                ))}
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>School</th>
                    <th>Study</th>
                    <th>Absences</th>
                    <th>Failures</th>
                    <th>G1 / G2</th>
                    <th>Predicted G3</th>
                    <th>Letter</th>
                    <th>Risk Level</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => (
                    <tr key={s.row_index}>
                      <td>
                        <b>{s.student_id}</b>
                      </td>
                      <td>{s.school}</td>
                      <td>Lvl {s.studytime}</td>
                      <td>{s.absences}</td>
                      <td>{s.failures}</td>
                      <td>
                        {s.G1 ?? "—"} / {s.G2 ?? "—"}
                      </td>
                      <td>
                        <b>{s.predicted_g3}/20</b> ({s.percentage}%)
                      </td>
                      <td>{s.letter_grade}</td>
                      <td>
                        <span className={`pill ${riskClass(s.risk_level)}`}>
                          {s.risk_level}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
