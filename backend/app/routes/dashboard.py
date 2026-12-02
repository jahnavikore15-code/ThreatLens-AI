from fastapi import APIRouter, Query
from ..detection import build_alerts
from ..elastic import (
    all_events,
    elastic_status,
    get_acknowledged_alerts,
    get_analytics,
    get_blocked_ips_map,
    get_dashboard_stats,
)

router = APIRouter(prefix="/api", tags=["Dashboard & Analytics"])


@router.get("/dashboard/stats")
def dashboard_stats():
    stats = get_dashboard_stats()
    events = all_events(limit=500)
    blocked = set(get_blocked_ips_map().keys())
    alerts = build_alerts(events, blocked, get_acknowledged_alerts())
    return stats | {
        "total_alerts": len(alerts),
        "critical_alerts": sum(1 for a in alerts if a["severity"] == "critical"),
        "elasticsearch": elastic_status(),
    }


@router.get("/summary")
def summary_compat():
    """Backwards-compatible summary endpoint returning full dashboard metrics."""
    return dashboard_stats()


@router.get("/analytics")
def analytics(hours: int = Query(24, ge=1, le=168)):
    data = get_analytics(hours=hours)
    return data | {"elasticsearch": elastic_status()}
