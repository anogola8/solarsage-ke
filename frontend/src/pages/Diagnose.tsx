import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const CATEGORIES = [
  { id: "power_out", title: "Total Power Failure", type: "Diagnostic", icon: "M13 10V3L4 14h7v7l9-11h-7z", desc: "Inverter is dead, no AC output, or main breaker tripped.", color: "bg-red-50 text-red-600 border-red-100", hover: "group-hover:border-red-300 group-hover:shadow-red-100" },
  { id: "not_charging", title: "Not Charging / Low Power", type: "Diagnostic", icon: "M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z", desc: "System runs, but battery drains fast or panels aren't producing.", color: "bg-amber-50 text-amber-600 border-amber-100", hover: "group-hover:border-amber-300 group-hover:shadow-amber-100" },
  { id: "battery_issue", title: "Battery Degradation", type: "Diagnostic", icon: "M20 7h-4V5a2 2 0 00-2-2H6a2 2 0 00-2 2v14a2 2 0 002 2h8a2 2 0 002-2v-2h4a2 2 0 002-2V9a2 2 0 00-2-2z", desc: "Battery swollen, hot, losing capacity, or BMS shutdown.", color: "bg-orange-50 text-orange-600 border-orange-100", hover: "group-hover:border-orange-300 group-hover:shadow-orange-100" },
  { id: "hardware_noise", title: "Hardware & Thermal Fault", type: "Diagnostic", icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z", desc: "Inverter fan noisy, overheating, or showing error codes.", color: "bg-purple-50 text-purple-600 border-purple-100", hover: "group-hover:border-purple-300 group-hover:shadow-purple-100" },
];

const SYMPTOM_MAP: Record<string, string[]> = {
  power_out: ["no_ac_output", "inverter_alarm", "breaker_tripping", "burning_smell", "bms_shutdown"],
  not_charging: ["system_not_charging", "low_generation", "sunlight_adequate", "panel_visible_obstruction", "panel_visible_dirt", "panel_orientation", "charging_intermittent"],
  battery_issue: ["battery_swollen_case", "battery_hot_to_touch", "battery_rapid_discharge", "battery_fluid_low", "battery_age_years", "nighttime_drain"],
  hardware_noise: ["inverter_overheating", "inverter_fan_noisy", "controller_error_code_present", "controller_charging_indicator", "mppt_mismatch"],
};

export default function Diagnose() {
  const nav = useNavigate();
  const [allSymptoms, setAllSymptoms] = useState<any[]>([]);
  const [installations, setInstallations] = useState<any[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<number | null>(null);
  const [step, setStep] = useState<"triage" | "interview">("triage");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/api/knowledge/symptoms/"), api.get("/api/installations/")])
      .then(([rSym, rInst]) => {
        // Handle BOTH paginated and non-paginated responses
        setAllSymptoms(rSym.data.results || rSym.data || []);
        setInstallations(rInst.data.results || rInst.data || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  function startFlow(catId: string) {
    setSelectedCategory(catId);
    setAnswers({});
    setStep("interview");
  }

  function setAnswer(key: string, value: any) {
    setAnswers((prev) => {
      const next = { ...prev };
      if (value === "" || value === undefined) delete next[key];
      else next[key] = value;
      return next;
    });
  }

  async function runEngine() {
    setSubmitting(true);
    try {
      const payload: any = { symptoms: answers };
      if (selectedAsset) payload.installation = selectedAsset;
      const { data } = await api.post("/api/sessions/run/", payload);
      nav(`/result/${data.id}`);
    } catch {
      alert("Engine failure. Check backend.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="p-8 text-slate-500">Loading Hub...</div>;

  if (step === "triage") {
    return (
      <div className="max-w-6xl mx-auto py-8">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center justify-center p-3 bg-brand-50 rounded-2xl mb-4">
            <svg className="w-8 h-8 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Diagnostic Hub</h1>
          <p className="text-slate-500 text-lg max-w-2xl mx-auto">Select an asset to diagnose, or just run a general diagnostic flow.</p>
        </div>

        <div className="mb-8 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 max-w-2xl mx-auto">
          <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Attach Diagnosis to Asset (Optional)</label>
            <select value={selectedAsset || ""} onChange={(e) => setSelectedAsset(e.target.value ? parseInt(e.target.value) : null)} className="w-full bg-transparent text-slate-900 font-medium text-lg outline-none cursor-pointer">
              <option value="">— General Diagnosis (No Asset) —</option>
              {installations.map(inst => (
                <option key={inst.id} value={inst.id}>{inst.name} ({inst.location})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CATEGORIES.map((cat) => (
            <button key={cat.id} onClick={() => startFlow(cat.id)} className={`group flex flex-col items-start p-6 bg-white rounded-2xl border border-slate-200 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${cat.hover}`}>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 border ${cat.color}`}>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d={cat.icon} /></svg>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600 mb-2">{cat.type}</span>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{cat.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{cat.desc}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const mappedKeys = SYMPTOM_MAP[selectedCategory!] || [];
  const categorySymptoms = allSymptoms.filter((s) => mappedKeys.includes(s.key));
  const isCritical = answers["burning_smell"] === true || answers["battery_swollen_case"] === true;

  return (
    <div className="max-w-3xl mx-auto py-8 flex flex-col h-[calc(100vh-8rem)]">
      <div className="mb-6 shrink-0">
        <button onClick={() => setStep("triage")} className="text-sm text-slate-500 hover:text-slate-800 flex items-center gap-1 mb-4">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back to Hub
        </button>
        <h1 className="text-2xl font-bold text-slate-900">{CATEGORIES.find(c => c.id === selectedCategory)?.title}</h1>
        <p className="text-slate-500 mt-1">Target: {selectedAsset ? installations.find(i => i.id === selectedAsset)?.name : "General System"}</p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-2 pb-6">
        {categorySymptoms.length === 0 && (
          <div className="bg-slate-100 p-6 rounded-xl text-center text-slate-500">
            No symptoms mapped for this category yet.
          </div>
        )}
        {categorySymptoms.map((s) => (
          <div key={s.key} className={`bg-white p-5 rounded-xl border transition-all ${answers[s.key] !== undefined ? "border-brand-400 shadow-[0_0_0_1px_rgba(43,93,224,1)] bg-brand-50/10" : "border-slate-200 shadow-sm"}`}>
            <label className="block text-sm font-medium text-slate-900 mb-3">{s.question_text}</label>
            {s.value_type === "bool" ? (
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button type="button" onClick={() => setAnswer(s.key, true)} className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${answers[s.key] === true ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>Yes</button>
                <button type="button" onClick={() => setAnswer(s.key, false)} className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${answers[s.key] === false ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>No</button>
                <button type="button" onClick={() => setAnswer(s.key, "")} className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${answers[s.key] === undefined ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}>Unknown</button>
              </div>
            ) : (
              <input type={s.value_type === "number" ? "number" : "text"} value={answers[s.key] ?? ""} onChange={(e) => setAnswer(s.key, e.target.value)} className="w-full px-4 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none" placeholder="Enter value..." />
            )}
          </div>
        ))}
      </div>

      <div className="shrink-0 bg-white p-4 border-t border-slate-200 mt-4 rounded-xl shadow-lg flex items-center justify-between">
        {isCritical ? (
          <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
            <svg className="w-5 h-5 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            Critical Hazard Detected
          </div>
        ) : (
          <span className="text-sm text-slate-500 font-medium">{Object.keys(answers).length} facts collected</span>
        )}
        <button onClick={runEngine} disabled={submitting || Object.keys(answers).length === 0} className="bg-brand-600 text-white px-6 py-2.5 rounded-lg font-bold hover:bg-brand-700 disabled:opacity-50 transition-all flex items-center gap-2">
          {submitting ? "Evaluating..." : "Run Engine"}
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
        </button>
      </div>
    </div>
  );
}
