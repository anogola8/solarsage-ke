import { useEffect, useState } from "react";
import api from "../api";

export default function TechnicianWorkspace() {
  const [cases, setCases] = useState<any[]>([]);
  const [selectedCase, setSelectedCase] = useState<any | null>(null);
  const [resolution, setResolution] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchQueue();
  }, []);

  function fetchQueue() {
    setLoading(true);
    api.get("/api/sessions/technician-queue/")
      .then(r => {
        setCases(r.data);
        if (r.data.length > 0 && !selectedCase) setSelectedCase(r.data[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  async function submitFix() {
    if (!resolution.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/api/sessions/${selectedCase.id}/verify/`, { resolution });
      setResolution("");
      setSelectedCase(null);
      fetchQueue();
    } catch {
      alert("Failed to submit. Are you an admin/technician?");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="p-8 text-slate-500">Loading Work Queue...</div>;

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-6">
      
      {/* Left Pane: Case Queue */}
      <div className="w-80 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col shrink-0 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="font-bold text-slate-800">Work Queue</h2>
          <span className="bg-brand-100 text-brand-700 text-xs font-bold px-2 py-0.5 rounded-full">{cases.length}</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          {cases.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              <svg className="w-12 h-12 mx-auto text-slate-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              All caught up! No pending cases.
            </div>
          ) : cases.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCase(c)}
              className={`w-full text-left p-4 border-b border-slate-100 transition-colors ${selectedCase?.id === c.id ? "bg-brand-50 border-l-4 border-l-brand-600" : "hover:bg-slate-50 border-l-4 border-l-transparent"}`}
            >
              <div className="flex justify-between items-start mb-1">
                <span className="font-mono text-xs font-bold text-slate-500">#{c.id.toString().padStart(4, '0')}</span>
                <span className="text-[10px] text-slate-400">{new Date(c.created_at).toLocaleDateString()}</span>
              </div>
              <p className="font-medium text-slate-900 text-sm capitalize truncate">{c.ranked_diagnoses[0]?.conclusion.replace(/_/g, " ") || "Unknown"}</p>
              <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                {c.installation ? `Asset #${c.installation}` : "General"}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right Pane: Case Details & Resolution Form */}
      <div className="flex-1 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
        {selectedCase ? (
          <>
            <div className="p-6 border-b border-slate-200 flex justify-between items-start bg-slate-50">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Case #{selectedCase.id.toString().padStart(4, '0')}</h1>
                <p className="text-sm text-slate-500 mt-1">Escalated on {new Date(selectedCase.created_at).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-amber-100 text-amber-700`}>
                  Needs Fix
                </span>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-2 gap-6">
              {/* Left Col: Engine Findings */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Engine Diagnosis</h3>
                <div className="bg-red-50 border border-red-200 p-4 rounded-xl">
                  <h4 className="font-bold text-red-900 capitalize">{selectedCase.ranked_diagnoses[0]?.conclusion.replace(/_/g, " ")}</h4>
                  <p className="text-sm text-red-700 mt-1">{selectedCase.ranked_diagnoses[0]?.explanation}</p>
                </div>
                
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider pt-2">Symptoms Reported</h3>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  {Object.entries(selectedCase.symptoms).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-sm">
                      <span className="text-slate-600 font-mono text-xs">{k}</span>
                      <span className="font-medium text-slate-900">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Col: Trace & Resolution */}
              <div className="space-y-4 flex flex-col">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Engine Trace</h3>
                <div className="bg-slate-900 rounded-xl p-4 flex-1 overflow-y-auto max-h-64">
                  <pre className="text-[10px] text-brand-300 font-mono whitespace-pre-wrap leading-relaxed">
                    {selectedCase.trace.join("\n")}
                  </pre>
                </div>

                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider pt-2">Record Verified Resolution</h3>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                  <textarea 
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    placeholder="Describe the physical fix performed (e.g., 'Replaced 100A fuse on DC side')..." 
                    className="w-full h-24 resize-none outline-none text-sm text-slate-700 mb-3"
                  />
                  <button 
                    onClick={submitFix}
                    disabled={submitting || !resolution.trim()}
                    className="w-full bg-brand-600 text-white py-2 rounded-lg font-bold hover:bg-brand-700 disabled:opacity-50 transition-colors"
                  >
                    {submitting ? "Recording..." : "Mark as Resolved"}
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400">
            Select a case from the queue to view details.
          </div>
        )}
      </div>

    </div>
  );
}
