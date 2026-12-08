import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../api";

type Diagnosis = {
  conclusion: string; rule_id: string; confidence: number;
  severity: "low" | "moderate" | "high" | "critical";
  explanation: string; action: string; source: string; version: number;
};

type Session = {
  id: number; symptoms: Record<string, any>; trace: string[];
  fired_rule_ids: string[]; ranked_diagnoses: Diagnosis[]; duration_ms: number;
  escalated_to_technician: boolean; verified_resolution: string;
};

const severityMap: Record<string, { bg: string, text: string, bar: string, border: string }> = {
  critical: { bg: "bg-red-50", text: "text-red-700", bar: "bg-red-500", border: "border-red-200" },
  high: { bg: "bg-orange-50", text: "text-orange-700", bar: "bg-orange-500", border: "border-orange-200" },
  moderate: { bg: "bg-amber-50", text: "text-amber-700", bar: "bg-amber-500", border: "border-amber-200" },
  low: { bg: "bg-emerald-50", text: "text-emerald-700", bar: "bg-emerald-500", border: "border-emerald-200" },
};

export default function Result() {
  const { id } = useParams();
  const nav = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [escalating, setEscalating] = useState(false);

  useEffect(() => {
    fetchSession();
  }, [id]);

  function fetchSession() {
    setLoading(true);
    api.get(`/api/sessions/${id}/`)
      .then((r) => setSession(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  async function handleEscalate() {
    setEscalating(true);
    try {
      await api.post(`/api/sessions/${id}/escalate/`);
      fetchSession();
    } catch {
      alert("Failed to escalate. Check connection.");
    } finally {
      setEscalating(false);
    }
  }

  if (loading) return <div className="p-8 text-slate-500">Loading report...</div>;
  if (!session) return <div className="p-8 text-red-600">Failed to load report.</div>;

  const top = session.ranked_diagnoses[0];
  const isNoMatch = session.ranked_diagnoses.length === 0;
  const isHighRisk = top?.severity === "critical" || top?.severity === "high";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Diagnostic Report</h1>
          <p className="text-slate-500 text-sm mt-1">Session #{session.id} · Engine time {session.duration_ms}ms</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => {
            const token = localStorage.getItem("access");
            fetch(`http://127.0.0.1:8000/api/sessions/${id}/pdf/`, { headers: { Authorization: `Bearer ${token}` } })
              .then(res => res.blob()).then(blob => {
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement("a"); a.href = url;
                a.download = `SolarSage_Report_${id}.pdf`; a.click();
              });
          }} className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 shadow-sm flex items-center gap-2">
            Download PDF
          </button>
          <Link to="/diagnose" className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700 shadow-sm">
            New Diagnosis
          </Link>
        </div>
      </div>

      {top?.severity === "critical" && (
        <div className="bg-red-600 text-white p-4 rounded-xl shadow-lg flex items-start gap-4 mb-6">
          <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          <div>
            <h3 className="font-bold">Hazardous Condition Detected</h3>
            <p className="text-red-100 text-sm mt-1">Do not touch or move the battery. Keep away from heat and sparks. Contact a qualified technician immediately.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Diagnoses Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Ranked Possible Causes</h2>
          </div>
          
          {isNoMatch ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Insufficient Evidence</h3>
              <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">The inference engine could not find a strong match based on the provided symptoms.</p>
              <Link to="/diagnose" className="bg-slate-900 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-800 inline-block">Try Another Diagnosis</Link>
            </div>
          ) : (
            session.ranked_diagnoses.map((d, i) => {
              const s = severityMap[d.severity];
              return (
                <div key={d.conclusion} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className={`px-6 py-4 border-b ${s.border} flex items-start justify-between ${s.bg}`}>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-sm font-bold text-slate-500">#{i + 1}</span>
                        <h3 className="text-lg font-bold text-slate-900 capitalize">{d.conclusion.replace(/_/g, " ")}</h3>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wide bg-white/60 ${s.text}`}>{d.severity}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-slate-900">{Math.round(d.confidence * 100)}%</span>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    <div className="mb-6">
                      <div className="flex justify-between text-xs font-medium text-slate-500 mb-1">
                        <span>Diagnostic Confidence</span>
                        <span>Rule {d.rule_id} (v{d.version})</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div className={`h-2 rounded-full ${s.bar}`} style={{ width: `${d.confidence * 100}%` }}></div>
                      </div>
                    </div>
                    <p className="text-slate-700 text-sm mb-6">{d.explanation}</p>
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Recommended Action</h4>
                      <p className="text-slate-800 text-sm font-medium">{d.action}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sidebar Tracing Column */}
        <div className="space-y-6">
          {/* THE NEW ACTION HUB */}
          <div className="bg-brand-50 rounded-2xl border border-brand-200 shadow-sm overflow-hidden p-6">
            <h3 className="text-brand-900 font-bold mb-2">Take Action</h3>
            
            {session.verified_resolution ? (
              <div className="bg-emerald-100 text-emerald-800 p-4 rounded-xl text-sm border border-emerald-200">
                <strong className="block mb-1">Case Resolved</strong>
                {session.verified_resolution}
              </div>
            ) : session.escalated_to_technician ? (
              <div className="bg-amber-100 text-amber-800 p-4 rounded-xl text-sm border border-amber-200">
                <strong className="block mb-1">Escalated to Technician</strong>
                A technician has been notified and will review this case.
              </div>
            ) : (
              <>
                <p className="text-sm text-brand-800 mb-4">If you cannot resolve this issue yourself, escalate this case to a certified technician for a site visit.</p>
                <button onClick={handleEscalate} disabled={escalating} className="w-full bg-brand-600 text-white py-2.5 rounded-lg font-bold hover:bg-brand-700 shadow-sm transition-colors disabled:opacity-50">
                  {escalating ? "Escalating..." : "Escalate to Technician"}
                </button>
              </>
            )}
          </div>

          <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Engine Reasoning Trace</h3>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            </div>
            <div className="p-5 max-h-[400px] overflow-y-auto">
              <pre className="text-xs text-brand-300 font-mono whitespace-pre-wrap leading-relaxed">
                {session.trace.length > 0 ? session.trace.join("\n") : "No rules were activated by the supplied evidence."}
              </pre>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Evidence Supplied</h3>
            </div>
            <ul className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
              {Object.entries(session.symptoms).map(([k, v]) => (
                <li key={k} className="px-5 py-3 flex justify-between text-sm">
                  <span className="text-slate-600 font-mono text-xs">{k}</span>
                  <span className="font-medium text-slate-900">{String(v)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
