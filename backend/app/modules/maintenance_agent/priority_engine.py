"""Deterministic priority assignment engine (independent of any LLM SDK)."""

from app.modules.maintenance_agent.schemas import ComplaintPriority

HIGH_PRIORITY_KEYWORDS = (
    "smoke",
    "spark",
    "sparking",
    "fire",
    "burning",
    "shock",
    "short circuit",
    "electrocute",
    "overheat",
    "overheating",
    "suddenly stopped",
    "stopped working",
    "shutdown",
    "shut down",
    "emergency stop",
    "e-stop",
    "production halt",
    "unusual noise",
    "grinding",
    "loud noise",
    "seized",
    "leak",
    "safety",
    "hazard",
    "failed completely",
)

MEDIUM_PRIORITY_KEYWORDS = (
    "intermittent",
    "flicker",
    "flickering",
    "vibrat",
    "drift",
    "drifting",
    "inconsistent",
    "warning",
    "alarm",
    "slow",
    "sluggish",
    "degraded",
    "recurring",
    "fluctuat",
    "erratic",
    "noise",
    "loose",
)


def assign_priority(complaint: str) -> ComplaintPriority:
    """Deterministically assign High, Medium, or Low priority from complaint text."""
    text = complaint.lower()

    if any(keyword in text for keyword in HIGH_PRIORITY_KEYWORDS):
        return ComplaintPriority.HIGH

    if any(keyword in text for keyword in MEDIUM_PRIORITY_KEYWORDS):
        return ComplaintPriority.MEDIUM

    return ComplaintPriority.LOW
