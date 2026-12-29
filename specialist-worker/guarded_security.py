"""Fail-closed policy layer for the remaining security-related repositories.
No offensive command execution, IP rotation, or bulk third-party OSINT is exposed.
"""
from fastapi import HTTPException

SAFE_CATALOG = {
    "decepticon": {"status":"restricted", "allowed":["defensive AD exposure review planning"], "denied":["credential theft","lateral movement","persistence","domain compromise"]},
    "pentagi": {"status":"unavailable", "reason":"Upstream source was not verifiably accessible; no code installed."},
    "ip-changer": {"status":"restricted", "allowed":["document current network configuration"], "denied":["IP rotation","identity evasion","ban bypass"]},
    "blackbird": {"status":"consent_required", "allowed":["review identifiers supplied by the account owner"], "denied":["bulk username enumeration","third-party profiling"]},
}

def get_security_catalog(repository: str, owner_authorized: bool = False):
    item = SAFE_CATALOG.get(repository)
    if item is None:
        raise HTTPException(404, "Unknown guarded repository")
    if repository == "blackbird" and not owner_authorized:
        raise HTTPException(403, "Explicit owner authorization is required")
    return {"ok": True, "repository": repository, **item}
