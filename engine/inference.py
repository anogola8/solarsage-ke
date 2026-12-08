"""Inference engine for SolarSage KE.

Implements:
- Forward chaining (data-driven)
- Backward chaining (goal-driven proof)
- Conflict resolution (specificity, then confidence, then rule ID)
- Transparent certainty factors (documented formula)
- Full reasoning trace
"""
from typing import Dict, List, Set, Tuple


class InferenceEngine:
    def __init__(self, rules: List[dict]):
        self.rules = rules
        self.facts: Dict[str, object] = {}
        self.fired_rules: List[dict] = []
        self.trace: List[str] = []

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

    def _rule_matches(self, rule: dict) -> bool:
        return all(self._eval_cond(k, v) for k, v in rule["conditions"])

    def _priority_key(self, rule: dict):
        return (-len(rule["conditions"]), -rule["confidence_weight"], rule["id"])

    def forward_chain(self) -> List[dict]:
        fired_ids: Set[str] = set()
        while True:
            candidates = [r for r in self.rules
                          if r["id"] not in fired_ids and self._rule_matches(r)]
            if not candidates:
                break
            candidates.sort(key=self._priority_key)
            chosen = candidates[0]
            fired_ids.add(chosen["id"])
            self.fired_rules.append(chosen)
            concl = chosen["conclusion"]
            if concl not in self.facts:
                self.facts[concl] = True
            self.trace.append(
                f"FIRED {chosen['id']} ({chosen['name']}) -> {concl} "
                f"[confidence={chosen['confidence_weight']}, severity={chosen['severity']}]"
            )
        return self.fired_rules

    def backward_chain(self, goal: str, visited: Set[str] = None) -> Tuple[bool, List[str]]:
        if visited is None:
            visited = set()
        if goal in visited:
            return False, [f"CYCLE on {goal}"]
        visited.add(goal)

        if self.facts.get(goal) is True:
            return True, [f"FACT PRESENT: {goal}"]

        for rule in self.rules:
            if rule["conclusion"] != goal:
                continue
            proof: List[str] = []
            ok = True
            for k, v in rule["conditions"]:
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
                proof.append(f"RULE {rule['id']} PROVES {goal}")
                return True, proof
        return False, [f"NO RULE PROVES {goal} with current facts"]

    def compute_confidence(self, conclusion: str) -> float:
        """confidence = best_rule.confidence_weight * completeness_ratio
        completeness_ratio = known_conditions / total_conditions
        Missing evidence is not counted as true."""
        relevant = [r for r in self.fired_rules if r["conclusion"] == conclusion]
        if not relevant:
            return 0.0
        best = max(relevant, key=lambda r: r["confidence_weight"])
        total = len(best["conditions"])
        known = sum(1 for k, _ in best["conditions"] if k in self.facts)
        completeness = known / total if total else 0.0
        return round(best["confidence_weight"] * completeness, 2)

    def diagnoses(self) -> List[dict]:
        seen = set()
        out = []
        for r in self.fired_rules:
            c = r["conclusion"]
            if c in seen:
                continue
            seen.add(c)
            out.append({
                "conclusion": c,
                "rule_id": r["id"],
                "confidence": self.compute_confidence(c),
                "severity": r["severity"],
                "explanation": r["explanation"],
                "action": r["action"],
                "source": r["source"],
            })
        out.sort(key=lambda d: (-d["confidence"], d["rule_id"]))
        return out


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None
