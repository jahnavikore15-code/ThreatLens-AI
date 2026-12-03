# 🛡️ ThreatLens AI — Intelligent Cyber Threat Detection

> **See the Threat. Understand the Risk. Act Before It's Too Late.**

ThreatLens AI is an AI-powered cybersecurity monitoring and threat detection platform designed to identify suspicious activities, analyze security events, and help security teams respond to potential cyber threats.

The application processes system security telemetry, detects suspicious behavioral patterns, assigns risk scores, and generates AI-powered threat explanations.

The system combines three major capabilities:

- Behavioral Threat Detection Engine
- Elasticsearch-Powered Security Monitoring
- AI-Based Threat Analysis

ThreatLens AI uses FastAPI for backend processing, Elasticsearch for security event storage, and OpenAI API for intelligent threat explanations, with a deterministic rules-based fallback.

---

## 🚀 Live Demo

**Frontend:** https://threat-lens-ai-1.vercel.app/

**Backend API:**  https://threatlens-ai-backend-2y0u.onrender.com

**GitHub:** https://github.com/jahnavikore15-code/ThreatLens-AI

---

## 📌 Problem

Cybersecurity threats are becoming increasingly sophisticated, making it difficult for organizations to continuously monitor systems and identify suspicious activities.

Security teams often face challenges such as:

- Detecting brute-force login attempts.
- Identifying suspicious IP addresses.
- Monitoring unusual access patterns.
- Analyzing large volumes of security logs.
- Understanding the severity of potential threats.
- Responding quickly to critical security incidents.

Traditional monitoring approaches can require significant time and manual investigation.

ThreatLens AI aims to simplify cybersecurity monitoring through automated threat detection and intelligent security analysis.

---

## 💡 Solution

ThreatLens AI provides a centralized Security Operations Center (SOC) dashboard that helps users monitor, analyze, and respond to potential cyber threats.

The platform collects security events and processes them through a behavioral detection engine.

It identifies suspicious patterns, calculates threat risk scores, and generates alerts with supporting evidence.

The system also uses OpenAI API to generate understandable threat explanations and recommended mitigation actions.

ThreatLens AI supports both Live Elasticsearch Mode and Demo Memory Mode, allowing users to explore the platform with or without an Elasticsearch connection.

---

## 🚀 Features

**Interactive 3D Cyber Defense Dashboard:** Visualizes cybersecurity activity through a rotating 3D Cyber Shield, orbital radar rings, and interactive threat globe.

**Real-Time Security Monitoring:** Continuously monitors incoming security events with search, severity filters, IP filters, date ranges, and pagination.

**Intelligent Threat Detection:** Identifies brute-force attacks, multiple failed logins, suspicious IPs, unusual access, malware indicators, data exfiltration, and port scanning.

**Transparent Threat Scoring:** Calculates risk scores using behavioral detection rules and displays rule-by-rule scoring breakdowns.

**AI-Powered Threat Analysis:** Uses OpenAI API to generate threat explanations, evidence-based insights, and recommended mitigation actions.

**Real-Time Threat Alerts:** Displays animated notifications for high and critical threats and provides incident investigation capabilities.

**IP Blocking & Management:** Allows security teams to block and unblock suspicious IP addresses.

**Threat Analytics:** Visualizes security event trends, risk score distributions, top offending IPs, event types, and detection vectors.

**Security Event Ingestion:** Supports custom event ingestion, bulk ingestion, synthetic threat generation, and sample security log loading.

**Elasticsearch Integration:** Stores and searches security events using Elasticsearch indices.

**Demo Mode:** Allows users to explore threat detection capabilities without Elasticsearch credentials using an in-memory data store.

---

## 🏗️ Architecture

ThreatLens AI uses a frontend, backend, threat detection, AI processing, and storage architecture.

```text
              ┌─────────────────────────┐
              │          USER           │
              │   Security Dashboard    │
              └────────────┬────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │     React + Vite        │
              │   TypeScript Frontend   │
              └────────────┬────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │     FastAPI Backend     │
              │  Event Ingestion & API  │
              └────────────┬────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │  Threat Detection       │
              │  & Risk Scoring Engine  │
              └────────────┬────────────┘
                           │
              ┌────────────┴────────────┐
              │                         │
              ▼                         ▼
     ┌──────────────────┐      ┌──────────────────┐
     │  Elasticsearch   │      │   Demo Memory    │
     │ Persistent Store │      │  Non-Persistent  │
     └────────┬─────────┘      └────────┬─────────┘
              │                         │
              └────────────┬────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │     OpenAI API          │
              │ Threat Explanation      │
              │   or Rules Fallback     │
              └────────────┬────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │   Threat Analytics      │
              │   Alerts & Insights     │
              └────────────┬────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │   SOC Command Center   │
              │  3D Visualizations      │
              └─────────────────────────┘
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React 18 + Vite | Frontend |
| TypeScript | Type-safe development |
| Tailwind CSS | UI styling |
| Framer Motion | Animations |
| Three.js | 3D visualization |
| React Three Fiber | 3D rendering |
| Recharts | Analytics and charts |
| Lucide Icons | Interface icons |
| Python 3.10+ | Backend |
| FastAPI | REST API development |
| Uvicorn | Backend server |
| Pydantic v2 | Data validation |
| Elasticsearch 8.x / 9.x | Security log storage and search |
| OpenAI API | AI threat analysis |
| Vercel | Frontend deployment |
| Render | Backend deployment |
| GitHub | Source code management |

---

## ⚙️ Local Setup

### Prerequisites

- Python 3.10+
- Node.js 20+
- npm
- Git

Optional:

- Elasticsearch Cloud account.
- OpenAI API key.

### 1. Clone the Repository

```bash
git clone YOUR-THREATLENS-GITHUB-URL
cd ThreatLens-AI
```

### 2. Setup the Backend

```powershell
cd backend

python -m venv .venv

.venv\Scripts\Activate.ps1

pip install -r requirements.txt

copy .env.example .env
```

Configure your Elasticsearch and OpenAI credentials in the `.env` file.

Start the backend:

```bash
uvicorn app.main:app --reload --port 8000
```

Backend API:

`http://127.0.0.1:8000`

API Documentation:

`http://127.0.0.1:8000/docs`

Health Check:

`http://127.0.0.1:8000/health`

### 3. Setup the Frontend

Open another terminal:

```bash
cd frontend

npm install

copy .env.example .env
```

Configure the backend URL:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Run Backend Tests

```powershell
cd backend

.venv\Scripts\python.exe -m pytest -v
```

---

## 🌐 Deployment

ThreatLens AI uses separate deployment platforms for its frontend and backend.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Security Event Storage | Elasticsearch Cloud |
| AI Analysis | OpenAI API |
| Source Code | GitHub |

### Frontend – Vercel

1. Import the GitHub repository into Vercel.
2. Set the Root Directory to `frontend`.
3. Configure the environment variable:

```env
VITE_API_URL=https://your-render-service.onrender.com
```

4. Deploy the application.

### Backend – Render

1. Create a new Web Service or deploy using `render.yaml`.
2. Set the Root Directory to `backend`.
3. Configure the build command:

```bash
pip install -r requirements.txt
```

4. Configure the start command:

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

5. Add the required Elasticsearch, OpenAI, and CORS environment variables.
6. Deploy the backend.

---

## 🔐 Security

ThreatLens AI follows security-conscious development practices.

- API keys and credentials are stored in backend environment variables.
- `.env` files are excluded from GitHub.
- Elasticsearch credentials are never exposed to the frontend.
- Security events are validated using Pydantic.
- Suspicious IP addresses can be blocked through backend APIs.
- Elasticsearch connection failures are explicitly reported.
- Demo Memory Mode is clearly distinguished from persistent storage.

**Important:** Never commit API keys, passwords, or database credentials to GitHub.

---

## 🔮 Future Enhancements

- Machine-learning-based anomaly detection.
- Advanced threat intelligence integration.
- Automated incident response.
- Predictive threat analytics.
- Advanced IP reputation analysis.
- Role-based access control.
- Detailed security incident reports.
- Historical threat investigation.
- Integration with additional security monitoring platforms.

---

## 🔗 Project Links

**Live Demo:** https://youtu.be/tKjACjHEirU?si=7zI7lIM_LiUAIM5m

**Live Application:** https://vercel.com/jahnavikore15-7271s-projects/threat-lens-ai-1

**Medium Link:** https://medium.com/@jahnavikore15/threatlens-ai-building-an-intelligent-cyber-threat-detection-platform-b827e8004010?sharedUserId=jahnavikore15


---

## 👩‍💻 Author

**K. Sai Jahnavi**

B.Tech AIML Student | AI & ML Enthusiast | Developer

GitHub: https://github.com/jahnavikore15-code

---

## ⚠️ Disclaimer

ThreatLens AI is designed for cybersecurity monitoring, threat analysis, and educational purposes.

Threat scores and AI-generated explanations are intended to support security investigation and decision-making. They do not guarantee the identification of every threat or replace professional security assessment.

---

**ThreatLens AI — See the Threat. Understand the Risk. Act Before It's Too Late.**
