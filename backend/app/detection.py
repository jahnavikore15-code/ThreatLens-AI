from collections import defaultdict
from datetime import datetime, timezone

# Curated threat-intel watchlist for suspicious IP detection (TEST-NET / documentation & known tor/scanner ranges)
SUSPICIOUS_IPS = {
    "185.220.101.42": "Known Tor exit node / anonymous relay",
    "45.155.205.93": "Known automated credential-stuffing scanner",
    "91.240.118.172": "Flagged brute-force infrastructure",
    "198.51.100.24": "Repeated malicious authentication origin",
    "203.0.113.99": "Flagged command-and-control probe source",
}

SENSITIVE_RESOURCES = (
    "/admin",
    "/api/keys",
    "/api/secrets",
    "/etc/shadow",
    "/etc/passwd",
    "/db/export",
    "/reports/payroll",
    "/.env",
    "/iam/roles",
)

UNUSUAL_LOCATIONS = {"Unknown", "Unrecognized", "Tor Exit Node", "Anonymous Proxy"}

GEO_COORDINATES = {
    "Hyderabad": (17.3850, 78.4867),
    "Bengaluru": (12.9716, 77.5946),
    "Mumbai": (19.0760, 72.8777),
    "New York": (40.7128, -74.0060),
    "London": (51.5072, -0.1276),
    "Frankfurt": (50.1109, 8.6821),
    "Singapore": (1.3521, 103.8198),
    "Tokyo": (35.6762, 139.6503),
    "Moscow": (55.7558, 37.6173),
    "Pyongyang": (39.0392, 125.7625),
    "Tor Exit Node": (52.3676, 4.9041),
    "Anonymous Proxy": (47.3769, 8.5417),
    "Unrecognized": (-23.5505, -46.6333),
    "Unknown": (35.6895, 51.3890),
}


def resolve_coordinates(location: str, lat: float | None = None, lon: float | None = None) -> tuple[float, float]:
    if lat is not None and lon is not None:
        return float(lat), float(lon)
    return GEO_COORDINATES.get(location, (20.0, 0.0))


def _parse_iso(ts: str | None) -> datetime | None:
    if not ts:
        return None
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError:
        return None


def classify_event(event: dict, recent_events: list[dict], blocked_ips: set[str] | None = None):
    """
    Evaluate an incoming security event against ThreatLens detection rules:
    1. Suspicious IP detection (threat intel + blocklist)
    2. Brute-force login detection (>= 5 failed auth events from same IP)
    3. Multiple failed login detection (2-4 failed auth events from same IP/user)
    4. Unusual access detection (off-hours, anomalous location, sensitive resources, privilege escalation)
    5. High-severity attack vectors (malware, data exfiltration, port scan)
    """
    blocked_ips = blocked_ips or set()
    score = 6
    breakdown: list[dict] = []
    tags: list[str] = []

    source_ip = event.get("source_ip", "0.0.0.0")
    username = event.get("username", "unknown")
    event_type = (event.get("event_type") or "").lower()
    action = (event.get("action") or "").lower()
    status = (event.get("status") or "").lower()
    resource = (event.get("resource") or "").lower()
    location = event.get("location") or "Unknown"

    # 1. Suspicious IP detection
    if source_ip in blocked_ips:
        score += 35
        tags.append("blocked_ip_activity")
        breakdown.append({
            "rule": "Blocked IP Activity",
            "points": 35,
            "detail": f"Source IP {source_ip} is currently on the ThreatLens blocklist",
        })
    elif source_ip in SUSPICIOUS_IPS:
        score += 28
        tags.append("suspicious_ip")
        breakdown.append({
            "rule": "Suspicious IP Intelligence",
            "points": 28,
            "detail": f"{source_ip}: {SUSPICIOUS_IPS[source_ip]}",
        })

    # 2 & 3. Brute-force & Multiple Failed Login detection
    is_auth_event = event_type in ("login", "authentication", "brute_force", "ssh_login")
    if is_auth_event and status in ("failed", "denied"):
        failed_same_ip = [
            e for e in recent_events
            if e.get("source_ip") == source_ip
            and (e.get("event_type") or "").lower() in ("login", "authentication", "brute_force", "ssh_login")
            and (e.get("status") or "").lower() in ("failed", "denied")
        ]
        failed_same_user = [
            e for e in recent_events
            if e.get("username") == username
            and username not in ("unknown", "")
            and (e.get("event_type") or "").lower() in ("login", "authentication", "brute_force", "ssh_login")
            and (e.get("status") or "").lower() in ("failed", "denied")
        ]
        total_ip_failures = len(failed_same_ip) + 1
        total_user_failures = len(failed_same_user) + 1

        if total_ip_failures >= 5 or event_type == "brute_force":
            score += 65
            tags.append("brute_force")
            breakdown.append({
                "rule": "Brute-Force Login Attack",
                "points": 65,
                "detail": f"{total_ip_failures} failed authentication attempts detected from IP {source_ip}",
            })
        elif total_ip_failures >= 2 or total_user_failures >= 3:
            score += 38
            tags.append("multiple_failed_logins")
            breakdown.append({
                "rule": "Multiple Failed Logins",
                "points": 38,
                "detail": f"{max(total_ip_failures, total_user_failures)} failed sign-in attempts (IP: {source_ip}, user: {username})",
            })
        else:
            score += 18
            tags.append("failed_login")
            breakdown.append({
                "rule": "Failed Authentication",
                "points": 18,
                "detail": f"Single failed login attempt for user '{username}'",
            })

    # 4. Unusual Access detection
    if action in ("privilege_change", "privilege_escalation", "admin_access", "sudo_root", "role_grant") or event_type in (
        "admin_access",
        "privilege_escalation",
    ):
        pts = 36 if status == "success" else 28
        score += pts
        tags.append("unusual_privilege_access")
        breakdown.append({
            "rule": "Privileged / Admin Access",
            "points": pts,
            "detail": f"Sensitive administrative action '{action or event_type}' on {resource or '/'}",
        })

    if any(resource.startswith(prefix) or prefix in resource for prefix in SENSITIVE_RESOURCES):
        score += 20
        tags.append("sensitive_resource")
        breakdown.append({
            "rule": "Sensitive Resource Access",
            "points": 20,
            "detail": f"Access targeted sensitive endpoint '{event.get('resource')}'",
        })

    if location in UNUSUAL_LOCATIONS:
        score += 16
        tags.append("anomalous_location")
        breakdown.append({
            "rule": "Unusual Geolocation",
            "points": 16,
            "detail": f"Origin location '{location}' flagged as anomalous or anonymized",
        })

    ts_dt = _parse_iso(event.get("timestamp"))
    if ts_dt is not None:
        utc_hour = ts_dt.astimezone(timezone.utc).hour
        if 0 <= utc_hour <= 4 and event_type in ("admin_access", "file_access", "data_exfiltration", "privilege_escalation"):
            score += 15
            tags.append("off_hours_access")
            breakdown.append({
                "rule": "Off-Hours Access Anomaly",
                "points": 15,
                "detail": f"Activity occurred during unusual off-hours window ({utc_hour:02d}:00 UTC)",
            })

    # 5. Severe threat vectors
    if event_type == "malware":
        score += 76
        tags.append("malware_indicator")
        breakdown.append({
            "rule": "Malware Signature / Payload",
            "points": 76,
            "detail": "Endpoint or network telemetry matched malware execution behavior",
        })
    elif event_type == "data_exfiltration":
        score += 70
        tags.append("data_exfiltration")
        breakdown.append({
            "rule": "Unusual Data Exfiltration",
            "points": 70,
            "detail": f"High-volume outbound transfer or sensitive export from {resource or 'internal store'}",
        })
    elif event_type == "port_scan":
        score += 48
        tags.append("reconnaissance")
        breakdown.append({
            "rule": "Network Port Scan",
            "points": 48,
            "detail": f"Automated port/service enumeration detected from {source_ip}",
        })

    score = min(max(score, 0), 100)
    severity = (
        "critical" if score >= 85
        else "high" if score >= 65
        else "medium" if score >= 35
        else "low"
    )
    reason = "; ".join(item["detail"] for item in breakdown) if breakdown else "Baseline routine telemetry (no suspicious indicators)"
    return score, severity, reason, sorted(set(tags)), breakdown


def build_alerts(events: list[dict], blocked_ips: set[str] | None = None, acknowledged_ids: set[str] | None = None):
    blocked_ips = blocked_ips or set()
    acknowledged_ids = acknowledged_ids or set()

    grouped: dict[str, list[dict]] = defaultdict(list)
    for event in events:
        if event.get("risk_score", 0) >= 60 or event.get("severity") in ("high", "critical"):
            grouped[event.get("source_ip", "unknown")].append(event)

    alerts = []
    for ip, rows in grouped.items():
        rows_sorted = sorted(rows, key=lambda x: x.get("timestamp", ""), reverse=True)
        max_score = max(x.get("risk_score", 0) for x in rows_sorted)
        all_tags = sorted({t for r in rows_sorted for t in r.get("threat_tags", [])})

        if "brute_force" in all_tags:
            title = "Brute-force credential attack"
        elif "data_exfiltration" in all_tags:
            title = "Suspected data exfiltration"
        elif "malware_indicator" in all_tags:
            title = "Malware activity detected"
        elif "unusual_privilege_access" in all_tags:
            title = "Unusual privileged access"
        elif "multiple_failed_logins" in all_tags:
            title = "Multiple failed login attempts"
        elif len(rows_sorted) > 1:
            title = "Repeated suspicious activity"
        else:
            title = "High-risk security anomaly"

        alert_id = f"alert-{ip.replace('.', '-').replace(':', '-')}"
        primary = rows_sorted[0]
        lat, lon = resolve_coordinates(primary.get("location", "Unknown"), primary.get("lat"), primary.get("lon"))

        alerts.append({
            "id": alert_id,
            "source_ip": ip,
            "destination_ip": primary.get("destination_ip", "10.0.0.10"),
            "username": primary.get("username", "unknown"),
            "count": len(rows_sorted),
            "risk_score": max_score,
            "severity": "critical" if max_score >= 85 else "high",
            "latest_timestamp": primary.get("timestamp"),
            "title": title,
            "description": primary.get("detection_reason") or primary.get("description") or "Elevated threat score observed.",
            "threat_tags": all_tags,
            "location": primary.get("location", "Unknown"),
            "lat": lat,
            "lon": lon,
            "is_blocked": ip in blocked_ips,
            "acknowledged": alert_id in acknowledged_ids,
            "data_source": primary.get("data_source", "demo-memory"),
            "evidence": rows_sorted[:15],
        })

    return sorted(alerts, key=lambda x: (x["risk_score"], x["count"]), reverse=True)
