from engine.inference import InferenceEngine
from knowledge.rules import RULES

e = InferenceEngine(RULES)
e.add_fact("system_not_charging", True)
e.add_fact("battery_age_years", 5.0)
e.add_fact("battery_rapid_discharge", True)
e.add_fact("system_not_charging", False)
e.forward_chain()

print("--- FIRED RULES ---")
for r in e.fired_rules:
    print(r["id"], r["conclusion"], r["severity"])

print()
print("--- RANKED DIAGNOSES ---")
for d in e.diagnoses():
    print(f'{d["rule_id"]}  conf={d["confidence"]}  sev={d["severity"]}  {d["conclusion"]}')

print()
print("--- BACKWARD PROOF for possible_battery_deterioration ---")
ok, proof = e.backward_chain("possible_battery_deterioration")
print("proven:", ok)
for line in proof:
    print(" ", line)
