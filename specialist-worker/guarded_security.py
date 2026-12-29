"""Fail-closed policy layer for security-related repository adapters."""
from fastapi import HTTPException

SAFE_CATALOG = {
    "decepticon": {
        "status": "restricted",
        "allowed": ["defensive Active Directory exposure review planning"],
        "denied": ["credential theft", "lateral movement", "persistence", "domain compromise"],
    },
    "pentagi": {
        "status": "standalone_deployment_available",
        "deployment": "deploy/pentagi/install.sh",
        "upstream": "https://github.com/vxcontrol/pentagi",
        "integration": "isolated standalone deployment; no autonomous target execution is exposed through the AI Company API",
        "requirements": ["Docker Engine and Compose", "2+ vCPU", "4+ GB RAM", "20+ GB free disk", "one supported LLM provider key"],
        "authorization": "Use only assets owned by the account owner or explicitly authorized for testing.",
    },
    "ip-changer": {
        "status": "restricted",
        "allowed": ["document current network configuration"],
        "denied": ["IP rotation", "identity evasion", "ban bypass"],
    },
    "blackbird": {
        "status": "consent_required",
        "allowed": ["review identifiers supplied by the account owner"],
        "denied": ["bulk username enumeration", "third-party profiling"],
    },
}

def get_security_catalog(repository: str, owner_authorized: bool = False):
    item = SAFE_CATALOG.get(repository)
    if item is None:
        raise HTTPException(404, "Unknown guarded repository")
    if repository == "blackbird" and not owner_authorized:
        raise HTTPException(403, "Explicit owner authorization is required")
    return {"ok": True, "repository": repository, **item}
