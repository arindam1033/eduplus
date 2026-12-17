# EduPulse AI — Academic Intelligence & Performance Platform

A full-stack machine learning and academic productivity web application built with **React + Vite + Recharts**, **FastAPI**, and **scikit-learn**, ready for one-click deployment on **GitHub + Render (Free Tier)** with built-in keep-alive uptime monitoring.

---

## Key Features

- **5-Model ML Suite (Full-Term & Early-Term Modes)**
  - Trains **Linear Regression**, **Ridge Regression**, **Decision Tree**, **Random Forest**, and **Gradient Boosting** pipelines with preprocessing bundled inside scikit-learn.
  - Supports **Full-Term** forecasting (with `G1` & `G2`) AND **Early-Term** forecasting (before exam scores exist).
- **Personalized AI Advisory & Explainability**
  - Outputs predicted grade (`0–20`), percentage, letter grade, 4.0 GPA equivalent, pass probability, model consensus range, signal drivers, and tailored recommendations.
  - Export JSON, copy summary, save to browser history, or print formatted reports.
- **What-If Scenario & Goal Planner**
  - Live interactive sliders to test how changes in study hours, absences, support, and exam scores affect final outcomes, plus single-change sensitivity rankings.
- **Educator Batch Cohort CSV Analyzer**
  - Upload a classroom CSV (up to 500 students) or run the 25-student demo class to flag at-risk students, inspect cohort grade bands, and export enriched CSV results.
- **Data Explorer & ML Model Lab**
  - Visualizes study-time impact, attendance impact, support factors, term progression, feature importances, correlations, and 5-fold cross-validated metrics.
- **Everyday Productivity Toolkit**
  - Universal 20-pt / % / 4.0 GPA converter, weighted Semester GPA Calculator, Pomodoro & Deep-Work Focus Timer, and Saved Reports Manager.
- **Dark / Light Theme + Mobile Responsive UI + Live Cloud Uptime Monitor Center**

---

## 1. Local Development

### Backend (FastAPI + scikit-learn)
```bash
cd backend
pip install -r requirements.txt
python scripts/train.py
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite automatically proxies `/api` to `http://127.0.0.1:8000`.

### Production Single-Server Preview (Same as Render)
```bash
cd frontend && npm run build
cd ../backend && uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Open `http://127.0.0.1:8000` — FastAPI serves both the built React app and `/api/*`.

---

## 2. Publish to GitHub

From the repository root (`student-performance-ml-fullstack`):
```bash
git init
git add .
git commit -m "Initial commit: EduPulse AI full-stack platform"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

---

## 3. Deploy Free on Render (from GitHub)

This repository includes `Dockerfile`, `render.yaml`, and `build.sh` so both the frontend and backend run together on a **single Render Free Web Service** (no separate static site needed, zero CORS issues, and only one URL to monitor).

### Option A: Blueprint Deploy (Fastest — uses `render.yaml` + `Dockerfile`)
1. Go to [Render Dashboard](https://dashboard.render.com/) and sign in with GitHub.
2. Click **New +** → **Blueprint**.
3. Select your GitHub repository.
4. Render reads `render.yaml` (`plan: free`, `runtime: docker`, `healthCheckPath: /api/ping`).
5. Click **Apply** and wait ~3–5 minutes for the Docker build (builds React + trains all 10 ML pipelines + starts FastAPI).
6. Your live site URL will be `https://<your-service>.onrender.com`.

### Option B: Manual Web Service (Without Blueprint)
1. Click **New +** → **Web Service** → connect your GitHub repo.
2. Choose **Docker** runtime (recommended) and **Free** instance type, OR choose **Python 3** runtime with:
   - **Build Command:** `bash build.sh`
   - **Start Command:** `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/ping`

---

## 4. Keep Render Free Tier Awake (Bypass 15-Min Spin-Down)

Render's free tier puts a Web Service to sleep after 15 minutes of inactivity. Use `/api/ping` (supports `GET` and `HEAD`, lightweight with zero database/ML overhead) with **one or both** methods below:

### Method 1: Free External Uptime Monitor (Best Reliability — Every 5 Mins)
1. Create a free account at **[UptimeRobot](https://uptimerobot.com/)** or **[Cron-job.org](https://cron-job.org/)**.
2. Create an **HTTP(s)** monitor:
   - **URL:** `https://<your-service>.onrender.com/api/ping`
   - **Interval:** `5 minutes`
3. Save! You will also get instant downtime alerts and uptime logs.

### Method 2: Built-in GitHub Actions Keep-Alive (Included in `.github/workflows/keep-alive.yml`)
1. Open your GitHub repository → **Settings** → **Secrets and variables** → **Actions** → **Variables** tab.
2. Click **New repository variable**:
   - **Name:** `APP_URL`
   - **Value:** `https://<your-service>.onrender.com`
3. Go to the **Actions** tab, enable workflows if prompted, and run **Render Keep-Alive Uptime Ping** once manually to verify. It runs automatically every 10 minutes.

> **Tip:** Combining UptimeRobot (5-minute ping) + GitHub Actions gives redundant coverage so your Render site stays responsive around the clock.

---

## 5. API Endpoints

- `GET /api/ping` & `HEAD /api/ping` — Lightweight uptime check
- `GET /healthz` — Render health check alias
- `GET /api/health` — Model & mode readiness
- `GET /api/metadata?mode=full|early` — Dynamic feature schema
- `GET /api/metrics` — Test & 5-fold CV metrics for all 5 models (full + early)
- `GET /api/summary` — Cohort summary stats & grade distribution
- `GET /api/analytics` — Empirical insights & feature importances
- `GET /api/presets` & `GET /api/sample-student` — Quick profiles & dataset sample
- `GET /api/sample-csv` — Download 25-student sample cohort CSV
- `POST /api/predict` — Single student prediction + advisory report
- `POST /api/what-if` — Scenario simulation + sensitivity analysis
- `POST /api/predict/batch` & `POST /api/predict/batch-csv` — Batch cohort prediction

---

## 6. Testing

```bash
cd backend
pytest -v
```
