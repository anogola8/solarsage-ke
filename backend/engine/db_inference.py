"""Django-aware inference engine.

Reads Rule rows from the database on every run. The pure-Python engine at
the project root remains for the standalone Flask demo. This version powers
the REST API and React frontend.
"""
from __future__ import annotations
from typing import Dict, List, Optional, Set, Tuple

from knowledge.models import Rule, Fault


class DbInferenceEngine:
    def __init__(self, rules: Optional[List[Rule]] = None):
        if rules is None:
            rules = list(
                Rule.objects.filter(is_active=True).select_related("conclusion_fault")
            )
        self.rules = rules
        self.facts: Dict[str, object] = {}
        self.fired: List[dict] = []
        self.trace: List[str] = []

    # ----- facts -----------------------------------------------------------
    def add_fact(self, key: str, value):
        self.facts[key] = value
        self.trace.append(f"FACT: {key} = {value}")

    def _eval_cond(self, key: str, expected) -> bool:
        if key not in self.facts:
            return False
        actual = self.facts[key]
        if isinstance(expected, str):
            if expected.startswith(">"):
                return _num(actual) is not None and _num(actual) > float(expected[1:])
            if expected.startswith("<="):
                return _num(actual) is not None and _num(actual) <= float(expected[2:])
            if expected.startswith("<"):
                return _num(actual) is not None and _num(actual) < float(expected[1:])
            if expected.startswith(">="):
                return _num(actual) is not None and _num(actual) >= float(expected[2:])
        return actual == expected

    def _rule_matches(self, rule: Rule) -> bool:
        return all(self._eval_cond(k, v) for k, v in rule.conditions)

    def _priority_key(self, rule: Rule):
        # Specificity first, then weight, then rule_id for determinism.
        return (-len(rule.conditions), -rule.confidence_weight, rule.rule_id)

    # ----- forward chaining ------------------------------------------------
    def forward_chain(self) -> List[dict]:
        fired_ids: Set[str] = set()
        while True:
            candidates = [
                r for r in self.rules
                if r.rule_id not in fired_ids and self._rule_matches(r)
            ]
            if not candidates:
                break
            candidates.sort(key=self._priority_key)
            chosen = candidates[0]
            fired_ids.add(chosen.rule_id)
            self.fired.append({
                "rule_id": chosen.rule_id,
                "name": chosen.name,
                "conclusion_fault": chosen.conclusion_fault.key,
                "severity": chosen.conclusion_fault.severity,
                "confidence_weight": chosen.confidence_weight,
                "explanation": chosen.explanation,
                "action": chosen.recommended_action,
                "source": chosen.source,
                "version": chosen.version,
                "expert_reviewed": chosen.expert_reviewed,
            })
            concl = chosen.conclusion_fault.key
            if concl not in self.facts:
                self.facts[concl] = True
            self.trace.append(
                f"FIRED {chosen.rule_id} ({chosen.name}) -> {concl} "
                f"[w={chosen.confidence_weight}, sev={chosen.conclusion_fault.severity}, "
                f"v{chosen.version}]"
            )
        return self.fired

    # ----- backward chaining ----------------------------------------------
    def backward_chain(
        self, goal: str, visited: Optional[Set[str]] = None
    ) -> Tuple[bool, List[str]]:
        if visited is None:
            visited = set()
        if goal in visited:
            return False, [f"CYCLE on {goal}"]
        visited.add(goal)

        if self.facts.get(goal) is True:
            return True, [f"FACT PRESENT: {goal}"]

        for rule in self.rules:
            if rule.conclusion_fault.key != goal:
                continue
            proof: List[str] = []
            ok = True
            for k, v in rule.conditions:
                if k not in self.facts:
                    ok = False
                    proof.append(f"MISSING EVIDENCE: {k}")
                    continue
                if self._eval_cond(k, v):
                    proof.append(f"CONDITION SATISFIED: {k} = {self.facts[k]}")
                else:
                    sub_ok, sub_proof = self.backward_chain(k, visited.copy())
                    if sub_ok:
                        proof.extend(sub_proof)
                    else:
                        ok = False
                        proof.append(
                            f"CONDITION FALSE: {k}={self.facts[k]} (needed {v})"
                        )
            if ok:
                proof.append(f"RULE {rule.rule_id} PROVES {goal}")
                return True, proof
        return False, [f"NO RULE PROVES {goal} with current facts"]

    # ----- certainty ------------------------------------------------------
    def compute_confidence(self, conclusion: str) -> float:
        """confidence = best_weight * (known_conditions / total_conditions).

        Missing evidence is not treated as true; it lowers the ratio.
        """
        relevant = [
            r for r in self.fired if r["conclusion_fault"] == conclusion
        ]
        if not relevant:
            return 0.0
        best = max(relevant, key=lambda r: r["confidence_weight"])
        rule_obj = next(r for r in self.rules if r.rule_id == best["rule_id"])
        total = len(rule_obj.conditions)
        known = sum(1 for k, _ in rule_obj.conditions if k in self.facts)
        completeness = known / total if total else 0.0
        return round(best["confidence_weight"] * completeness, 2)

    # ----- summary --------------------------------------------------------
    def diagnoses(self) -> List[dict]:
        seen: Set[str] = set()
        out: List[dict] = []
        for r in self.fired:
            c = r["conclusion_fault"]
            if c in seen:
                continue
            seen.add(c)
            out.append({
                "conclusion": c,
                "rule_id": r["rule_id"],
                "confidence": self.compute_confidence(c),
                "severity": r["severity"],
                "explanation": r["explanation"],
                "action": r["action"],
                "source": r["source"],
                "version": r["version"],
                "expert_reviewed": r["expert_reviewed"],
            })
        out.sort(key=lambda d: (-d["confidence"], d["rule_id"]))
        return out


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None
