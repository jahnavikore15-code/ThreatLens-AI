from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .config import CORS_ORIGINS, OPENAI_API_KEY
from .elastic import ElasticsearchUnavailableError, elastic_status
from .routes import alerts, dashboard, events, security


app = FastAPI(
    title="ThreatLens AI – Intelligent Cyber Threat Detection API",
    description="AI-powered cybersecurity telemetry ingestion, Elasticsearch search, threat scoring, and incident explanation API.",
    version="2.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://threat-lens-ai-1.vercel.app",
        "https://threat-lens-dg6rk0tkv-jahnavikore15-7271s-projects.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ElasticsearchUnavailableError)
async def handle_elasticsearch_error(_request: Request, exc: ElasticsearchUnavailableError):
    return JSONResponse(
        status_code=503,
        content={
            "detail": str(exc),
            "elasticsearch": elastic_status(),
        },
    )


@app.get("/")
def root():
    return {
        "name": "ThreatLens AI API",
        "version": "2.0.0",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health():
    es = elastic_status()
    return {
        "status": "ok" if (not es["configured"] or es["connected"]) else "degraded",
        "elasticsearch": es,
        "ai_provider": "openai" if OPENAI_API_KEY else "rules-based-fallback",
    }


app.include_router(dashboard.router)
app.include_router(events.router)
app.include_router(alerts.router)
app.include_router(security.router)
