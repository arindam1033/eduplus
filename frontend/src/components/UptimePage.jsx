import React, { useState } from "react";
import {
  Activity,
  Check,
  Cloud,
  Copy,
  GitBranch,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { API_BASE } from "../constants";

export default function UptimePage({ health, onRefreshHealth }) {
  const [pingResult, setPingResult] = useState(null);
  const [pinging, setPinging] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://your-app.onrender.com";
  const pingEndpoint = `${API_BASE || origin}/api/ping`;

  async function runPingTest() {
    setPinging(true);
    const t0 = performance.now();
    try {
      const res = await fetch(`${API_BASE}/api/ping`);
      const data = await res.json();
      const latency = Math.round(performance.now() - t0);
      setPingResult({ ok: res.ok, latency, ...data });
    } catch {
      setPingResult({ ok: false, latency: null, error: "Endpoint unreachable" });
    } finally {
      setPinging(false);
    }
  }

  function copyPingUrl() {
    navigator.clipboard?.writeText(pingEndpoint);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  }

  return (
    <section className="content">
      <div className="page-intro-row">
        <div>
          <span className="eyebrow">CLOUD DEPLOYMENT &amp; KEEP-ALIVE CENTER</span>
          <h2>Render Free Tier &amp; Uptime Monitor Setup</h2>
          <p>
            Prevent 15-minute idle spin-downs on Render Free Tier using the
            lightweight <code>/api/ping</code> endpoint, UptimeRobot, Cron-job.org,
            or the included GitHub Actions keep-alive workflow.
          </p>
        </div>
        <div className="hero-actions">
          <button className="secondary-btn" onClick={onRefreshHealth}>
            <RefreshCw size={15} /> Refresh Health
          </button>
          <button className="primary-btn" onClick={runPingTest} disabled={pinging}>
            <Activity size={15} /> {pinging ? "Pinging…" : "Run Live Ping Test"}
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon accent-emerald">
            <ShieldCheck size={20} />
          </div>
          <div>
            <p className="stat-label">API Status</p>
            <strong className="stat-value">
              {health?.ready ? "Online" : "Offline"}
            </strong>
            <small className="stat-sub">
              {health?.models_loaded?.length || 0} full +{" "}
              {health?.early_models_loaded?.length || 0} early models
            </small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon accent-indigo">
            <Activity size={20} />
          </div>
          <div>
            <p className="stat-label">Ping Latency</p>
            <strong className="stat-value">
              {pingResult?.latency != null ? `${pingResult.latency} ms` : "Not tested"}
            </strong>
            <small className="stat-sub">GET /api/ping</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon accent-violet">
            <Cloud size={20} />
          </div>
          <div>
            <p className="stat-label">Server Uptime</p>
            <strong className="stat-value">
              {health?.uptime_seconds != null
                ? `${Math.round(health.uptime_seconds)}s`
                : "—"}
            </strong>
            <small className="stat-sub">Since last container boot</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon accent-amber">
            <GitBranch size={20} />
          </div>
          <div>
            <p className="stat-label">Keep-Alive URL</p>
            <strong className="stat-value" style={{ fontSize: 13 }}>
              /api/ping
            </strong>
            <small className="stat-sub">Supports GET &amp; HEAD</small>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <h3>Your Monitor Ping URL</h3>
        <p className="muted-sm">
          Point UptimeRobot, Cron-job.org, or Better Stack to this URL every 5–10
          minutes to keep Render Free Tier warm and avoid cold-start sleep.
        </p>
        <div className="copy-url-bar">
          <code>{pingEndpoint}</code>
          <button className="primary-btn" onClick={copyPingUrl}>
            {copiedUrl ? <Check size={15} /> : <Copy size={15} />}{" "}
            {copiedUrl ? "Copied!" : "Copy Ping URL"}
          </button>
        </div>
      </div>

      <div className="about-grid">
        <div className="panel">
          <h3>1. Push to GitHub</h3>
          <p>
            Initialize git, commit all project files (including{" "}
            <code>Dockerfile</code>, <code>render.yaml</code>, and{" "}
            <code>.github/workflows/keep-alive.yml</code>), and push to a GitHub
            repository.
          </p>
        </div>
        <div className="panel">
          <h3>2. Deploy on Render (Free)</h3>
          <p>
            In Render Dashboard click <strong>New + → Blueprint</strong> (or Web
            Service → Docker), connect your GitHub repo, and select the{" "}
            <strong>Free</strong> plan. Render builds the frontend &amp; trains all
            ML models automatically.
          </p>
        </div>
        <div className="panel">
          <h3>3. Enable Uptime Monitor</h3>
          <p>
            Create a free 5-minute HTTP/HEAD monitor on{" "}
            <strong>UptimeRobot</strong> or <strong>Cron-job.org</strong> targeting{" "}
            <code>https://your-site.onrender.com/api/ping</code>, and set GitHub
            repository variable <code>APP_URL</code> for the built-in workflow.
          </p>
        </div>
      </div>
    </section>
  );
}
