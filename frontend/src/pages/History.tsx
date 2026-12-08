import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function History() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [installations, setInstallations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/api/sessions/"),
      api.get("/api/installations/")
    ]).then(([s, i]) => {
      // Handle BOTH paginated {results: []} and raw [] formats
      setSessions(s.data.results || s.data || []);
      setInstallations(i.data.results || i.data || []);
    })
    .catch(console.error)
    .finally(() => setLoading(false));
  }, []);

  function getAssetName(id: number | null) {
    if (!id) return <span className="text-slate-400 italic">General</span>;
    const inst = installations.find(i => i.id === id);
    return inst ? inst.name : `Asset #${id}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Case Management</h1>
          <p className="text-slate-500 mt-1">Review all diagnostic sessions and technician verified resolutions.</p>
        </div>
        <Link to="/diagnose" className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 shadow-sm">
          New Session
        </Link>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4">Case ID</th>
              <th className="px-6 py-4">Asset</th>
              <th className="px-6 py-4">Date & Time</th>
              <th className="px-6 py-4">Primary Diagnosis</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">Loading case records...</td></tr>
            ) : sessions.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-12 text-center">
                <div className="flex flex-col items-center justify-center text-slate-400">
                  <svg className="w-12 h-12 mb-3 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                  <p className="font-medium text-slate-500">No cases found</p>
                </div>
              </td></tr>
            ) : sessions.map((s) => {
              const top = s.ranked_diagnoses && s.ranked_diagnoses[0];
              return (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4 font-mono font-medium text-slate-900">#{s.id.toString().padStart(4, '0')}</td>
                  <td className="px-6 py-4 font-medium text-slate-700">{getAssetName(s.installation)}</td>
                  <td className="px-6 py-4 text-slate-600">{new Date(s.created_at).toLocaleString()}</td>
                  <td className="px-6 py-4 font-medium text-slate-800 capitalize">{top ? top.conclusion.replace(/_/g, " ") : "No Match"}</td>
                  <td className="px-6 py-4">
                    {s.verified_resolution ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Unverified
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link to={`/result/${s.id}`} className="text-brand-600 hover:text-brand-800 font-medium text-sm">View Report &rarr;</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
