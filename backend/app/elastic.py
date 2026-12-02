from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
import math
from elasticsearch import Elasticsearch, helpers
from .config import (
    ELASTICSEARCH_API_KEY,
    ELASTICSEARCH_BLOCKLIST_INDEX,
    ELASTICSEARCH_CLOUD_ID,
    ELASTICSEARCH_INDEX,
    ELASTICSEARCH_URL,
)
from .detection import resolve_coordinates


class ElasticsearchUnavailableError(RuntimeError):
    """Raised when Elasticsearch is configured but unreachable or returning an error."""


_client: Elasticsearch | None = None
_memory_events: list[dict] = []
_memory_blocked_ips: dict[str, dict] = {}
_acknowledged_alerts: set[str] = set()


def is_elastic_configured() -> bool:
    return bool(ELASTICSEARCH_API_KEY and (ELASTICSEARCH_URL or ELASTICSEARCH_CLOUD_ID))


def get_client() -> Elasticsearch | None:
    global _client
    if not is_elastic_configured():
        return None
    if _client is None:
        if ELASTICSEARCH_CLOUD_ID:
            _client = Elasticsearch(
                cloud_id=ELASTICSEARCH_CLOUD_ID,
                api_key=ELASTICSEARCH_API_KEY,
                request_timeout=10,
            )
        else:
            _client = Elasticsearch(
                ELASTICSEARCH_URL,
                api_key=ELASTICSEARCH_API_KEY,
                request_timeout=10,
            )
    return _client


def elastic_status() -> dict:
    if not is_elastic_configured():
        return {
            "configured": False,
            "connected": False,
            "mode": "demo-memory",
            "index": ELASTICSEARCH_INDEX,
            "message": "Elasticsearch is not configured. Running in explicit Demo Memory Mode.",
        }
    try:
        client = get_client()
        ok = bool(client and client.ping())
        return {
            "configured": True,
            "connected": ok,
            "mode": "elasticsearch" if ok else "disconnected",
            "index": ELASTICSEARCH_INDEX,
            "message": (
                f"Connected to Elasticsearch index '{ELASTICSEARCH_INDEX}'"
                if ok
                else "Elasticsearch is configured but ping failed."
            ),
        }
    except Exception as exc:
        return {
            "configured": True,
            "connected": False,
            "mode": "disconnected",
            "index": ELASTICSEARCH_INDEX,
            "message": f"Elasticsearch error: {str(exc)[:180]}",
        }


def ensure_indices() -> None:
    client = get_client()
    if client is None:
        return
    try:
        if not client.indices.exists(index=ELASTICSEARCH_INDEX):
            client.indices.create(
                index=ELASTICSEARCH_INDEX,
                mappings={
                    "properties": {
                        "timestamp": {"type": "date"},
                        "source_ip": {"type": "ip", "ignore_malformed": True},
                        "destination_ip": {"type": "ip", "ignore_malformed": True},
                        "event_type": {"type": "keyword"},
                        "severity": {"type": "keyword"},
                        "username": {"type": "keyword"},
                        "action": {"type": "keyword"},
                        "status": {"type": "keyword"},
                        "resource": {"type": "keyword"},
                        "location": {"type": "keyword"},
                        "lat": {"type": "float"},
                        "lon": {"type": "float"},
                        "risk_score": {"type": "integer"},
                        "description": {"type": "text"},
                        "detection_reason": {"type": "text"},
                        "threat_tags": {"type": "keyword"},
                        "blocked": {"type": "boolean"},
                        "user_agent": {"type": "text"},
                    }
                },
            )
        if not client.indices.exists(index=ELASTICSEARCH_BLOCKLIST_INDEX):
            client.indices.create(
                index=ELASTICSEARCH_BLOCKLIST_INDEX,
                mappings={
                    "properties": {
                        "ip": {"type": "ip", "ignore_malformed": True},
                        "reason": {"type": "text"},
                        "blocked_at": {"type": "date"},
                    }
                },
            )
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed ensuring Elasticsearch index '{ELASTICSEARCH_INDEX}': {exc}") from exc


def get_blocked_ips_map() -> dict[str, dict]:
    if not is_elastic_configured():
        return dict(_memory_blocked_ips)
    try:
        client = get_client()
        ensure_indices()
        res = client.search(index=ELASTICSEARCH_BLOCKLIST_INDEX, query={"match_all": {}}, size=500)
        return {
            hit["_source"]["ip"]: hit["_source"]
            for hit in res["hits"]["hits"]
            if "ip" in hit["_source"]
        }
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed reading blocklist from Elasticsearch: {exc}") from exc


def block_ip(ip: str, reason: str) -> dict:
    record = {
        "ip": ip,
        "reason": reason,
        "blocked_at": datetime.now(timezone.utc).isoformat(),
    }
    if not is_elastic_configured():
        _memory_blocked_ips[ip] = record
        for e in _memory_events:
            if e.get("source_ip") == ip:
                e["blocked"] = True
        return record | {"data_source": "demo-memory"}
    try:
        client = get_client()
        ensure_indices()
        client.index(index=ELASTICSEARCH_BLOCKLIST_INDEX, id=ip, document=record, refresh="wait_for")
        client.update_by_query(
            index=ELASTICSEARCH_INDEX,
            query={"term": {"source_ip": ip}},
            script={"source": "ctx._source.blocked = true", "lang": "painless"},
            refresh=True,
        )
        return record | {"data_source": "elasticsearch"}
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed blocking IP in Elasticsearch: {exc}") from exc


def unblock_ip(ip: str) -> dict:
    if not is_elastic_configured():
        removed = _memory_blocked_ips.pop(ip, None)
        for e in _memory_events:
            if e.get("source_ip") == ip:
                e["blocked"] = False
        return {"ip": ip, "unblocked": bool(removed), "data_source": "demo-memory"}
    try:
        client = get_client()
        ensure_indices()
        client.delete(index=ELASTICSEARCH_BLOCKLIST_INDEX, id=ip, ignore=[404], refresh="wait_for")
        client.update_by_query(
            index=ELASTICSEARCH_INDEX,
            query={"term": {"source_ip": ip}},
            script={"source": "ctx._source.blocked = false", "lang": "painless"},
            refresh=True,
        )
        return {"ip": ip, "unblocked": True, "data_source": "elasticsearch"}
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed unblocking IP in Elasticsearch: {exc}") from exc


def index_event(event: dict) -> dict:
    if not is_elastic_configured():
        doc = event | {"data_source": "demo-memory"}
        _memory_events.insert(0, doc)
        if len(_memory_events) > 2000:
            _memory_events.pop()
        return doc
    try:
        client = get_client()
        ensure_indices()
        doc = event | {"data_source": "elasticsearch"}
        client.index(index=ELASTICSEARCH_INDEX, id=doc["id"], document=doc, refresh="wait_for")
        return doc
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed indexing event in Elasticsearch: {exc}") from exc


def bulk_index_events(events: list[dict]) -> list[dict]:
    if not events:
        return []
    if not is_elastic_configured():
        docs = [e | {"data_source": "demo-memory"} for e in events]
        for d in docs:
            _memory_events.insert(0, d)
        del _memory_events[2000:]
        return docs
    try:
        client = get_client()
        ensure_indices()
        docs = [e | {"data_source": "elasticsearch"} for e in events]
        actions = [{"_index": ELASTICSEARCH_INDEX, "_id": d["id"], "_source": d} for d in docs]
        helpers.bulk(client, actions, refresh="wait_for")
        return docs
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed bulk indexing events in Elasticsearch: {exc}") from exc


def all_events(limit: int = 1000) -> list[dict]:
    if not is_elastic_configured():
        return [e | {"data_source": "demo-memory"} for e in _memory_events[:limit]]
    try:
        client = get_client()
        ensure_indices()
        response = client.search(
            index=ELASTICSEARCH_INDEX,
            query={"match_all": {}},
            size=limit,
            sort=[{"timestamp": {"order": "desc"}}],
        )
        return [hit["_source"] | {"id": hit["_id"], "data_source": "elasticsearch"} for hit in response["hits"]["hits"]]
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed fetching events from Elasticsearch: {exc}") from exc


def get_event_by_id(event_id: str) -> dict | None:
    if not is_elastic_configured():
        for e in _memory_events:
            if e.get("id") == event_id:
                return e | {"data_source": "demo-memory"}
        return None
    try:
        client = get_client()
        ensure_indices()
        res = client.get(index=ELASTICSEARCH_INDEX, id=event_id, ignore=[404])
        if not res or not res.get("found"):
            return None
        return res["_source"] | {"id": res["_id"], "data_source": "elasticsearch"}
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed reading event '{event_id}' from Elasticsearch: {exc}") from exc


def _parse_dt(val: str | None) -> datetime | None:
    if not val:
        return None
    try:
        dt = datetime.fromisoformat(val.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except ValueError:
        return None


def search_events(
    q: str = "",
    severity: str = "",
    event_type: str = "",
    source_ip: str = "",
    start_date: str = "",
    end_date: str = "",
    page: int = 1,
    page_size: int = 25,
) -> dict:
    if not is_elastic_configured():
        rows = list(_memory_events)
        if q:
            ql = q.lower()
            rows = [
                e for e in rows
                if ql in " ".join(
                    str(e.get(k, ""))
                    for k in ("username", "source_ip", "destination_ip", "event_type", "resource", "location", "description", "detection_reason", "action")
                ).lower()
            ]
        if severity:
            rows = [e for e in rows if (e.get("severity") or "").lower() == severity.lower()]
        if event_type:
            rows = [e for e in rows if (e.get("event_type") or "").lower() == event_type.lower()]
        if source_ip:
            rows = [e for e in rows if source_ip.strip() in (e.get("source_ip") or "")]
        start_dt = _parse_dt(start_date)
        end_dt = _parse_dt(end_date)
        if end_dt and len(end_date) == 10:
            end_dt = end_dt + timedelta(days=1) - timedelta(seconds=1)
        if start_dt:
            rows = [e for e in rows if (_parse_dt(e.get("timestamp")) or datetime.min.replace(tzinfo=timezone.utc)) >= start_dt]
        if end_dt:
            rows = [e for e in rows if (_parse_dt(e.get("timestamp")) or datetime.max.replace(tzinfo=timezone.utc)) <= end_dt]

        total = len(rows)
        total_pages = max(1, math.ceil(total / page_size))
        offset = (page - 1) * page_size
        sliced = [e | {"data_source": "demo-memory"} for e in rows[offset : offset + page_size]]
        return {
            "events": sliced,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "data_source": "demo-memory",
        }

    try:
        client = get_client()
        ensure_indices()
        filters: list[dict] = []
        if severity:
            filters.append({"term": {"severity": severity.lower()}})
        if event_type:
            filters.append({"term": {"event_type": event_type.lower()}})
        if source_ip:
            filters.append({"term": {"source_ip": source_ip.strip()}})
        if start_date or end_date:
            rng: dict = {}
            if start_date:
                rng["gte"] = start_date
            if end_date:
                rng["lte"] = f"{end_date}T23:59:59Z" if len(end_date) == 10 else end_date
            filters.append({"range": {"timestamp": rng}})

        must = (
            [
                {
                    "multi_match": {
                        "query": q,
                        "fields": [
                            "username^2",
                            "source_ip^2",
                            "destination_ip",
                            "event_type",
                            "resource",
                            "location",
                            "description",
                            "detection_reason",
                        ],
                        "type": "best_fields",
                        "fuzziness": "AUTO",
                    }
                }
            ]
            if q
            else [{"match_all": {}}]
        )

        offset = (page - 1) * page_size
        res = client.search(
            index=ELASTICSEARCH_INDEX,
            query={"bool": {"must": must, "filter": filters}},
            from_=offset,
            size=page_size,
            sort=[{"timestamp": {"order": "desc"}}],
            track_total_hits=True,
        )
        total = res["hits"]["total"]["value"] if isinstance(res["hits"]["total"], dict) else int(res["hits"]["total"])
        total_pages = max(1, math.ceil(total / page_size))
        events = [hit["_source"] | {"id": hit["_id"], "data_source": "elasticsearch"} for hit in res["hits"]["hits"]]
        return {
            "events": events,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "data_source": "elasticsearch",
        }
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Elasticsearch search failed: {exc}") from exc


def get_dashboard_stats() -> dict:
    blocked_map = get_blocked_ips_map()
    blocked_count = len(blocked_map)

    if not is_elastic_configured():
        events = list(_memory_events)
        total_events = len(events)
        counts = {s: sum(1 for e in events if e.get("severity") == s) for s in ("low", "medium", "high", "critical")}
        critical_threats = counts["critical"]
        high_risk_activities = counts["high"] + counts["critical"]
        detected_threats = sum(1 for e in events if e.get("risk_score", 0) >= 35)
        detection_pct = round((detected_threats / total_events) * 100, 1) if total_events else 0.0
        globe_threats = _build_globe_threats(events, blocked_map)
        return {
            "total_events": total_events,
            "critical_threats": critical_threats,
            "high_risk_activities": high_risk_activities,
            "blocked_ips_count": blocked_count,
            "threat_detection_percentage": detection_pct,
            "severity_breakdown": counts,
            "recent_events": [e | {"data_source": "demo-memory"} for e in events[:10]],
            "globe_threats": globe_threats,
            "data_source": "demo-memory",
        }

    try:
        client = get_client()
        ensure_indices()
        res = client.search(
            index=ELASTICSEARCH_INDEX,
            size=10,
            sort=[{"timestamp": {"order": "desc"}}],
            track_total_hits=True,
            aggs={
                "by_severity": {"terms": {"field": "severity", "size": 10}},
                "detected_threats": {"filter": {"range": {"risk_score": {"gte": 35}}}},
                "top_geo_sources": {
                    "terms": {"field": "source_ip", "size": 20},
                    "aggs": {
                        "max_risk": {"max": {"field": "risk_score"}},
                        "sample": {"top_hits": {"size": 1, "sort": [{"timestamp": {"order": "desc"}}]}},
                    },
                },
            },
        )
        total_events = res["hits"]["total"]["value"] if isinstance(res["hits"]["total"], dict) else int(res["hits"]["total"])
        counts = {"low": 0, "medium": 0, "high": 0, "critical": 0}
        for bucket in res.get("aggregations", {}).get("by_severity", {}).get("buckets", []):
            if bucket["key"] in counts:
                counts[bucket["key"]] = bucket["doc_count"]

        critical_threats = counts["critical"]
        high_risk_activities = counts["high"] + counts["critical"]
        detected_threats = res.get("aggregations", {}).get("detected_threats", {}).get("doc_count", 0)
        detection_pct = round((detected_threats / total_events) * 100, 1) if total_events else 0.0
        recent = [hit["_source"] | {"id": hit["_id"], "data_source": "elasticsearch"} for hit in res["hits"]["hits"]]

        globe_threats = []
        for bucket in res.get("aggregations", {}).get("top_geo_sources", {}).get("buckets", []):
            hits = bucket.get("sample", {}).get("hits", {}).get("hits", [])
            if not hits:
                continue
            src = hits[0]["_source"]
            max_risk = int(bucket.get("max_risk", {}).get("value") or src.get("risk_score", 0))
            lat, lon = resolve_coordinates(src.get("location", "Unknown"), src.get("lat"), src.get("lon"))
            globe_threats.append({
                "ip": bucket["key"],
                "location": src.get("location", "Unknown"),
                "lat": lat,
                "lon": lon,
                "count": bucket["doc_count"],
                "risk_score": max_risk,
                "severity": "critical" if max_risk >= 85 else "high" if max_risk >= 65 else "medium" if max_risk >= 35 else "low",
                "blocked": bucket["key"] in blocked_map,
            })

        return {
            "total_events": total_events,
            "critical_threats": critical_threats,
            "high_risk_activities": high_risk_activities,
            "blocked_ips_count": blocked_count,
            "threat_detection_percentage": detection_pct,
            "severity_breakdown": counts,
            "recent_events": recent,
            "globe_threats": globe_threats,
            "data_source": "elasticsearch",
        }
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed aggregating dashboard stats from Elasticsearch: {exc}") from exc


def _build_globe_threats(events: list[dict], blocked_map: dict) -> list[dict]:
    by_ip: dict[str, list[dict]] = defaultdict(list)
    for e in events:
        by_ip[e.get("source_ip", "0.0.0.0")].append(e)
    nodes = []
    for ip, rows in by_ip.items():
        latest = rows[0]
        max_risk = max(r.get("risk_score", 0) for r in rows)
        lat, lon = resolve_coordinates(latest.get("location", "Unknown"), latest.get("lat"), latest.get("lon"))
        nodes.append({
            "ip": ip,
            "location": latest.get("location", "Unknown"),
            "lat": lat,
            "lon": lon,
            "count": len(rows),
            "risk_score": max_risk,
            "severity": "critical" if max_risk >= 85 else "high" if max_risk >= 65 else "medium" if max_risk >= 35 else "low",
            "blocked": ip in blocked_map,
        })
    return sorted(nodes, key=lambda n: n["risk_score"], reverse=True)[:20]


def get_analytics(hours: int = 24) -> dict:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    blocked_map = get_blocked_ips_map()

    if not is_elastic_configured():
        events = [
            e for e in _memory_events
            if (_parse_dt(e.get("timestamp")) or datetime.now(timezone.utc)) >= cutoff
        ]
        return _compute_analytics_from_list(events, hours, blocked_map, "demo-memory")

    try:
        client = get_client()
        ensure_indices()
        interval = "15m" if hours <= 6 else "1h" if hours <= 48 else "6h"
        res = client.search(
            index=ELASTICSEARCH_INDEX,
            size=0,
            query={"range": {"timestamp": {"gte": cutoff.isoformat()}}},
            aggs={
                "timeline": {
                    "date_histogram": {"field": "timestamp", "fixed_interval": interval, "min_doc_count": 0},
                    "aggs": {
                        "threats": {"filter": {"range": {"risk_score": {"gte": 65}}}},
                        "critical": {"filter": {"term": {"severity": "critical"}}},
                    },
                },
                "by_event_type": {"terms": {"field": "event_type", "size": 12}},
                "by_tags": {"terms": {"field": "threat_tags.keyword","size": 12}},
                "top_ips": {
                    "terms": {"field": "source_ip", "size": 8},
                    "aggs": {
                        "max_risk": {"max": {"field": "risk_score"}},
                        "avg_risk": {"avg": {"field": "risk_score"}},
                    },
                },
                "risk_histogram": {"histogram": {"field": "risk_score", "interval": 20, "min_doc_count": 0}},
            },
        )
        aggs = res.get("aggregations", {})
        timeline = [
            {
                "time": b["key_as_string"][11:16] if len(b.get("key_as_string", "")) >= 16 else b.get("key_as_string", ""),
                "timestamp": b.get("key_as_string", ""),
                "events": b["doc_count"],
                "threats": b.get("threats", {}).get("doc_count", 0),
                "critical": b.get("critical", {}).get("doc_count", 0),
            }
            for b in aggs.get("timeline", {}).get("buckets", [])
        ]
        event_types = [
            {"name": b["key"], "count": b["doc_count"]}
            for b in aggs.get("by_event_type", {}).get("buckets", [])
        ]
        threat_vectors = [
            {"tag": b["key"].replace("_", " "), "count": b["doc_count"]}
            for b in aggs.get("by_tags", {}).get("buckets", [])
        ]
        top_ips = [
            {
                "ip": b["key"],
                "count": b["doc_count"],
                "max_risk": int(b.get("max_risk", {}).get("value") or 0),
                "avg_risk": round(float(b.get("avg_risk", {}).get("value") or 0), 1),
                "blocked": b["key"] in blocked_map,
            }
            for b in aggs.get("top_ips", {}).get("buckets", [])
        ]
        risk_distribution = [
            {"range": f"{int(b['key'])}-{int(b['key']) + 19}", "count": b["doc_count"]}
            for b in aggs.get("risk_histogram", {}).get("buckets", [])
        ]
        return {
            "hours": hours,
            "timeline": timeline,
            "event_types": event_types,
            "threat_vectors": threat_vectors,
            "top_source_ips": top_ips,
            "risk_distribution": risk_distribution,
            "data_source": "elasticsearch",
        }
    except ElasticsearchUnavailableError:
        raise
    except Exception as exc:
        raise ElasticsearchUnavailableError(f"Failed fetching analytics from Elasticsearch: {exc}") from exc


def _compute_analytics_from_list(events: list[dict], hours: int, blocked_map: dict, data_source: str) -> dict:
    # Build evenly spaced timeline buckets
    now = datetime.now(timezone.utc)
    bucket_count = 12
    step = timedelta(hours=hours) / bucket_count
    buckets = []
    for i in range(bucket_count):
        start = now - timedelta(hours=hours) + step * i
        end = start + step
        in_bucket = [
            e for e in events
            if start <= (_parse_dt(e.get("timestamp")) or now) < (end + timedelta(seconds=1) if i == bucket_count - 1 else end)
        ]
        buckets.append({
            "time": start.strftime("%H:%M") if hours <= 48 else start.strftime("%m/%d %H:%M"),
            "timestamp": start.isoformat(),
            "events": len(in_bucket),
            "threats": sum(1 for e in in_bucket if e.get("risk_score", 0) >= 65),
            "critical": sum(1 for e in in_bucket if e.get("severity") == "critical"),
        })

    type_counts = Counter(e.get("event_type", "unknown") for e in events)
    tag_counts = Counter(t for e in events for t in e.get("threat_tags", []))
    ip_groups: dict[str, list[dict]] = defaultdict(list)
    for e in events:
        ip_groups[e.get("source_ip", "0.0.0.0")].append(e)

    top_ips = sorted(
        [
            {
                "ip": ip,
                "count": len(rows),
                "max_risk": max(r.get("risk_score", 0) for r in rows),
                "avg_risk": round(sum(r.get("risk_score", 0) for r in rows) / len(rows), 1),
                "blocked": ip in blocked_map,
            }
            for ip, rows in ip_groups.items()
        ],
        key=lambda x: (x["max_risk"], x["count"]),
        reverse=True,
    )[:8]

    risk_ranges = [(0, 19), (20, 39), (40, 59), (60, 79), (80, 100)]
    risk_dist = [
        {
            "range": f"{lo}-{hi}",
            "count": sum(1 for e in events if lo <= e.get("risk_score", 0) <= hi),
        }
        for lo, hi in risk_ranges
    ]

    return {
        "hours": hours,
        "timeline": buckets,
        "event_types": [{"name": k, "count": v} for k, v in type_counts.most_common(12)],
        "threat_vectors": [{"tag": k.replace("_", " "), "count": v} for k, v in tag_counts.most_common(12)],
        "top_source_ips": top_ips,
        "risk_distribution": risk_dist,
        "data_source": data_source,
    }


def acknowledge_alert(alert_id: str) -> dict:
    _acknowledged_alerts.add(alert_id)
    return {"id": alert_id, "acknowledged": True}


def get_acknowledged_alerts() -> set[str]:
    return set(_acknowledged_alerts)


def reset_memory_store() -> None:
    """Helper used in automated tests to clear demo-memory state."""
    _memory_events.clear()
    _memory_blocked_ips.clear()
    _acknowledged_alerts.clear()
