from django.test import TestCase
from django.core.management import call_command
from engine.db_inference import DbInferenceEngine
from diagnostics.services.diagnosis import run_diagnostic

class EnterpriseEngineTests(TestCase):
    def setUp(self):
        # Seed the empty test database with our comprehensive KB
        call_command("seed_knowledge", verbosity=0)

    def test_forward_chaining_panel_shading(self):
        e = DbInferenceEngine()
        e.add_fact("system_not_charging", True)
        e.add_fact("panel_visible_obstruction", True)
        e.add_fact("sunlight_adequate", True)
        fired = e.forward_chain()
        self.assertTrue(any(r["rule_id"] == "SOL-001" for r in fired))
        self.assertEqual(e.diagnoses()[0]["conclusion"], "possible_panel_shading")

    def test_hazardous_critical_rule(self):
        e = DbInferenceEngine()
        e.add_fact("burning_smell", True)
        e.add_fact("battery_swollen_case", True)
        fired = e.forward_chain()
        # SOL-014 (Burning smell) and SOL-011 (Swollen battery) should fire.
        fired_ids = [r["rule_id"] for r in e.fired]
        self.assertIn("SOL-014", fired_ids)
        self.assertIn("SOL-011", fired_ids)
        # Critical severity must be top
        top_diag = e.diagnoses()[0]
        self.assertEqual(top_diag["severity"], "critical")

    def test_missing_evidence_blocks_rule(self):
        e = DbInferenceEngine()
        e.add_fact("system_not_charging", True)
        e.add_fact("panel_visible_obstruction", True)
        # sunlight_adequate is missing
        fired = e.forward_chain()
        self.assertFalse(any(r["rule_id"] == "SOL-001" for r in fired))

    def test_backward_chaining_finds_goal(self):
        e = DbInferenceEngine()
        e.add_fact("battery_age_years", 5.0)
        e.add_fact("battery_rapid_discharge", True)
        e.add_fact("system_not_charging", False)
        ok, _ = e.backward_chain("possible_battery_deterioration")
        self.assertTrue(ok)

    def test_conflict_resolution_prefers_specificity(self):
        e = DbInferenceEngine()
        # Feed facts that satisfy SOL-002 (3 conditions) and SOL-012 (2 conditions)
        e.add_fact("battery_age_years", 5.0)
        e.add_fact("battery_rapid_discharge", True)
        e.add_fact("system_not_charging", False)
        e.add_fact("battery_swollen_case", True)
        
        e.forward_chain()
        fired_ids = [r["rule_id"] for r in e.fired]
        
        # SOL-002 is more specific, so it must fire before SOL-012
        self.assertIn("SOL-002", fired_ids)
        self.assertIn("SOL-012", fired_ids)
        self.assertLess(fired_ids.index("SOL-002"), fired_ids.index("SOL-012"))

    def test_certainty_factors_calculation(self):
        e = DbInferenceEngine()
        e.add_fact("battery_swollen_case", True)
        e.forward_chain()
        # SOL-011 has weight 0.95, completeness 1.0 -> 0.95
        conf = e.compute_confidence("possible_hazardous_battery")
        self.assertEqual(conf, 0.95)

    def test_advisory_system_design_rules(self):
        e = DbInferenceEngine()
        e.add_fact("ac_load_too_high", True)
        e.add_fact("load_increased_recently", True)
        e.forward_chain()
        # SOL-028 should fire
        self.assertTrue(any(r["rule_id"] == "SOL-028" for r in e.fired))
