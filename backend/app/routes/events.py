from fastapi import APIRouter, HTTPException, Query
from ..ai_analysis import explain_event
from ..elastic import (
    all_events,
    bulk_index_events,
    elastic_status,
    get_blocked_ips_map,
    get_event_by_id,
    index_event,
    search_events,
)
from ..generator import build_enriched_event
from ..models import BatchIngestRequest, EventIn

router = APIRouter(prefix="/api/events", tags=["Security Events"])


@router.get("")
def list_events(
    q: str = "",
    severity: str = "",
    event_type: str = "",
    source_ip: str = "",
    start_date: str = "",
    end_date: str = "",
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
):
    result = search_events(
        q=q,
        severity=severity,
        event_type=event_type,
        source_ip=source_ip,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )
    return result | {"elasticsearch": elastic_status()}


@router.post("")
def ingest_event(payload: EventIn):
    recent = all_events(limit=300)
    blocked = set(get_blocked_ips_map().keys())
    enriched = build_enriched_event(payload, recent, blocked)
    stored = index_event(enriched)
    return {"event": stored, "elasticsearch": elastic_status()}


@router.post("/batch")
def ingest_batch(payload: BatchIngestRequest):
    recent = all_events(limit=300)
    blocked = set(get_blocked_ips_map().keys())
    created = []
    for item in payload.events:
        enriched = build_enriched_event(item, recent + created, blocked)
        created.append(enriched)
    stored = bulk_index_events(created)
    return {"inserted": len(stored), "events": stored, "elasticsearch": elastic_status()}


@router.get("/{event_id}")
def get_event_detail(event_id: str):
    event = get_event_by_id(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Security event not found")
    return {"event": event, "elasticsearch": elastic_status()}


@router.post("/{event_id}/explain")
def explain_single_event(event_id: str):
    event = get_event_by_id(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Security event not found")
    return explain_event(event)
