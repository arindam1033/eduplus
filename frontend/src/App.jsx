import React, { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  BrainCircuit,
  Cloud,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Wrench,
  X,
} from "lucide-react";
import { API_BASE } from "./constants";
import OverviewPage from "./components/OverviewPage";
import PredictorPage from "./components/PredictorPage";
import SimulatorPage from "./components/SimulatorPage";
import BatchPage from "./components/BatchPage";
import AnalyticsPage from "./components/AnalyticsPage";
import ModelsPage from "./components/ModelsPage";
import ToolkitPage from "./components/ToolkitPage";
import UptimePage from "./components/UptimePage";

const NAV_GROUPS = [
  {
    label: "INTELLIGENCE",
    items: [
      ["overview", "Dashboard", LayoutDashboard],
      ["predict", "AI Grade Predictor", BrainCircuit],
      ["simulator", "What-If Goal Lab", SlidersHorizontal],
      ["batch", "Batch Cohort CSV", FileSpreadsheet],
    ],
  },
  {
    label: "ANALYTICS & TOOLS",
    items: [
      ["analytics", "Data Explorer", BarChart3],
      ["models", "ML Model Lab", Activity],
      ["toolkit", "GPA & Focus Toolkit", Wrench],
    ],
  },
  {
    label: "DEPLOYMENT",
    items: [["uptime", "Cloud & Uptime", Cloud]],
  },
];

export default function App() {
  const [page, setPage] = useState("overview");
  const [mode, setMode] = useState("full");
  const [theme, setTheme] = useState(() => localStorage.getItem("edupulse-theme") || "light");
  const [metadata, setMetadata] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [presets, setPresets] = useState([]);
  const [health, setHealth] = useState(null);
  const [form, setForm] = useState({});
  const [selectedModel, setSelectedModel] = useState("compare");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("edupulse-history") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("edupulse-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("edupulse-history", JSON.stringify(history));
  }, [history]);

  async function loadAll(targetMode = mode) {
    try {
      const [h, m, mt, s, an, pr] = await Promise.all([
        fetch(`${API_BASE}/api/health`).then((r) => r.json()),
        fetch(`${API_BASE}/api/metadata?mode=${targetMode}`).then((r) =>
          r.ok ? r.json() : null
        ),
        fetch(`${API_BASE}/api/metrics`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_BASE}/api/summary`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_BASE}/api/analytics`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_BASE}/api/presets`).then((r) => (r.ok ? r.json() : null)),
      ]);
      setHealth(h);
      setMetadata(m);
      setMetrics(mt);
      setSummary(s);
      setAnalytics(an);
      setPresets(pr?.presets || []);
      if (m?.fields) {
        setForm((old) => {
          const next = { ...(pr?.default_student || {}), ...old };
          m.fields.forEach((f) => {
            if (next[f.name] === undefined) next[f.name] = f.default;
          });
          return next;
        });
      }
      setError("");
    } catch {
      setError("Cannot reach API backend. Check that FastAPI is running.");
    }
  }

  useEffect(() => {
    loadAll("full");
  }, []);

  async function handleModeChange(nextMode) {
    setMode(nextMode);
    setResult(null);
    try {
      const m = await fetch(`${API_BASE}/api/metadata?mode=${nextMode}`).then((r) =>
        r.ok ? r.json() : null
      );
      if (m) setMetadata(m);
    } catch {
      // ignore
    }
  }

  async function submitPrediction(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payloadStudent = { ...form };
      if (mode === "early") {
        delete payloadStudent.G1;
        delete payloadStudent.G2;
      }
      const response = await fetch(`${API_BASE}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: selectedModel,
          mode,
          student: payloadStudent,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Prediction failed.");
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function saveToHistory(label, predictionData, inputForm) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: label || "Student Snapshot",
      createdAt: new Date().toISOString(),
      mode: predictionData.mode,
      reference_prediction: predictionData.reference_prediction,
      percentage: predictionData.percentage,
      letter_grade: predictionData.letter_grade,
      gpa_4_scale: predictionData.gpa_4_scale,
      risk_level: predictionData.risk_level,
      input: inputForm,
    };
    setHistory((old) => [entry, ...old].slice(0, 30));
  }

  const allNavItems = NAV_GROUPS.flatMap((g) => g.items);
  const currentTitle = allNavItems.find((n) => n[0] === page)?.[1] || "Dashboard";

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <GraduationCap size={22} />
          </div>
          <div>
            <b>EduPulse AI</b>
            <small>ACADEMIC INTELLIGENCE</small>
          </div>
          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-label">{group.label}</div>
              {group.items.map(([id, label, Icon]) => (
                <button
                  key={id}
                  className={`nav-item ${page === id ? "active" : ""}`}
                  onClick={() => {
                    setPage(id);
                    setSidebarOpen(false);
                  }}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className={`status-dot ${health?.ready ? "online" : "offline"}`} />
          <span>{health?.ready ? "Engine Online" : "Connecting…"}</span>
          <button onClick={() => loadAll(mode)} title="Refresh status">
            <RefreshCw size={14} />
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <span className="eyebrow">EDUPULSE PLATFORM</span>
              <h1>{currentTitle}</h1>
            </div>
          </div>

          <div className="top-actions">
            <button
              className="theme-btn"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              title="Toggle Dark / Light Theme"
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
              <span>{theme === "light" ? "Dark" : "Light"}</span>
            </button>
            <span className={`pill ${health?.ready ? "pill-emerald" : "pill-amber"}`}>
              {health?.ready ? "5×2 ML Ready" : "Models Loading"}
            </span>
          </div>
        </header>

        {error && (
          <div className="alert">
            <span>{error}</span>
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}

        {page === "overview" && (
          <OverviewPage
            summary={summary}
            metrics={metrics}
            health={health}
            history={history}
            onNavigate={setPage}
          />
        )}

        {page === "predict" && (
          <PredictorPage
            mode={mode}
            onModeChange={handleModeChange}
            metadata={metadata}
            presets={presets}
            form={form}
            setForm={setForm}
            selectedModel={selectedModel}
            setSelectedModel={setSelectedModel}
            result={result}
            setResult={setResult}
            busy={busy}
            health={health}
            onSubmit={submitPrediction}
            onSaveHistory={saveToHistory}
            onSendToSimulator={() => setPage("simulator")}
          />
        )}

        {page === "simulator" && (
          <SimulatorPage baselineForm={form} mode={mode} />
        )}

        {page === "batch" && <BatchPage mode={mode} />}

        {page === "analytics" && <AnalyticsPage analytics={analytics} />}

        {page === "models" && <ModelsPage metrics={metrics} />}

        {page === "toolkit" && (
          <ToolkitPage
            history={history}
            onDeleteHistory={(id) =>
              setHistory((old) => old.filter((item) => item.id !== id))
            }
            onClearHistory={() => setHistory([])}
          />
        )}

        {page === "uptime" && (
          <UptimePage health={health} onRefreshHealth={() => loadAll(mode)} />
        )}

        <footer className="app-footer">
          <span>
            EduPulse AI · Academic Forecasting, Cohort Screening &amp; Productivity
          </span>
          <span>FastAPI · scikit-learn · React · Ready for GitHub &amp; Render</span>
        </footer>
      </main>
    </div>
  );
}
