# SolarSage KE - Architecture & Knowledge Representation Guide

This document maps the CCS 3400 (Knowledge-Based Systems) theoretical concepts to the actual implementation in the SolarSage KE codebase.

## 1. Knowledge Representation (KR)

### A. Production Rules
- **Concept:** IF-THEN rules used to represent heuristic knowledge.
- **Implementation:** The `Rule` model in `backend/knowledge/models.py` stores rules in the database. The `conditions` field uses a JSON array (e.g., `[["battery_age_years", ">3"], ["battery_rapid_discharge", true]]`) to represent antecedents.
- **Location:** `backend/knowledge/management/commands/seed_knowledge.py` (Data), `backend/engine/db_inference.py` (Execution).

### B. Frame Representation
- **Concept:** Object-oriented representation of components with slots and inheritance.
- **Implementation:** The `ComponentFrame` model represents components (e.g., Battery, SolarPanel) with an `attributes` JSON field. Inheritance is supported via the `parent` foreign key (e.g., a "LithiumBattery" frame could inherit from "Battery").
- **Location:** `backend/knowledge/models.py` (Model), `frontend/src/pages/Graph.tsx` (Visualization).

### C. Semantic Networks
- **Concept:** Graph-based representation showing relationships between concepts.
- **Implementation:** The `Relationship` model creates edges between `ComponentFrame` nodes and `Fault` nodes. Relations include `may_cause`, `regulates`, and `is_a`. 
- **Location:** `backend/knowledge/models.py` (Model), `frontend/src/pages/Graph.tsx` (React Flow visualization).

### D. Logical Representation
- **Concept:** Formal logic (predicates) to deduce truths.
- **Implementation:** The backward chaining algorithm in `backend/engine/db_inference.py` (`backward_chain` method) recursively proves a goal by treating rules as logical implications (e.g., if A and B then C).

## 2. Inference Engine

### Forward Chaining
- **Implementation:** The `forward_chain()` method in `backend/engine/db_inference.py`. It uses a data-driven approach: it loops through all active rules, checks if the facts dictionary satisfies all conditions, fires the rule (adds the conclusion to facts), and repeats until no new rules can fire.

### Backward Chaining
- **Implementation:** The `backward_chain(goal)` method. It uses a goal-driven approach: it starts with a suspected fault and searches for rules that conclude that fault. It then recursively verifies the conditions of those rules.

### Conflict Resolution
- **Implementation:** The `_priority_key()` method. When multiple rules match simultaneously, the engine sorts them using a 3-tier hierarchy:
  1. **Specificity:** Rules with more conditions win.
  2. **Confidence Weight:** Rules with a higher domain-expert weight win.
  3. **Rule ID:** Alphabetical tie-breaker for determinism.

### Uncertainty Management (Certainty Factors)
- **Implementation:** The `compute_confidence()` method.
- **Formula:** `Confidence = Rule_Weight * (Known_Conditions / Total_Conditions)`.
- **Rationale:** A rule is only as confident as the evidence provided. If a user leaves a symptom unknown, the engine penalizes the confidence score proportionally, rather than assuming the missing evidence is true.

## 3. Explainability
- **Implementation:** Every session stores a `trace` array in the database. The `Result.tsx` frontend page renders this trace in the "Engine Reasoning Trace" panel, showing exactly which facts were added and which rules fired.
