# DONEFLOW AI
### From Intention to Execution.

DONEFLOW AI is an AI-powered execution agent built for people who struggle to turn intentions into consistent action.

Instead of leaving users with an overwhelming to-do list, DONEFLOW AI transforms goals into structured, actionable steps, helping them start, focus, track progress and get things done.

**Hackathon:** Sarvam AI Year-End Hackathon
**Track:** Track 05 — Stop Procrastinating
**Live Demo:** https://doneflow-ai-lndo.vercel.app/
**GitHub:** https://github.com/madhuedlr-ctrl/doneflow-ai

---

## The Problem

People often know what they need to accomplish but struggle with:
- Breaking large goals into manageable tasks.
- Deciding what to work on first.
- Overcoming the difficulty of getting started.
- Maintaining focus and tracking progress.
- Turning spoken intentions into actionable plans.

## Our Solution

DONEFLOW AI acts as an intelligent execution companion. Users describe what they want to achieve, and the system helps convert that intention into a practical execution workflow.

## Key Features

### 1. AI-Powered Task Breakdown
Uses Sarvam 105B to transform natural-language goals into structured, actionable steps.

### 2. Mission Control
A dedicated workspace for creating missions, generating execution roadmaps, completing individual steps and tracking progress.

### 3. Voice-Based Input
Sarvam Dictate converts spoken goals into clean, formatted text.

### 4. Speech-to-Text
Sarvam Saaras enables voice transcription.

### 5. Voice Guidance
Sarvam Bulbul provides text-to-speech output for spoken assistance.

### 6. Smart Task Prioritization
Sarvam Prism supports intelligent task-prioritization workflows.

### 7. Multilingual Support
Sarvam Mayura / Sarvam Translate supports translation workflows.

### 8. Document Intelligence
Sarvam Document AI supports document extraction workflows.

### 9. Progress Tracking and Productivity
Track task completion, mission progress, focus sessions and productivity insights.

---

## Sarvam AI Integrations

| Sarvam Product | Integration |
|---|---|
| Sarvam 105B | AI task breakdown and mission planning |
| Sarvam Prism | Smart task prioritization |
| Saaras | Speech-to-text transcription |
| Bulbul | Text-to-speech voice guidance |
| Dictate | Cleaned and formatted speech input |
| Mayura / Sarvam Translate | Multilingual translation |
| Document AI | Document extraction |

All integrations are accessed through the backend. The Sarvam API key is not exposed to the frontend.

---

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- React Router
- Recharts
- Lucide Icons

**Backend**
- Python
- FastAPI
- Sarvam AI Python SDK

**Deployment**
- Vercel — Frontend
- Render — Backend
- GitHub — Source control

---

## Project Architecture

```text
DONEFLOW-AI/
├── backend/
│   └── app/
│       └── main.py
├── frontend/
│   └── src/
│       ├── components/
│       ├── lib/
│       ├── pages/
│       │   └── MissionControl.tsx
│       ├── state/
│       └── App.tsx
├── README.md
└── .gitignore
```

The React frontend communicates with the FastAPI backend through API endpoints. The backend handles Sarvam AI requests and returns structured responses to the frontend.

---

## Getting Started

### Prerequisites
- Python 3.12
- Node.js and npm
- A Sarvam AI API subscription key

### 1. Clone the repository

```bash
git clone https://github.com/madhuedlr-ctrl/doneflow-ai.git
cd doneflow-ai
```

### 2. Configure the backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env`:

```env
SARVAM_API_KEY=your_sarvam_api_key
```

Never commit your actual API key or `.env` file.

### 3. Start the backend

From the project root, with the virtual environment activated:

```bash
python -m uvicorn app.main:app --reload --port 8000 --app-dir backend
```

Backend: `http://127.0.0.1:8000`

### 4. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

---

## Environment Variables

| Variable | Purpose |
|---|---|
| SARVAM_API_KEY | Sarvam AI authentication key |
| CORS_ORIGINS | Allowed frontend origins in production |
| VITE_API_BASE_URL | Backend API base URL for the frontend |

Keep all credentials in environment variables. Never expose API keys in frontend code or commit them to GitHub.

---

## Deployment

### Frontend — Vercel
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Configure `VITE_API_BASE_URL` with the deployed backend URL.

### Backend — Render
- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Configure `SARVAM_API_KEY` and required CORS origins.

---

## Project Links

- **Live Application:** https://doneflow-ai-lndo.vercel.app/
- **GitHub Repository:** https://github.com/madhuedlr-ctrl/doneflow-ai
- **Backend API:** https://doneflow-ai.onrender.com
- **API Documentation:** https://doneflow-ai.onrender.com/docs

---

## Vision

We believe productivity should not stop at planning.

DONEFLOW AI aims to bridge the gap between intention and execution by helping people take the first step, maintain momentum and make meaningful progress.

**DONEFLOW AI — Stop postponing. Start executing.**

---

Built with ❤️ using Sarvam AI.
