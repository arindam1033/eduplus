import React from "react";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MODEL_LABELS, riskClass } from "../constants";

function StatCard({ icon: Icon, label, value, sub, accent = "indigo" }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon accent-${accent}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="stat-label">{label}</p>
        <strong className="stat-value">{value ?? "—"}</strong>
        <small className="stat-sub">{sub}</small>
      </div>
    </div>
  );
}

export default function OverviewPage({
  summary,
  metrics,
  health,
  history,
  onNavigate,
}) {
  const fullMetrics = metrics?.modes?.full || metrics || {};
  const bestModelKey = metrics?.best_models?.full || "gradient_boosting";
  const bestR2 = fullMetrics?.[bestModelKey]?.r2;

  const metricRows = Object.entries(fullMetrics)
    .filter(([, v]) => v && typeof v.r2 === "number")
    .map(([key, v]) => ({
      key,
      model: MODEL_LABELS[key] || key,
      mae: v.mae,
      rmse: v.rmse,
      r2: v.r2,
      cv_r2: v.cv_r2,
    }));

  const quickActions = [
    {
      id: "predict",
      icon: BrainCircuit,
      title: "AI Grade Predictor",
      desc: "Forecast final scores with 5 ML models + personalized action plan.",
      badge: "Students & Advisors",
    },
    {
      id: "simulator",
      icon: SlidersHorizontal,
      title: "What-If Goal Lab",
      desc: "Adjust study hours, attendance & test targets to see live impact.",
      badge: "Goal Planning",
    },
    {
      id: "batch",
      icon: FileSpreadsheet,
      title: "Batch Cohort CSV",
      desc: "Upload a whole class roster to flag at-risk students in seconds.",
      badge: "Educators",
    },
    {
      id: "toolkit",
      icon: Wrench,
      title: "GPA & Focus Toolkit",
      desc: "Everyday 20-pt / 4.0 GPA calculator, Pomodoro timer & saved reports.",
      badge: "Everyday Utility",
    },
  ];

  return (
    <section className="content">
      <div className="hero-panel">
        <div className="hero-copy">
          <span className="hero-kicker">
            <Sparkles size={14} /> ACADEMIC & PERFORMANCE INTELLIGENCE SUITE
          </span>
          <h2>
            Forecast outcomes.
            <br />
            <em>Unlock every learner&apos;s potential.</em>
          </h2>
          <p>
            Built for students, educators, parents, and institutions. Combine 5
            supervised machine learning models, interactive What-If simulations,
            batch classroom CSV screening, and everyday GPA &amp; focus tools in
            one unified workspace.
          </p>
          <div className="hero-actions">
            <button className="primary-btn" onClick={() => onNavigate("predict")}>
              Launch AI Predictor <ArrowRight size={16} />
            </button>
            <button
              className="secondary-btn hero-ghost"
              onClick={() => onNavigate("batch")}
            >
              Screen Class CSV
            </button>
          </div>
        </div>

        <div className="hero-visual">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="hero-badge-card">
            <GraduationCap size={48} />
            <div>
              <small>BEST MODEL R²</small>
              <strong>{bestR2 !== undefined ? `${(bestR2 * 100).toFixed(1)}%` : "—"}</strong>
            </div>
          </div>
          <div className="float-chip chip-a">
            <Activity size={14} /> 5 ML Pipelines
          </div>
          <div className="float-chip chip-b">
            <TrendingUp size={14} /> Full &amp; Early Term
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          icon={Users}
          label="Benchmark cohort"
          value={summary?.rows ?? "—"}
          sub="Validated student records"
          accent="indigo"
        />
        <StatCard
          icon={Target}
          label="Mean final grade"
          value={summary ? `${summary.average_final_grade}/20` : "—"}
          sub={`Median ${summary?.median_final_grade ?? "—"}/20`}
          accent="emerald"
        />
        <StatCard
          icon={TrendingUp}
          label="Cohort pass rate"
          value={summary ? `${summary.pass_rate_percent}%` : "—"}
          sub={`${summary?.high_achievers_percent ?? "—"}% score 16+`}
          accent="violet"
        />
        <StatCard
          icon={BrainCircuit}
          label="Active ML models"
          value={health?.models_loaded?.length ? `${health.models_loaded.length} × 2` : "0"}
          sub="Full-term & Early-term"
          accent="amber"
        />
      </div>

      <div className="section-heading">
        <div>
          <span className="eyebrow">PLATFORM MODULES</span>
          <h3>Tools for every workflow</h3>
        </div>
      </div>
      <div className="quick-grid">
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className="quick-card"
              onClick={() => onNavigate(item.id)}
            >
              <div className="quick-card-top">
                <div className="quick-icon">
                  <Icon size={20} />
                </div>
                <span className="mini-tag">{item.badge}</span>
              </div>
              <h4>{item.title}</h4>
              <p>{item.desc}</p>
              <span className="quick-link">
                Open workspace <ArrowRight size={14} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="charts-grid">
        <div className="panel chart-panel">
          <div className="panel-header-inline">
            <div>
              <span className="eyebrow">DISTRIBUTION</span>
              <h3>Final grade distribution (G3)</h3>
            </div>
            <button className="text-btn" onClick={() => onNavigate("analytics")}>
              Deep insights →
            </button>
          </div>
          {summary?.grade_distribution?.length ? (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={summary.grade_distribution}>
                <defs>
                  <linearGradient id="gradeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="grade" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 10,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#gradeFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="empty">Dataset summary unavailable.</p>
          )}
        </div>

        <div className="panel chart-panel">
          <div className="panel-header-inline">
            <div>
              <span className="eyebrow">BENCHMARK</span>
              <h3>Model R² accuracy (Full-Term)</h3>
            </div>
            <button className="text-btn" onClick={() => onNavigate("models")}>
              Compare all →
            </button>
          </div>
          {metricRows.length ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={metricRows} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                <XAxis type="number" domain={[0, 1]} stroke="var(--text-muted)" fontSize={11} />
                <YAxis
                  dataKey="model"
                  type="category"
                  width={118}
                  stroke="var(--text-muted)"
                  fontSize={11}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 10,
                  }}
                />
                <Bar dataKey="r2" fill="#10b981" radius={[0, 7, 7, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="empty">Model metrics unavailable.</p>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="panel" style={{ marginTop: 20 }}>
          <div className="panel-header-inline">
            <div>
              <span className="eyebrow">RECENT ACTIVITY</span>
              <h3>Saved prediction snapshots</h3>
            </div>
            <button className="text-btn" onClick={() => onNavigate("toolkit")}>
              Manage all ({history.length}) →
            </button>
          </div>
          <div className="history-strip">
            {history.slice(0, 4).map((item) => (
              <div className="history-mini" key={item.id}>
                <div className="history-mini-top">
                  <strong>{item.label}</strong>
                  <span className={`pill ${riskClass(item.risk_level)}`}>
                    {item.risk_level} risk
                  </span>
                </div>
                <div className="history-mini-score">
                  <span>{item.reference_prediction}/20</span>
                  <small>
                    {item.letter_grade} · {item.gpa_4_scale} GPA ·{" "}
                    <Clock size={11} style={{ verticalAlign: "-1px" }} />{" "}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
