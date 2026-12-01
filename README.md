# SkillPath — Skill-Based Career Development Platform

SkillPath is an industry-grade skill intelligence, assessment verification, career matching, and personalized roadmap platform built with **FastAPI** and **React + Vite + Tailwind CSS v4**.

## Key Features

- **Public Career Explorer (`/explore`)**: No-login interactive Career & Skill Simulator across 12+ industry tracks (Software, Data/AI, Cloud, DevOps, Cybersecurity, Mobile, UI/UX, Product Management).
- **Resume Intelligence (`/resume`)**: Upload **PDF, DOCX, or TXT** files—or **paste resume/LinkedIn text** (including a 1-click Sample Resume)—for automatic boundary-aware skill extraction.
- **Weighted Skill Assessments (`/assessments`)**: Timed, difficulty-weighted quizzes across 21+ skills with keyboard shortcuts (`A–D` / `1–4` and arrow keys), detailed answer explanations, and question flagging.
- **Explainable Career Match & Role Comparison (`/careers`, `/careers/:roleId`)**: Ranked fit scores, importance-weighted gap breakdown, side-by-side 2-role comparison modal, and an interactive What-If Simulator.
- **Prerequisite-Ordered Roadmaps (`/roadmap`)**: Automatically orders foundation skills before advanced frameworks with curated free resources and progress tracking.
- **Interview & Capstone Prep (`/prep`)**: Role-tailored technical, scenario, and behavioral interview questions with answer checklists, portfolio capstone project briefs, and copy-ready ATS resume bullets.
- **Verifiable Skill Passport (`/passport`, `/p/:slug`)**: Publicly shareable credential URL with achievement badges, verified test scores, and clean **Print / Save PDF** export.
- **Admin Governance Panel (`/admin`)**: Manage skills, career roles, quiz questions, learning resources, user access, and flagged content.

## Running Locally

### 1. Start the Backend (FastAPI)
```bash
cd backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs`

### 2. Start the Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`

## Demo Accounts

- **Demo Student** (pre-loaded skills, verified tests, and roadmap): `demo@skillpath.com` / `Demo@12345` (or click **Try Live Demo** on the home/login page)
- **Platform Admin**: `admin@skillpath.com` / `Admin@12345`
