from flask import Flask, render_template, request
from knowledge.rules import RULES
from engine.inference import InferenceEngine

app = Flask(__name__)

SYMPTOM_QUESTIONS = [
    ("system_not_charging", "Is the system currently failing to charge?", "yesno"),
    ("sunlight_adequate", "Is it daytime with reasonable sunlight right now?", "yesno"),
    ("panel_visible_obstruction", "Is there shade, dirt, or debris visibly on the panel?", "yesno"),
    ("panel_visible_dirt", "Does the panel surface look dirty or dusty?", "yesno"),
    ("panel_orientation", "Which direction does the panel face? (north/south/east/west/unknown)", "text"),
    ("charging_intermittent", "Does charging come and go (intermittent)?", "yesno"),
    ("visible_corrosion_at_terminals", "Any visible corrosion or loose wiring at terminals?", "yesno"),
    ("controller_charging_indicator", "Controller charging indicator? (on/off/unknown)", "text"),
    ("controller_error_code_present", "Does the controller display an error code?", "yesno"),
    ("battery_rapid_discharge", "Does the battery discharge very quickly after charging?", "yesno"),
    ("battery_swollen_case", "Does the battery case look swollen or distorted?", "yesno"),
    ("battery_age_years", "How old is the battery in years? (number, or leave blank)", "number"),
    ("load_increased_recently", "Have you recently added new appliances/loads?", "yesno"),
    ("inverter_alarm", "Is the inverter showing an alarm?", "yesno"),
    ("no_ac_output", "Is there no AC output from the inverter?", "yesno"),
    ("low_generation", "Do you feel the panels are producing less than usual?", "yesno"),
]


def _coerce(key: str, raw: str):
    v = raw.strip()
    if v == "":
        return None
    low = v.lower()
    if key == "battery_age_years":
        try:
            return float(v)
        except ValueError:
            return None
    if key == "controller_charging_indicator":
        return low if low in ("on", "off", "unknown") else None
    if key == "panel_orientation":
        return low if low in ("north", "south", "east", "west", "unknown") else None
    if low in ("yes", "true"):
        return True
    if low in ("no", "false"):
        return False
    return v


@app.route("/", methods=["GET", "POST"])
def index():
    if request.method == "POST":
        engine = InferenceEngine(RULES)
        for key, _, _kind in SYMPTOM_QUESTIONS:
            val = _coerce(key, request.form.get(key, ""))
            if val is not None:
                engine.add_fact(key, val)

        engine.forward_chain()
        diagnoses = engine.diagnoses()

        backward = []
        if diagnoses:
            _, backward = engine.backward_chain(diagnoses[0]["conclusion"])

        return render_template(
            "results.html",
            diagnoses=diagnoses,
            trace=engine.trace,
            backward=backward,
            facts=engine.facts,
        )
    return render_template("form.html", questions=SYMPTOM_QUESTIONS)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
