from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class EventIn(BaseModel):
    timestamp: Optional[datetime] = None
    source_ip: str = "0.0.0.0"
    destination_ip: str = "10.0.0.10"
    event_type: str = "unknown"
    severity: Optional[str] = None
    username: str = "unknown"
    action: str = "unknown"
    status: str = "unknown"
    resource: str = "/"
    location: str = "Unknown"
    lat: Optional[float] = None
    lon: Optional[float] = None
    description: str = ""
    user_agent: str = "ThreatLens-Agent/1.0"


class RuleContribution(BaseModel):
    rule: str
    points: int
    detail: str


class EventRecord(EventIn):
    id: str
    timestamp: str
    severity: str = "low"
    risk_score: int = 0
    detection_reason: str = ""
    threat_tags: list[str] = Field(default_factory=list)
    rule_breakdown: list[RuleContribution] = Field(default_factory=list)
    blocked: bool = False
    data_source: str = "demo-memory"


class BatchIngestRequest(BaseModel):
    events: list[EventIn] = Field(..., min_length=1, max_length=500)


class DemoGenerateRequest(BaseModel):
    count: int = Field(default=35, ge=1, le=250)
    scenario: str = Field(default="mixed")


class BlockIpRequest(BaseModel):
    ip: str = Field(..., min_length=3, max_length=64)
    reason: str = Field(default="Blocked by ThreatLens AI SOC analyst")


class UnblockIpRequest(BaseModel):
    ip: str = Field(..., min_length=3, max_length=64)
