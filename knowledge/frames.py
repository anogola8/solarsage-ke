"""Frame representation of solar system components.
Each frame is an explicit data structure - not hardcoded in views.
"""
from dataclasses import dataclass, field
from typing import List


@dataclass
class ComponentFrame:
    name: str
    component_type: str
    attributes: dict = field(default_factory=dict)
    symptoms: List[str] = field(default_factory=list)
    related_faults: List[str] = field(default_factory=list)
    maintenance: List[str] = field(default_factory=list)


BATTERY_FRAME = ComponentFrame(
    name="Battery",
    component_type="energy_storage",
    attributes={"nominal_voltage": None, "capacity_ah": None,
                "age_years": None, "chemistry": None},
    symptoms=["low_charge", "rapid_discharge", "swollen_case",
              "voltage_drop_under_load"],
    related_faults=["battery_deterioration", "battery_undercharged",
                    "battery_overdischarged"],
    maintenance=["visual terminal inspection", "record age",
                 "measure voltage when safe"],
)

PANEL_FRAME = ComponentFrame(
    name="SolarPanel",
    component_type="generation",
    attributes={"rated_watts": None, "orientation": None,
                "visible_obstruction": None},
    symptoms=["low_generation", "visible_dirt", "shading"],
    related_faults=["possible_panel_shading", "panel_soiling",
                    "panel_orientation"],
    maintenance=["visual shade inspection", "safe surface cleaning",
                 "check orientation"],
)

CONTROLLER_FRAME = ComponentFrame(
    name="ChargeController",
    component_type="regulation",
    attributes={"type": None, "charging_indicator": None, "error_code": None},
    symptoms=["no_charging_input", "error_led", "overheating"],
    related_faults=["possible_controller_failure",
                    "controller_misconfiguration"],
    maintenance=["check indicator lights", "ensure ventilation"],
)

ALL_FRAMES = {
    "battery": BATTERY_FRAME,
    "panel": PANEL_FRAME,
    "controller": CONTROLLER_FRAME,
}
