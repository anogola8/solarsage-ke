from django.core.management.base import BaseCommand
from django.db import transaction
from knowledge.models import ComponentFrame, Symptom, Fault, Rule, Relationship

FRAMES = [
    {"name": "Battery", "component_type": "energy_storage", "attributes": {}, "maintenance": ["Check terminal tightness", "Measure voltage", "Clean terminals"]},
    {"name": "SolarPanel", "component_type": "generation", "attributes": {}, "maintenance": ["Clean surface", "Check orientation", "Inspect wiring"]},
    {"name": "ChargeController", "component_type": "regulation", "attributes": {}, "maintenance": ["Check error LEDs", "Ensure ventilation"]},
    {"name": "Inverter", "component_type": "conversion", "attributes": {}, "maintenance": ["Check AC output", "Inspect cooling fans"]},
    {"name": "Wiring", "component_type": "distribution", "attributes": {}, "maintenance": ["Inspect for corrosion", "Check breaker sizes"]},
]

SYMPTOMS = [
    # Original 16
    ("system_not_charging", "System not charging", "bool", "Is the system currently failing to charge?", True, "Battery"),
    ("sunlight_adequate", "Sunlight adequate", "bool", "Is it daytime with reasonable sunlight right now?", True, "SolarPanel"),
    ("panel_visible_obstruction", "Panel has visible obstruction", "bool", "Is there shade, dirt, or debris visibly on the panel?", True, "SolarPanel"),
    ("panel_visible_dirt", "Panel visibly dirty", "bool", "Does the panel surface look dirty or dusty?", True, "SolarPanel"),
    ("panel_orientation", "Panel orientation", "text", "Which direction does the panel face? (north/south/east/west/unknown)", True, "SolarPanel"),
    ("charging_intermittent", "Charging intermittent", "bool", "Does charging come and go (intermittent)?", True, "ChargeController"),
    ("visible_corrosion_at_terminals", "Corrosion at terminals", "bool", "Any visible corrosion or loose wiring at terminals?", True, "Battery"),
    ("controller_charging_indicator", "Controller charging indicator", "text", "Controller charging indicator? (on/off/unknown)", True, "ChargeController"),
    ("controller_error_code_present", "Controller error code present", "bool", "Does the controller display an error code?", True, "ChargeController"),
    ("battery_rapid_discharge", "Battery discharges rapidly", "bool", "Does the battery discharge very quickly after charging?", True, "Battery"),
    ("battery_swollen_case", "Battery case swollen", "bool", "Does the battery case look swollen or distorted?", True, "Battery"),
    ("battery_age_years", "Battery age in years", "number", "How old is the battery in years?", True, "Battery"),
    ("load_increased_recently", "Load increased recently", "bool", "Have you recently added new appliances/loads?", True, "Inverter"),
    ("inverter_alarm", "Inverter alarm active", "bool", "Is the inverter showing an alarm?", True, "Inverter"),
    ("no_ac_output", "No AC output", "bool", "Is there no AC output from the inverter?", True, "Inverter"),
    ("low_generation", "Low generation", "bool", "Do you feel the panels are producing less than usual?", True, "SolarPanel"),
    
    # New 10 Symptoms
    ("inverter_overheating", "Inverter overheating", "bool", "Is the inverter hot to the touch or showing a temperature warning?", True, "Inverter"),
    ("inverter_fan_noisy", "Inverter fan noisy", "bool", "Is the inverter fan making loud or grinding noises?", True, "Inverter"),
    ("breaker_tripping", "Breaker tripping", "bool", "Does the DC breaker or AC breaker trip frequently?", True, "Wiring"),
    ("burning_smell", "Burning smell", "bool", "Do you smell burning plastic or ozone near the equipment?", True, "Wiring"),
    ("battery_fluid_low", "Battery fluid low", "bool", "For lead-acid batteries: is the fluid level below the plates?", True, "Battery"),
    ("battery_hot_to_touch", "Battery hot", "bool", "Is the battery unusually hot to the touch during charging?", True, "Battery"),
    ("bms_shutdown", "BMS shutdown", "bool", "For lithium batteries: has the internal BMS shut the battery down?", True, "Battery"),
    ("mppt_mismatch", "MPPT mismatch", "bool", "Are panel voltages mismatched for your MPPT controller?", True, "ChargeController"),
    ("ac_load_too_high", "AC load too high", "bool", "Are you running high-power appliances (kettle, iron, AC) simultaneously?", True, "Inverter"),
    ("nighttime_drain", "Nighttime drain", "bool", "Does the battery drain completely overnight with no loads?", True, "Battery"),
]

FAULTS = [
    ("possible_panel_shading", "Possible panel shading", "moderate"),
    ("possible_battery_deterioration", "Possible battery deterioration", "high"),
    ("possible_controller_failure", "Possible charge controller failure", "high"),
    ("possible_loose_connection", "Possible loose or corroded connection", "high"),
    ("possible_inverter_fault", "Possible inverter fault", "high"),
    ("possible_capacity_overload", "Possible capacity overload", "moderate"),
    ("possible_panel_soiling", "Possible panel soiling", "low"),
    ("possible_panel_orientation", "Possible panel orientation mismatch", "low"),
    ("possible_insufficient_solar_input", "Possible insufficient solar input", "moderate"),
    ("possible_controller_error_state", "Possible controller error state", "high"),
    ("possible_hazardous_battery", "Possible hazardous battery condition", "critical"),
    ("battery_deterioration_confirmed_by_secondary_evidence", "Battery deterioration confirmed", "high"),
    
    # New Faults
    ("possible_inverter_overheating", "Inverter overheating", "high"),
    ("possible_dc_short", "Possible DC short circuit", "critical"),
    ("possible_breaker_undersized", "Breaker undersized for load", "high"),
    ("possible_lead_acid_sulfation", "Lead-acid sulfation", "high"),
    ("possible_bms_protection", "BMS protection shutdown", "high"),
    ("possible_mppt_inefficiency", "MPPT voltage mismatch", "moderate"),
    ("possible_nighttime_parasitic_load", "Parasitic nighttime load", "moderate"),
    ("possible_ground_fault", "Possible ground fault", "critical"),
]

RULES = [
    # Original 12 Rules
    {"rule_id": "SOL-001", "name": "Panel shading reducing charging", "conditions": [["system_not_charging", True], ["panel_visible_obstruction", True], ["sunlight_adequate", True]], "conclusion": "possible_panel_shading", "explanation": "Panel obstruction with adequate sunlight and no charging indicates shading is a likely contributor.", "action": "Visually inspect panel for shade, dirt, or debris.", "source": "PV fault literature", "weight": 0.75},
    {"rule_id": "SOL-002", "name": "Battery deterioration (aged)", "conditions": [["battery_age_years", ">3"], ["battery_rapid_discharge", True], ["system_not_charging", False]], "conclusion": "possible_battery_deterioration", "explanation": "Old battery discharging fast despite charging.", "action": "Have a technician measure battery capacity.", "source": "Battery lifecycle", "weight": 0.80},
    {"rule_id": "SOL-003", "name": "Charge controller not delivering current", "conditions": [["controller_charging_indicator", "off"], ["system_not_charging", True]], "conclusion": "possible_controller_failure", "explanation": "Controller shows no charging activity.", "action": "Contact technician to test controller output.", "source": "Controller manual", "weight": 0.70},
    {"rule_id": "SOL-004", "name": "Loose or corroded connection", "conditions": [["charging_intermittent", True], ["visible_corrosion_at_terminals", True], ["system_not_charging", True]], "conclusion": "possible_loose_connection", "explanation": "Intermittent charging with visible corrosion.", "action": "Technician should inspect and tighten with tools.", "source": "PV safety", "weight": 0.85},
    {"rule_id": "SOL-005", "name": "Inverter alarm with no AC output", "conditions": [["inverter_alarm", True], ["no_ac_output", True]], "conclusion": "possible_inverter_fault", "explanation": "Alarm and no AC output indicates inverter fault.", "action": "Isolate AC loads. Contact technician.", "source": "Inverter manual", "weight": 0.75},
    {"rule_id": "SOL-006", "name": "Load exceeding generation capacity", "conditions": [["system_not_charging", True], ["battery_rapid_discharge", True], ["load_increased_recently", True]], "conclusion": "possible_capacity_overload", "explanation": "Rapid discharge after load increase.", "action": "Reduce non-essential loads.", "source": "Sizing guide", "weight": 0.65},
    {"rule_id": "SOL-007", "name": "Soiled panel", "conditions": [["panel_visible_dirt", True], ["low_generation", True], ["sunlight_adequate", True]], "conclusion": "possible_panel_soiling", "explanation": "Visible dirt with low generation.", "action": "Clean panel surface safely.", "source": "O&M guidance", "weight": 0.70},
    {"rule_id": "SOL-008", "name": "Panel orientation mismatch", "conditions": [["panel_orientation", "north"], ["low_generation", True], ["sunlight_adequate", True]], "conclusion": "possible_panel_orientation", "explanation": "North-facing panels lose yield in Kenya.", "action": "Technician should verify orientation.", "source": "Siting guide", "weight": 0.60},
    {"rule_id": "SOL-009", "name": "Battery undercharging from insufficient sun", "conditions": [["system_not_charging", True], ["sunlight_adequate", False], ["battery_age_years", "<=3"]], "conclusion": "possible_insufficient_solar_input", "explanation": "Cloudy weather with new battery.", "action": "Consult technician about array sizing.", "source": "Sizing lit", "weight": 0.65},
    {"rule_id": "SOL-010", "name": "Controller error code", "conditions": [["controller_error_code_present", True], ["system_not_charging", True]], "conclusion": "possible_controller_error_state", "explanation": "Error code indicates controller fault.", "action": "Record code. Contact technician.", "source": "Controller manual", "weight": 0.80},
    {"rule_id": "SOL-011", "name": "Swollen battery case - hazardous", "conditions": [["battery_swollen_case", True]], "conclusion": "possible_hazardous_battery", "explanation": "Swollen battery is a hazard.", "action": "Do not touch. Contact technician immediately.", "source": "Battery safety", "weight": 0.95},
    {"rule_id": "SOL-012", "name": "Multiple evidence for battery deterioration", "conditions": [["possible_battery_deterioration", True], ["battery_swollen_case", True]], "conclusion": "battery_deterioration_confirmed_by_secondary_evidence", "explanation": "Multiple symptoms support diagnosis.", "action": "Treat as urgent.", "source": "Meta-rule", "weight": 0.90},
    
    # New 15 Enterprise Rules
    {"rule_id": "SOL-013", "name": "Inverter overheating", "conditions": [["inverter_overheating", True], ["inverter_alarm", True]], "conclusion": "possible_inverter_overheating", "explanation": "Inverter is overheating and alarming, likely due to poor ventilation or overloading.", "action": "Ensure ventilation is clear. Do not block fans. Reduce load.", "source": "Inverter manual", "weight": 0.85},
    {"rule_id": "SOL-014", "name": "Burning smell / possible short", "conditions": [["burning_smell", True]], "conclusion": "possible_dc_short", "explanation": "Burning smell indicates a severe electrical fault or short circuit.", "action": "EVACUATE. Turn off main breaker if safe. Contact emergency technician.", "source": "Electrical safety", "weight": 0.99},
    {"rule_id": "SOL-015", "name": "Breaker tripping under load", "conditions": [["breaker_tripping", True], ["ac_load_too_high", True]], "conclusion": "possible_breaker_undersized", "explanation": "Breaker trips when high loads are applied, suggesting undersizing.", "action": "Do not bypass breaker. Technician must upgrade wiring/breaker.", "source": "Electrical code", "weight": 0.90},
    {"rule_id": "SOL-016", "name": "Lead-acid sulfation", "conditions": [["battery_fluid_low", True], ["battery_rapid_discharge", True]], "conclusion": "possible_lead_acid_sulfation", "explanation": "Low fluid and rapid discharge indicate sulfation in lead-acid batteries.", "action": "Battery likely needs replacement. Do not add acid without technician.", "source": "Battery chemistry", "weight": 0.85},
    {"rule_id": "SOL-017", "name": "BMS shutdown", "conditions": [["bms_shutdown", True], ["no_ac_output", True]], "conclusion": "possible_bms_protection", "explanation": "Lithium BMS has shut down the system to protect the cells.", "action": "Disconnect loads. Technician must wake BMS and check cell balance.", "source": "Lithium manual", "weight": 0.90},
    {"rule_id": "SOL-018", "name": "MPPT voltage mismatch", "conditions": [["mppt_mismatch", True], ["low_generation", True]], "conclusion": "possible_mppt_inefficiency", "explanation": "Panel voltage string is incompatible with MPPT window.", "action": "Technician must re-configure string wiring.", "source": "MPPT guide", "weight": 0.80},
    {"rule_id": "SOL-019", "name": "Parasitic nighttime drain", "conditions": [["nighttime_drain", True], ["battery_rapid_discharge", True]], "conclusion": "possible_nighttime_parasitic_load", "explanation": "Battery drains overnight with no obvious loads.", "action": "Check for hidden inverters or standby loads.", "source": "System audit", "weight": 0.75},
    {"rule_id": "SOL-020", "name": "Ground fault indicator", "conditions": [["breaker_tripping", True], ["visible_corrosion_at_terminals", True], ["burning_smell", False]], "conclusion": "possible_ground_fault", "explanation": "Tripping with corrosion may indicate a ground fault.", "action": "Isolate system. Technician must megger test wiring.", "source": "Electrical safety", "weight": 0.85},
    {"rule_id": "SOL-021", "name": "High load without load increase", "conditions": [["system_not_charging", True], ["ac_load_too_high", True], ["load_increased_recently", False]], "conclusion": "possible_capacity_overload", "explanation": "System is overloaded without new appliances, indicating aging components or undersizing.", "action": "Audit all loads and compare to inverter rating.", "source": "Sizing guide", "weight": 0.75},
    {"rule_id": "SOL-022", "name": "Battery hot during charging", "conditions": [["battery_hot_to_touch", True], ["system_not_charging", False]], "conclusion": "possible_battery_deterioration", "explanation": "Battery gets hot during charging, likely due to internal resistance from aging.", "action": "Stop charging. Technician must check internal resistance.", "source": "Battery safety", "weight": 0.85},
    {"rule_id": "SOL-023", "name": "Inverter fan failure", "conditions": [["inverter_fan_noisy", True], ["inverter_overheating", True]], "conclusion": "possible_inverter_overheating", "explanation": "Noisy fan and overheating suggest fan bearing failure.", "action": "Technician should replace fan before inverter fails.", "source": "Maintenance guide", "weight": 0.88},
    {"rule_id": "SOL-024", "name": "Intermittent charging from loose MC4", "conditions": [["charging_intermittent", True], ["panel_visible_obstruction", False], ["sunlight_adequate", True]], "conclusion": "possible_loose_connection", "explanation": "Intermittent charging with clear panels suggests loose MC4 connectors.", "action": "Technician should check DC side connections.", "source": "PV diagnostics", "weight": 0.78},
    {"rule_id": "SOL-025", "name": "Controller error with high temp", "conditions": [["controller_error_code_present", True], ["inverter_overheating", True]], "conclusion": "possible_controller_error_state", "explanation": "Controller is reporting error while overheating, likely thermal shutdown.", "action": "Improve ventilation around controller.", "source": "Controller manual", "weight": 0.82},
    {"rule_id": "SOL-026", "name": "Swollen battery hazard", "conditions": [["battery_swollen_case", True], ["battery_hot_to_touch", True]], "conclusion": "possible_hazardous_battery", "explanation": "Swollen and hot battery is an immediate fire hazard.", "action": "Evacuate area. Contact emergency services.", "source": "Battery safety", "weight": 0.99},
    {"rule_id": "SOL-027", "name": "Under-voltage from corrosion", "conditions": [["visible_corrosion_at_terminals", True], ["low_generation", True], ["battery_age_years", "<=3"]], "conclusion": "possible_loose_connection", "explanation": "Corrosion is causing voltage drop despite newer battery.", "action": "Technician should clean and re-terminate wires.", "source": "PV maintenance", "weight": 0.80},
    {"rule_id": "SOL-028", "name": "High Load Advisory", "conditions": [["ac_load_too_high", True], ["load_increased_recently", True]], "conclusion": "possible_capacity_overload", "explanation": "You recently increased your load and are now running high-power appliances simultaneously.", "action": "Review your appliance usage. Consider staggering heavy loads or upgrading the inverter/battery bank.", "source": "System Design Guide", "weight": 0.85},
    {"rule_id": "SOL-029", "name": "Inverter Under-Sized", "conditions": [["ac_load_too_high", True], ["inverter_overheating", True]], "conclusion": "possible_inverter_overheating", "explanation": "The inverter is overheating while running high loads, indicating it is undersized for your current demand.", "action": "Reduce load immediately. Consult a technician for a larger inverter.", "source": "Sizing Guide", "weight": 0.90},
    {"rule_id": "SOL-030", "name": "Efficiency Loss Advisory", "conditions": [["panel_visible_dirt", True], ["low_generation", True]], "conclusion": "possible_panel_soiling", "explanation": "Your generation is low and your panels are visibly dirty, leading to efficiency losses.", "action": "Clean your panels to restore generation efficiency.", "source": "O&M Guide", "weight": 0.80},
]

RELATIONSHIPS = [
    ("Battery", "may_cause", "possible_battery_deterioration", None, "Age causes capacity loss"),
    ("Battery", "may_cause", "possible_hazardous_battery", None, "Failure creates hazards"),
    ("Battery", "may_cause", "possible_lead_acid_sulfation", None, "Low fluid causes sulfation"),
    ("Battery", "may_cause", "possible_bms_protection", None, "BMS protects cells"),
    ("SolarPanel", "may_cause", "possible_panel_shading", None, "Obstruction causes shading"),
    ("SolarPanel", "may_cause", "possible_panel_soiling", None, "Dirt reduces yield"),
    ("SolarPanel", "may_cause", "possible_panel_orientation", None, "Poor angle reduces yield"),
    ("ChargeController", "regulates", None, "Battery", "Regulates charging"),
    ("ChargeController", "may_cause", "possible_controller_failure", None, "Controller can fail"),
    ("ChargeController", "may_cause", "possible_controller_error_state", None, "Errors indicate faults"),
    ("ChargeController", "may_cause", "possible_mppt_inefficiency", None, "MPPT mismatch"),
    ("Inverter", "may_cause", "possible_inverter_fault", None, "Inverter failure"),
    ("Inverter", "may_cause", "possible_inverter_overheating", None, "Overheating faults"),
    ("Wiring", "may_cause", "possible_loose_connection", None, "Loose wires"),
    ("Wiring", "may_cause", "possible_dc_short", None, "Short circuits"),
    ("Wiring", "may_cause", "possible_ground_fault", None, "Ground faults"),
    ("Wiring", "may_cause", "possible_breaker_undersized", None, "Undersized breakers"),
]

class Command(BaseCommand):
    help = "Seed comprehensive enterprise knowledge base (27 rules, 5 frames)."

    @transaction.atomic
    def handle(self, *args, **options):
        frames_by_name = {}
        for data in FRAMES:
            obj, _ = ComponentFrame.objects.update_or_create(name=data["name"], defaults={"component_type": data["component_type"], "maintenance": data["maintenance"]})
            frames_by_name[obj.name] = obj
            self.stdout.write(f"Frame: {obj.name}")

        for key, label, vtype, question, safe, comp_name in SYMPTOMS:
            Symptom.objects.update_or_create(key=key, defaults={"label": label, "value_type": vtype, "question_text": question, "safe_to_observe": safe, "component": frames_by_name.get(comp_name)})

        faults_by_key = {}
        for key, name, severity in FAULTS:
            obj, _ = Fault.objects.update_or_create(key=key, defaults={"name": name, "severity": severity})
            faults_by_key[obj.key] = obj
            self.stdout.write(f"Fault: {obj.key}")

        for data in RULES:
            fault = faults_by_key.get(data["conclusion"])
            if fault:
                Rule.objects.update_or_create(rule_id=data["rule_id"], defaults={"name": data["name"], "conditions": data["conditions"], "conclusion_fault": fault, "explanation": data["explanation"], "recommended_action": data["action"], "source": data["source"], "confidence_weight": data["weight"], "expert_reviewed": False, "is_active": True})

        for from_name, relation, to_fault_key, to_comp_name, note in RELATIONSHIPS:
            src = frames_by_name.get(from_name)
            if src:
                dst_fault = faults_by_key.get(to_fault_key) if to_fault_key else None
                dst_comp = frames_by_name.get(to_comp_name) if to_comp_name else None
                Relationship.objects.get_or_create(from_frame=src, relation=relation, to_fault=dst_fault, to_component=dst_comp, defaults={"note": note})

        self.stdout.write(self.style.SUCCESS(f"Enterprise KB seeded: {len(RULES)} rules, {len(FAULTS)} faults, {len(SYMPTOMS)} symptoms."))

