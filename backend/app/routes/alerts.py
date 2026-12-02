from fastapi import APIRouter, HTTPException
from ..ai_analysis import explain_incident
from ..detection import build_alerts
from ..elastic import (
    acknowledge_alert,
    all_events,
    elastic_status,
    get_acknowledged_alerts,
    get_blocked_ips_map,
)

router = APIRouter(prefix="/api/alerts", tags=["Threat Alerts"])


@router.get("")
def list_alerts():
    events = all_events(limit=1000)
    blocked = set(get_blocked_ips_map().keys())
    alerts = build_alerts(events, blocked, get_acknowledged_alerts())
    return {"alerts": alerts, "total": len(alerts), "elasticsearch": elastic_status()}


@router.get("/{alert_id}")
def get_alert(alert_id: str):
    events = all_events(limit=1000)
    blocked = set(get_blocked_ips_map().keys())
    for alert in build_alerts(events, blocked, get_acknowledged_alerts()):
        if alert["id"] == alert_id:
            return alert | {"elasticsearch": elastic_status()}
    raise HTTPException(status_code=404, detail="Threat alert not found")


@router.post("/{alert_id}/explain")
def explain_alert(alert_id: str):
    events = all_events(limit=1000)
    blocked = set(get_blocked_ips_map().keys())
    for alert in build_alerts(events, blocked, get_acknowledged_alerts()):
        if alert["id"] == alert_id:
            return explain_incident(alert)
    raise HTTPException(status_code=404, detail="Threat alert not found")


@router.post("/{alert_id}/acknowledge")
def ack_alert(alert_id: str):
    return acknowledge_alert(alert_id)
