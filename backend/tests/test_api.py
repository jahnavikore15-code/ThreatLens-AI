from datetime import datetime, timezone
import pytest
from fastapi.testclient import TestClient

from app import elastic
from app.main import app


@pytest.fixture(autouse=True)
def clean_memory():
    elastic.reset_memory_store()
    yield
    elastic.reset_memory_store()


client = TestClient(app)


def test_health_demo_mode():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["elasticsearch"]["mode"] == "demo-memory"
    assert body["elasticsearch"]["configured"] is False
    assert body["ai_provider"] in ("openai", "rules-based-fallback")


def test_ingest_and_threat_scoring_brute_force():
    # Send 5 failed logins from same IP -> triggers multiple failed logins then brute force
    for i in range(5):
        res = client.post(
            "/api/events",
            json={
                "source_ip": "185.220.101.42",
                "destination_ip": "10.0.1.15",
                "event_type": "login",
                "username": "admin",
                "action": "authenticate",
                "status": "failed",
                "resource": "/login",
                "location": "Tor Exit Node",
                "description": f"Attempt {i + 1}",
            },
        )
        assert res.status_code == 200
        event = res.json()["event"]
        assert event["data_source"] == "demo-memory"

    # Last event should be critical with brute_force tag
    assert event["risk_score"] >= 85
    assert event["severity"] == "critical"
    assert "brute_force" in event["threat_tags"]
    assert "suspicious_ip" in event["threat_tags"]
    assert len(event["rule_breakdown"]) >= 2


def test_unusual_access_and_ai_fallback():
    res = client.post(
        "/api/events",
        json={
            "timestamp": datetime(2026, 12, 2, 2, 30, tzinfo=timezone.utc).isoformat(),
            "source_ip": "203.0.113.55",
            "destination_ip": "10.0.2.40",
            "event_type": "privilege_escalation",
            "username": "jordan",
            "action": "privilege_change",
            "status": "success",
            "resource": "/iam/roles",
            "location": "Unrecognized",
            "description": "Off-hours role elevation",
        },
    )
    assert res.status_code == 200
    event = res.json()["event"]
    assert event["risk_score"] >= 65
    assert event["severity"] in ("high", "critical")
    assert "unusual_privilege_access" in event["threat_tags"]
    assert "off_hours_access" in event["threat_tags"]

    # Test single event explanation
    exp_res = client.post(f"/api/events/{event['id']}/explain")
    assert exp_res.status_code == 200
    exp = exp_res.json()
    assert exp["provider"] == "rules-based-fallback"
    assert len(exp["recommendations"]) >= 3


def test_search_filters_and_pagination():
    client.post("/api/demo/load-samples")

    # Search by severity + pagination
    res = client.get("/api/events?severity=critical&page=1&page_size=2")
    assert res.status_code == 200
    data = res.json()
    assert data["data_source"] == "demo-memory"
    assert data["page"] == 1
    assert data["page_size"] == 2
    assert len(data["events"]) <= 2
    assert all(e["severity"] == "critical" for e in data["events"])

    # Search by IP filter
    ip_res = client.get("/api/events?source_ip=185.220.101.42")
    assert ip_res.status_code == 200
    assert ip_res.json()["total"] == 5

    # Full-text search
    q_res = client.get("/api/events?q=quarterly")
    assert q_res.status_code == 200
    assert q_res.json()["total"] == 1


def test_dashboard_stats_alerts_block_ip_and_analytics():
    gen = client.post("/api/demo/generate", json={"count": 30, "scenario": "mixed"})
    assert gen.status_code == 200
    assert gen.json()["inserted"] == 30

    stats_res = client.get("/api/dashboard/stats")
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["total_events"] == 30
    assert stats["critical_threats"] >= 1
    assert stats["high_risk_activities"] >= 1
    assert stats["blocked_ips_count"] == 0
    assert stats["threat_detection_percentage"] > 0
    assert len(stats["globe_threats"]) >= 1

    alerts_res = client.get("/api/alerts")
    assert alerts_res.status_code == 200
    alerts = alerts_res.json()["alerts"]
    assert len(alerts) >= 1
    target_alert = alerts[0]

    # Block IP
    blk = client.post("/api/blocked-ips/block", json={"ip": target_alert["source_ip"], "reason": "Test block"})
    assert blk.status_code == 200

    stats_after = client.get("/api/dashboard/stats").json()
    assert stats_after["blocked_ips_count"] == 1

    # Explain alert
    exp = client.post(f"/api/alerts/{target_alert['id']}/explain")
    assert exp.status_code == 200
    assert "explanation" in exp.json()

    # Analytics
    ana = client.get("/api/analytics?hours=24")
    assert ana.status_code == 200
    ana_body = ana.json()
    assert len(ana_body["timeline"]) == 12
    assert len(ana_body["event_types"]) >= 1
    assert len(ana_body["top_source_ips"]) >= 1


def test_configured_elasticsearch_never_fakes_memory_fallback(monkeypatch):
    monkeypatch.setattr(elastic, "ELASTICSEARCH_URL", "https://invalid-es-host.example.invalid:9200")
    monkeypatch.setattr(elastic, "ELASTICSEARCH_API_KEY", "fake-key")
    monkeypatch.setattr(elastic, "_client", None)

    res = client.get("/api/events")
    assert res.status_code == 503
    assert "elasticsearch" in res.json()
    assert res.json()["elasticsearch"]["configured"] is True
    assert res.json()["elasticsearch"]["connected"] is False
