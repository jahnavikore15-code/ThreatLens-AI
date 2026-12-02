# ThreatLens AI – Intelligent Cyber Threat Detection

> **See the Threat. Understand the Risk. Act Before It's Too Late.**

ThreatLens AI is a full-stack AI-powered cybersecurity monitoring and threat detection platform. It ingests system security telemetry, indexes and searches logs with **Elasticsearch** (`threatlens-events`), scores threats using a transparent behavioral detection engine (brute-force login, multiple failed logins, suspicious IP intelligence, unusual access), generates threat explanations via **OpenAI API** (with a deterministic rules-based fallback), and visualizes threats in a futuristic **React + TypeScript + Tailwind CSS + Three.js / React Three Fiber** dashboard.

---

## Key Features

- **Interactive 3D Cyber Defense Visuals**:
  - Rotating armored **3D Cyber Shield** on the SOC Command Center hero (`CyberShieldScene.tsx`) with orbital radar rings, pointer parallax, and hover glow.
  - Interactive **3D Threat Globe** (`ThreatGlobeScene.tsx`) with glowing geolocated threat markers, moving network attack arcs toward the SOC core, floating particles, and hover inspection tooltips.
- **5 Core SOC Metrics**: Total security events, Critical threats, High-risk activities, Blocked IP addresses, and Threat detection percentage.
- **Live Security Event Monitoring & Explorer**:
  - Auto-polling live event table with pause/resume control.
  - Full-text search (`q`) + filters for **severity**, **event type**, **source IP**, and **date range** (`start_date`, `end_date`), plus server-side **pagination**.
  - Custom security event ingestion modal for testing live detections.
- **Transparent Threat Scoring Engine**:
  - **Suspicious IP detection** (threat-intel watchlist + SOC blocklist)
  - **Brute-force login detection** (`>= 5` failed auth attempts from same IP)
  - **Multiple failed login detection** (`2–4` failed attempts by IP/user)
  - **Unusual access detection** (off-hours UTC access, anomalous geolocation, sensitive endpoints, privilege escalation)
  - **Malware, Data Exfiltration & Port Scan indicators**
- **Real-Time Animated Alerts & Threat Details**:
  - Slide-in Framer Motion toast notifications when high/critical threats appear.
  - Dedicated Threat Details view with risk score gauge, rule-by-rule point breakdown, evidence timeline, IP block/unblock actions, and AI threat explanations.
- **Threat Analytics Page**: Time-series event vs. threat trends, event type breakdown, risk score histogram, top offending IPs, and triggered detection vectors.
- **Honest Storage Mode Distinction**: Explicitly distinguishes **Live Elasticsearch Mode** (`data_source: "elasticsearch"`) from **Demo Memory Mode** (`data_source: "demo-memory"`). If Elasticsearch credentials are configured and unreachable, the API returns HTTP `503` rather than silently spoofing memory fallback data.

---

## Architecture Diagram

```mermaid
flowchart TD
    A["Security Telemetry / Demo Generator / Custom Event UI"] -->|POST /api/events or /api/demo/generate| B["FastAPI Ingestion & Validation"]
    B --> C["Threat Scoring Engine\n(Brute Force, Multi-Fail, Suspicious IP, Unusual Access)"]
    C --> D{"Elasticsearch Configured?"}
    D -->|Yes| E[("Elasticsearch Cluster\nIndex: threatlens-events\nBlocklist: threatlens-blocked-ips")]
    D -->|No| F[("Explicit Demo Memory Store\n(Non-Persistent)")]
    E -->|Search, Filters, Pagination, Aggregations| G["FastAPI REST Endpoints\n(/stats, /events, /alerts, /analytics)"]
    F -->|In-Memory Search & Stats| G
    C --> H{"OPENAI_API_KEY Set?"}
    H -->|Yes| I["OpenAI Chat Completions\n(gpt-4o-mini)"]
    H -->|No| J["Deterministic Rules-Based\nFallback Analyst"]
    I --> G
    J --> G
    G -->|JSON over HTTPS| K["React + TypeScript + Tailwind UI\n(3D Shield, 3D Globe, Charts, Live Table)"]
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide Icons |
| **3D Graphics** | Three.js, `@react-three/fiber`, `@react-three/drei` |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic v2 |
| **Search & Storage** | Elasticsearch 8.x / 9.x (`threatlens-events` index) |
| **AI Analysis** | OpenAI API (`openai` SDK) with deterministic rules-based fallback |
| **Deployment** | Vercel (Frontend), Render (Backend), Elastic Cloud (Elasticsearch) |

---

## Project Structure

```text
ThreatLens-AI/
├── backend/
│   ├── app/
│   │   ├── routes/
│   │   │   ├── alerts.py        # Threat alert listing, detail, ack, AI explanation
│   │   │   ├── dashboard.py     # Dashboard KPIs & analytics aggregations
│   │   │   ├── events.py        # Event search, pagination, ingest, single-event AI explain
│   │   │   └── security.py      # IP blocklist & synthetic/sample log generators
│   │   ├── ai_analysis.py       # OpenAI integration + rules-based fallback engine
│   │   ├── config.py            # Environment variable configuration
│   │   ├── detection.py         # Threat scoring rules, geolocation & alert grouping
│   │   ├── elastic.py           # Elasticsearch client, mappings, search & aggregations
│   │   ├── generator.py         # Synthetic threat scenario generator & sample loader
│   │   ├── main.py              # FastAPI app, CORS, healthcheck & 503 ES handler
│   │   └── models.py            # Pydantic schemas
│   ├── sample_logs/
│   │   └── security_events.json # Sample threat telemetry records
│   ├── tests/
│   │   └── test_api.py          # Pytest integration tests
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── three/
│   │   │   │   ├── CyberShieldScene.tsx
│   │   │   │   └── ThreatGlobeScene.tsx
│   │   │   ├── Layout.tsx
│   │   │   ├── SeverityBadge.tsx
│   │   │   └── ToastNotifications.tsx
│   │   ├── pages/
│   │   │   ├── AlertsPage.tsx
│   │   │   ├── AnalyticsPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── LogsPage.tsx
│   │   │   └── ThreatDetailsPage.tsx
│   │   ├── services/api.ts
│   │   ├── types/threat.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vercel.json
├── render.yaml
├── START_HERE.txt
└── README.md
```

---

## Local Setup Instructions

### Prerequisites
- **Python 3.10+**
- **Node.js 20+** and **npm**
- *(Optional)* **Elastic Cloud** deployment (leave blank to run in Demo Memory Mode)
- *(Optional)* **OpenAI API key** (leave blank to use the rules-based explanation engine)

### 1. Start the Backend (Windows PowerShell)
```powershell
cd ThreatLens-AI\backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```
- Swagger API Docs: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/health`

Run backend tests:
```powershell
cd ThreatLens-AI\backend
.venv\Scripts\python.exe -m pytest -v
```

### 2. Start the Frontend (Second Terminal)
```powershell
cd ThreatLens-AI\frontend
npm install
copy .env.example .env
npm run dev
```
- Open the Vite URL shown in the terminal (default `http://localhost:5173`).

---

## Elasticsearch Cloud Setup Instructions

1. Sign in to [Elastic Cloud](https://cloud.elastic.co/) and create a deployment (Elasticsearch 8.x or Serverless/9.x).
2. Copy your **Elasticsearch Endpoint URL** (e.g., `https://my-cluster.es.us-central1.gcp.cloud.es.io`).
3. In Kibana, open **Stack Management → API Keys → Create API Key** scoped to indices `threatlens-events` and `threatlens-blocked-ips` (`create_index`, `index`, `read`, `write`, `manage`).
4. Set the credentials in `backend/.env`:
   ```env
   ELASTICSEARCH_URL=https://your-deployment.es.region.cloud.es.io
   ELASTICSEARCH_API_KEY=your_encoded_api_key
   ELASTICSEARCH_INDEX=threatlens-events
   ELASTICSEARCH_BLOCKLIST_INDEX=threatlens-blocked-ips
   ```
5. Restart the FastAPI server. The UI status badge will switch from **DEMO MODE** to **ELASTICSEARCH** (green), and the backend will automatically create the `threatlens-events` index with typed mappings (`timestamp`, `source_ip`, `destination_ip`, `event_type`, `severity`, `username`, `action`, `risk_score`, `description`, `location`, `lat`, `lon`, `threat_tags`).
6. Verify indexed documents in **Kibana Dev Tools**:
   ```http
   GET threatlens-events/_count
   GET threatlens-events/_search
   {
     "size": 10,
     "sort": [{ "timestamp": "desc" }]
   }
   ```

---

## Deployment Instructions (Render + Vercel)

### Backend on Render
1. Push your repository to GitHub.
2. In Render, click **New + → Blueprint** (using `render.yaml`) or **New Web Service**:
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Configure Environment Variables on Render:
   - `ELASTICSEARCH_URL`
   - `ELASTICSEARCH_API_KEY`
   - `ELASTICSEARCH_INDEX=threatlens-events`
   - `OPENAI_API_KEY` *(optional)*
   - `CORS_ORIGINS=https://your-app.vercel.app`

### Frontend on Vercel
1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `frontend` (`vercel.json` is already included for SPA routing).
3. Add Environment Variable:
   - `VITE_API_URL=https://your-render-service.onrender.com`
4. Deploy. Never add `ELASTICSEARCH_API_KEY` or `OPENAI_API_KEY` to Vercel/frontend environment variables.

---

## API Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Returns backend health, Elasticsearch connection mode, and active AI provider. |
| `GET` | `/api/dashboard/stats` | Returns the 5 KPI metrics, severity breakdown, recent events, and 3D globe threat nodes. |
| `GET` | `/api/analytics?hours=24` | Returns time-series event/threat buckets, event types, threat vectors, top source IPs, and risk histogram. |
| `GET` | `/api/events` | Search & filter logs (`q`, `severity`, `event_type`, `source_ip`, `start_date`, `end_date`, `page`, `page_size`). |
| `POST` | `/api/events` | Ingest a single security event, run threat scoring, and store in Elasticsearch/demo store. |
| `POST` | `/api/events/batch` | Bulk ingest up to 500 security events. |
| `GET` | `/api/events/{event_id}` | Fetch full details and rule breakdown for a single event. |
| `POST` | `/api/events/{event_id}/explain` | Generate AI or rules-based explanation for a single event. |
| `GET` | `/api/alerts` | List correlated high/critical threat alerts grouped by source IP. |
| `GET` | `/api/alerts/{alert_id}` | Get full incident details and evidence timeline for an alert. |
| `POST` | `/api/alerts/{alert_id}/explain` | Generate AI or rules-based threat explanation for an alert. |
| `POST` | `/api/alerts/{alert_id}/acknowledge` | Mark an alert as acknowledged. |
| `GET` | `/api/blocked-ips` | List blocked IP addresses. |
| `POST` | `/api/blocked-ips/block` | Block an IP address (`{ "ip": "...", "reason": "..." }`). |
| `POST` | `/api/blocked-ips/unblock` | Unblock an IP address (`{ "ip": "..." }`). |
| `POST` | `/api/demo/generate` | Generate synthetic security events (`{ "count": 35, "scenario": "mixed" }`). |
| `POST` | `/api/demo/load-samples` | Load curated events from `backend/sample_logs/security_events.json`. |

---

## Recording the Demo Video

Follow this 2–3 minute walkthrough script when recording your demo:

1. **Architecture & Status (0:00–0:25)**:
   - Show the **SOC Dashboard** landing hero with the rotating **3D Cyber Shield** and highlight the top-right badge showing **ELASTICSEARCH** (or **DEMO MODE**).
2. **Live Threat Generation & 3D Globe (0:25–0:55)**:
   - Click **Generate Synthetic Threats** (or **Load Sample Logs**).
   - Point out the animated slide-in **Real-Time Alert Toast**, the updated 5 KPI cards, and hover over glowing markers & moving attack arcs on the **3D Threat Globe**.
3. **Log Explorer Search & Filters (0:55–1:25)**:
   - Open **Log Explorer**, search by keyword or IP (e.g., `185.220.101.42`), filter by `critical` severity and date range, and demonstrate pagination or **Ingest Event**.
4. **Alerts, IP Blocking & AI Threat Details (1:25–2:15)**:
   - Open **Threat Alerts**, click **Block IP** on a brute-force attacker (showing Blocked IP count increment), then open **Details & AI**.
   - Show the rule-by-rule risk score breakdown and click **Generate AI Threat Explanation** to display the tailored analysis and mitigations.
5. **Threat Analytics & Elastic Verification (2:15–2:45)**:
   - Open **Threat Analytics** and toggle `1H` / `24H` / `7D` trend charts.
   - *(If Elastic Cloud is connected)* Switch to Kibana Dev Tools and run `GET threatlens-events/_count` to prove live Elasticsearch indexing.
