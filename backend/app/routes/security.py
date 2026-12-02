from fastapi import APIRouter
from ..elastic import (
    all_events,
    block_ip,
    bulk_index_events,
    elastic_status,
    get_blocked_ips_map,
    unblock_ip,
)
from ..generator import generate_synthetic_events, load_sample_events
from ..models import BlockIpRequest, DemoGenerateRequest, UnblockIpRequest

router = APIRouter(prefix="/api", tags=["SOC Operations & Demo Generator"])


@router.get("/blocked-ips")
def list_blocked_ips():
    blocked = get_blocked_ips_map()
    return {
        "blocked_ips": list(blocked.values()),
        "count": len(blocked),
        "elasticsearch": elastic_status(),
    }


@router.post("/blocked-ips/block")
def block_source_ip(payload: BlockIpRequest):
    record = block_ip(payload.ip.strip(), payload.reason.strip())
    return {"status": "blocked", "record": record, "elasticsearch": elastic_status()}


@router.post("/blocked-ips/unblock")
def unblock_source_ip(payload: UnblockIpRequest):
    result = unblock_ip(payload.ip.strip())
    return {"status": "unblocked", "result": result, "elasticsearch": elastic_status()}


@router.post("/demo/generate")
def generate_demo_events(request: DemoGenerateRequest):
    existing = all_events(limit=300)
    blocked = set(get_blocked_ips_map().keys())
    created = generate_synthetic_events(request.count, request.scenario, existing, blocked)
    stored = bulk_index_events(created)
    return {
        "inserted": len(stored),
        "scenario": request.scenario,
        "events": stored[:10],
        "elasticsearch": elastic_status(),
    }


@router.post("/demo/load-samples")
def load_samples():
    existing = all_events(limit=300)
    blocked = set(get_blocked_ips_map().keys())
    created = load_sample_events(existing, blocked)
    stored = bulk_index_events(created)
    return {
        "inserted": len(stored),
        "events": stored,
        "elasticsearch": elastic_status(),
    }
