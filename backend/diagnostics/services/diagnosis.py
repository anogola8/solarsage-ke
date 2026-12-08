"""Service layer for running a diagnostic session and persisting the result."""
from __future__ import annotations
import time
from typing import Dict, Optional

from django.db import transaction
from django.utils import timezone

from engine.db_inference import DbInferenceEngine
from knowledge.models import Fault, Rule
from ..models import (
    DiagnosticSession, DiagnosticFinding, Installation,
)


@transaction.atomic
def run_diagnostic(
    *,
    symptoms: Dict[str, object],
    installation: Optional[Installation] = None,
    user=None,
) -> DiagnosticSession:
    """Run the engine, persist the session and its findings, return the session."""
    start = time.perf_counter()

    engine = DbInferenceEngine()
    for k, v in (symptoms or {}).items():
        if v is None or v == "":
            continue
        engine.add_fact(k, v)

    engine.forward_chain()
    diagnoses = engine.diagnoses()
    duration_ms = int((time.perf_counter() - start) * 1000)

    session = DiagnosticSession.objects.create(
        installation=installation,
        user=user if getattr(user, "is_authenticated", False) else None,
        symptoms=symptoms,
        trace=engine.trace,
        fired_rule_ids=[r["rule_id"] for r in engine.fired],
        ranked_diagnoses=diagnoses,
        duration_ms=duration_ms,
    )

    for rank, d in enumerate(diagnoses, start=1):
        fault = Fault.objects.get(key=d["conclusion"])
        rule = Rule.objects.filter(rule_id=d["rule_id"]).first()
        DiagnosticFinding.objects.create(
            session=session,
            fault=fault,
            rule=rule,
            rule_version=d.get("version", 1),
            confidence=d["confidence"],
            severity=d["severity"],
            rank=rank,
        )

    return session

