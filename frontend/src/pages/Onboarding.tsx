import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import api from "../api";

export default function Onboarding() {
  const nav = useNavigate();
  const { user, refresh } = useAuth();
  const [step, setStep] = useState(1);
  const [org, setOrg] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  async function finish() {
    setSaving(true);
    try {
      await api.patch("/api/auth/me/", { organisation: org, phone, onboarding_completed: true });
      await refresh();
      nav("/");
    } catch {
      alert("Failed to save onboarding.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-8 border border-slate-200">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold">S</div>
          <span className="font-bold text-slate-900">SolarSage KE</span>
        </div>

        {step === 1 && (
          <>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Welcome, {user?.username} 👋</h1>
            <p className="text-slate-500 mb-6">Let's get you set up. This takes 30 seconds.</p>
            <div className="bg-brand-50 border border-brand-200 rounded-xl p-4 text-sm text-brand-900 mb-6">
              <strong>You're on the {user?.tier} tier.</strong> You can run up to {user?.diagnosis_limit} diagnoses per month.
            </div>
            <button onClick={() => setStep(2)} className="w-full bg-brand-600 text-white py-2.5 rounded-lg font-medium hover:bg-brand-700">
              Continue
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Tell us about you</h1>
            <p className="text-slate-500 mb-6">Helps us tailor recommendations.</p>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium mb-1">Organisation (optional)</label>
                <input value={org} onChange={(e) => setOrg(e.target.value)} placeholder="e.g., Karen Primary School" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone (optional)</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 7xx xxx xxx" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-500" />
              </div>
            </div>
            <button onClick={finish} disabled={saving} className="w-full bg-brand-600 text-white py-2.5 rounded-lg font-medium hover:bg-brand-700 disabled:opacity-50">
              {saving ? "Saving..." : "Finish setup"}
            </button>
          </>
        )}

        <div className="mt-4 flex justify-center gap-1.5">
          {[1, 2].map((i) => (
            <div key={i} className={`h-1.5 w-8 rounded-full ${step >= i ? "bg-brand-600" : "bg-slate-200"}`}></div>
          ))}
        </div>
      </div>
    </div>
  );
}
