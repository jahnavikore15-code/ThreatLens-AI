from openai import OpenAI
from .config import OPENAI_API_KEY, OPENAI_MODEL


def _build_rule_based_recommendations(tags: list[str], source_ip: str, username: str) -> list[str]:
    recs: list[str] = []
    if "brute_force" in tags or "multiple_failed_logins" in tags:
        recs.append(f"Temporarily block or rate-limit source IP {source_ip} at the perimeter firewall/WAF.")
        recs.append(f"Enforce MFA and verify recent credential resets for targeted account '{username}'.")
    if "unusual_privilege_access" in tags or "sensitive_resource" in tags:
        recs.append(f"Audit IAM permissions and revoke active sessions for '{username}' until verified.")
    if "data_exfiltration" in tags:
        recs.append("Inspect outbound firewall egress logs and isolate affected host to halt potential data transfer.")
    if "malware_indicator" in tags:
        recs.append("Quarantine the destination endpoint and run an immediate EDR/antivirus memory & disk scan.")
    if "anomalous_location" in tags or "suspicious_ip" in tags:
        recs.append(f"Cross-check {source_ip} against threat intelligence feeds and confirm travel/VPN status with '{username}'.")
    if len(recs) < 3:
        recs.extend([
            "Correlate surrounding authentication, DNS, and API gateway logs within a ±30 minute window.",
            "Document incident timeline and escalate to Tier-2 SOC if unauthorized lateral movement is observed.",
        ])
    return recs[:4]


def _rule_based_incident_explanation(alert: dict, provider_label: str = "rules-based-fallback") -> dict:
    evidence = alert.get("evidence", [])
    tags = alert.get("threat_tags", [])
    source_ip = alert.get("source_ip", "unknown")
    username = alert.get("username", "unknown")
    score = alert.get("risk_score", 0)
    location = alert.get("location", "Unknown")

    reasons = sorted({e.get("detection_reason", "") for e in evidence if e.get("detection_reason")})
    resources = sorted({e.get("resource", "") for e in evidence if e.get("resource")})

    tag_summary = ", ".join(t.replace("_", " ") for t in tags) if tags else "anomalous behavioral indicators"
    explanation = (
        f"ThreatLens correlated {alert.get('count', len(evidence))} high-risk security event(s) originating from "
        f"{source_ip} ({location}), reaching a peak risk score of {score}/100 ({alert.get('severity', 'high').upper()}). "
        f"Primary threat signals include {tag_summary} targeting user '{username}'"
        + (f" across resource(s) {', '.join(resources[:3])}." if resources else ".")
        + (f" Rule engine findings: {reasons[0]}" if reasons else "")
    )

    return {
        "provider": provider_label,
        "summary": alert.get("title", "Suspicious Security Incident"),
        "risk_assessment": f"Risk Score {score}/100 — {'Immediate containment recommended' if score >= 85 else 'Elevated monitoring & triage required'}.",
        "explanation": explanation,
        "indicators": tags,
        "recommendations": _build_rule_based_recommendations(tags, source_ip, username),
    }


def _rule_based_event_explanation(event: dict, provider_label: str = "rules-based-fallback") -> dict:
    tags = event.get("threat_tags", [])
    source_ip = event.get("source_ip", "unknown")
    username = event.get("username", "unknown")
    score = event.get("risk_score", 0)
    event_type = event.get("event_type", "unknown")
    resource = event.get("resource", "/")

    explanation = (
        f"Security event '{event_type}' (status: {event.get('status', 'unknown')}) from {source_ip} "
        f"({event.get('location', 'Unknown')}) targeting '{resource}' for user '{username}' received a risk score of "
        f"{score}/100 ({event.get('severity', 'low').upper()}). "
        f"Reasoning: {event.get('detection_reason', 'Baseline telemetry')}."
    )

    return {
        "provider": provider_label,
        "summary": f"{event_type.replace('_', ' ').title()} Analysis",
        "risk_assessment": f"Risk Score {score}/100 ({event.get('severity', 'low').upper()})",
        "explanation": explanation,
        "indicators": tags,
        "recommendations": _build_rule_based_recommendations(tags, source_ip, username),
    }


def _call_openai(prompt: str) -> str | None:
    if not OPENAI_API_KEY:
        return None
    client = OpenAI(api_key=OPENAI_API_KEY)
    response = client.chat.completions.create(
        model=OPENAI_MODEL,
        temperature=0.2,
        max_tokens=450,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a senior defensive SOC analyst for ThreatLens AI. "
                    "Analyze only the supplied telemetry evidence without inventing unverified facts. "
                    "Provide a clear, concise threat explanation and 3-4 actionable remediation steps."
                ),
            },
            {"role": "user", "content": prompt},
        ],
    )
    return response.choices[0].message.content


def explain_incident(alert: dict) -> dict:
    fallback = _rule_based_incident_explanation(alert)
    if not OPENAI_API_KEY:
        return fallback

    compact = [
        {
            k: e.get(k)
            for k in (
                "timestamp",
                "username",
                "source_ip",
                "destination_ip",
                "event_type",
                "action",
                "status",
                "resource",
                "location",
                "risk_score",
                "detection_reason",
            )
        }
        for e in alert.get("evidence", [])[:10]
    ]
    prompt = (
        f"Incident: {alert.get('title')} | Severity: {alert.get('severity')} | "
        f"Risk Score: {alert.get('risk_score')}/100 | Source IP: {alert.get('source_ip')} | "
        f"Tags: {alert.get('threat_tags')}\nEvidence: {compact}"
    )
    try:
        content = _call_openai(prompt)
        if content:
            return {
                **fallback,
                "provider": f"openai ({OPENAI_MODEL})",
                "explanation": content.strip(),
            }
    except Exception as exc:
        fallback["provider"] = "rules-based-fallback (openai-unavailable)"
        fallback["explanation"] += f" [OpenAI fallback triggered: {str(exc)[:100]}]"
    return fallback


def explain_event(event: dict) -> dict:
    fallback = _rule_based_event_explanation(event)
    if not OPENAI_API_KEY:
        return fallback

    prompt = (
        f"Event ID: {event.get('id')} | Type: {event.get('event_type')} | "
        f"Severity: {event.get('severity')} | Risk Score: {event.get('risk_score')}/100 | "
        f"Source IP: {event.get('source_ip')} -> Dest IP: {event.get('destination_ip')} | "
        f"User: {event.get('username')} | Resource: {event.get('resource')} | "
        f"Status: {event.get('status')} | Location: {event.get('location')} | "
        f"Detection Reason: {event.get('detection_reason')} | Description: {event.get('description')}"
    )
    try:
        content = _call_openai(prompt)
        if content:
            return {
                **fallback,
                "provider": f"openai ({OPENAI_MODEL})",
                "explanation": content.strip(),
            }
    except Exception as exc:
        fallback["provider"] = "rules-based-fallback (openai-unavailable)"
        fallback["explanation"] += f" [OpenAI fallback triggered: {str(exc)[:100]}]"
    return fallback
