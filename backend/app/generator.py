from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import random
from uuid import uuid4
from .detection import classify_event, resolve_coordinates
from .models import EventIn

SAMPLE_FILE = Path(__file__).resolve().parent.parent / "sample_logs" / "security_events.json"

ATTACK_PROFILES = [
    {"ip": "185.220.101.42", "location": "Tor Exit Node", "lat": 52.3676, "lon": 4.9041},
    {"ip": "45.155.205.93", "location": "Moscow", "lat": 55.7558, "lon": 37.6173},
    {"ip": "91.240.118.172", "location": "Pyongyang", "lat": 39.0392, "lon": 125.7625},
    {"ip": "198.51.100.24", "location": "Unrecognized", "lat": -23.5505, "lon": -46.6333},
    {"ip": "203.0.113.99", "location": "Frankfurt", "lat": 50.1109, "lon": 8.6821},
]

NORMAL_PROFILES = [
    {"ip": "192.0.2.44", "location": "Hyderabad", "lat": 17.3850, "lon": 78.4867},
    {"ip": "198.51.100.77", "location": "Bengaluru", "lat": 12.9716, "lon": 77.5946},
    {"ip": "203.0.113.18", "location": "Singapore", "lat": 1.3521, "lon": 103.8198},
    {"ip": "192.0.2.88", "location": "London", "lat": 51.5072, "lon": -0.1276},
    {"ip": "198.51.100.120", "location": "New York", "lat": 40.7128, "lon": -74.0060},
]

USERS = ["alex", "sam", "jordan", "taylor", "priya", "admin", "svc_deploy"]
DEST_IPS = ["10.0.1.15", "10.0.2.40", "10.0.4.12", "10.0.8.99"]


def build_enriched_event(payload: EventIn, recent_events: list[dict], blocked_ips: set[str]) -> dict:
    now = payload.timestamp or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)

    raw = payload.model_dump()
    raw["timestamp"] = now.isoformat()
    lat, lon = resolve_coordinates(raw.get("location", "Unknown"), raw.get("lat"), raw.get("lon"))
    raw["lat"] = lat
    raw["lon"] = lon

    score, severity, reason, tags, breakdown = classify_event(raw, recent_events, blocked_ips)
    return raw | {
        "id": str(uuid4()),
        "risk_score": score,
        "severity": severity,
        "detection_reason": reason,
        "threat_tags": tags,
        "rule_breakdown": breakdown,
        "blocked": raw["source_ip"] in blocked_ips,
    }


def generate_synthetic_events(
    count: int,
    scenario: str,
    existing_events: list[dict],
    blocked_ips: set[str],
) -> list[dict]:
    now = datetime.now(timezone.utc)
    created: list[dict] = []
    brute_profile = random.choice(ATTACK_PROFILES)
    secondary_attacker = random.choice([p for p in ATTACK_PROFILES if p != brute_profile] or ATTACK_PROFILES)

    for i in range(count):
        ts = now - timedelta(minutes=random.randint(0, 180), seconds=random.randint(0, 59))
        # Ensure brute-force wave lands cleanly in the last few minutes
        if scenario == "brute_force" or (scenario == "mixed" and i < max(6, count // 5)):
            profile = brute_profile
            ts = now - timedelta(seconds=i * random.randint(4, 18))
            payload = EventIn(
                timestamp=ts,
                source_ip=profile["ip"],
                destination_ip="10.0.1.15",
                event_type="login",
                username="admin" if i % 2 == 0 else "alex",
                action="authenticate",
                status="failed",
                resource="/login",
                location=profile["location"],
                lat=profile["lat"],
                lon=profile["lon"],
                description=f"Automated failed login attempt #{i + 1} from {profile['ip']}",
            )
        elif scenario == "exfiltration" or (scenario == "mixed" and i == max(6, count // 5)):
            profile = secondary_attacker
            payload = EventIn(
                timestamp=now - timedelta(minutes=random.randint(2, 25)),
                source_ip=profile["ip"],
                destination_ip="10.0.8.99",
                event_type="data_exfiltration",
                username="svc_deploy",
                action="export_archive",
                status="success",
                resource="/db/export",
                location=profile["location"],
                lat=profile["lat"],
                lon=profile["lon"],
                description="Large encrypted outbound dataset transfer from payroll/customer archive",
            )
        elif scenario == "admin_anomaly" or (scenario == "mixed" and i == max(7, count // 5 + 1)):
            profile = secondary_attacker
            payload = EventIn(
                timestamp=now.replace(hour=2, minute=random.randint(5, 45)),
                source_ip=profile["ip"],
                destination_ip="10.0.2.40",
                event_type="privilege_escalation",
                username="jordan",
                action="privilege_change",
                status="success",
                resource="/iam/roles",
                location=profile["location"],
                lat=profile["lat"],
                lon=profile["lon"],
                description="Off-hours administrative IAM role elevation from unrecognized network",
            )
        elif scenario == "mixed" and i == max(8, count // 5 + 2):
            profile = random.choice(ATTACK_PROFILES)
            payload = EventIn(
                timestamp=now - timedelta(minutes=random.randint(1, 15)),
                source_ip=profile["ip"],
                destination_ip="10.0.4.12",
                event_type="malware",
                username="sam",
                action="execute_payload",
                status="blocked",
                resource="/tmp/agent_drop.bin",
                location=profile["location"],
                lat=profile["lat"],
                lon=profile["lon"],
                description="Suspicious unsigned binary execution attempt quarantined by sensor",
            )
        elif scenario == "mixed" and i % 7 == 0:
            profile = random.choice(ATTACK_PROFILES)
            payload = EventIn(
                timestamp=ts,
                source_ip=profile["ip"],
                destination_ip=random.choice(DEST_IPS),
                event_type=random.choice(["port_scan", "admin_access"]),
                username=random.choice(["admin", "taylor"]),
                action="scan" if i % 14 == 0 else "admin_access",
                status="denied" if i % 14 == 0 else "success",
                resource="/admin" if i % 14 != 0 else "/ports/22-443",
                location=profile["location"],
                lat=profile["lat"],
                lon=profile["lon"],
                description="Anomalous perimeter probe or administrative console access",
            )
        else:
            profile = random.choice(NORMAL_PROFILES)
            etype = random.choice(["login", "file_access", "api_request"])
            status = "failed" if etype == "login" and random.random() < 0.15 else "success"
            payload = EventIn(
                timestamp=ts,
                source_ip=profile["ip"],
                destination_ip=random.choice(DEST_IPS),
                event_type=etype,
                username=random.choice(USERS[:-2]),
                action="authenticate" if etype == "login" else random.choice(["read", "list", "download"]),
                status=status,
                resource=random.choice(["/api/users", "/reports/quarterly.csv", "/dashboard", "/login"]),
                location=profile["location"],
                lat=profile["lat"],
                lon=profile["lon"],
                description="Standard authenticated application telemetry",
            )

        enriched = build_enriched_event(payload, existing_events + created, blocked_ips)
        created.append(enriched)

    return sorted(created, key=lambda x: x["timestamp"], reverse=True)


def load_sample_events(existing_events: list[dict], blocked_ips: set[str]) -> list[dict]:
    if not SAMPLE_FILE.exists():
        return []
    raw_items = json.loads(SAMPLE_FILE.read_text(encoding="utf-8"))
    now = datetime.now(timezone.utc)
    created: list[dict] = []
    for idx, item in enumerate(raw_items):
        if not item.get("timestamp"):
            item["timestamp"] = (now - timedelta(minutes=idx * 4)).isoformat()
        payload = EventIn(**item)
        created.append(build_enriched_event(payload, existing_events + created, blocked_ips))
    return sorted(created, key=lambda x: x["timestamp"], reverse=True)
