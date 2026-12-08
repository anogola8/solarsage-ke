import { useEffect, useState } from "react";
import api from "../api";

export default function Analytics() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get("/api/analytics/")
      .then(r => setData(r.data))
      .catch(console.error);
  }, []);

  if (!data) return <div className="p-8 text-slate-500">Loading analytics engine...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Analytics</h1>
        <p className="text-slate-500 mt-1">System-wide metrics across all installations and cases.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Sites</h3>
          <p className="text-4xl font-bold text-slate-900">{data.total_installations}</p>
          <p className="text-xs text-slate-500 mt-2">Registered physical assets</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Cases</h3>
          <p className="text-4xl font-bold text-slate-900">{data.total_cases}</p>
          <p className="text-xs text-slate-500 mt-2">Diagnostic sessions run</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Verified Fixes</h3>
          <p className="text-4xl font-bold text-slate-900">{data.verified_cases}</p>
          <p className="text-xs text-slate-500 mt-2">Confirmed by technicians</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-900 mb-4">Case Resolution Rate</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1"><span>Verified & Resolved</span><span className="font-bold">{data.verified_cases}</span></div>
              <div className="w-full bg-slate-100 h-2 rounded-full"><div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${(data.verified_cases / (data.total_cases || 1)) * 100}%` }}></div></div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1"><span>Escalated to Technicians</span><span className="font-bold">{data.escalated_cases}</span></div>
              <div className="w-full bg-slate-100 h-2 rounded-full"><div className="bg-amber-500 h-2 rounded-full" style={{ width: `${(data.escalated_cases / (data.total_cases || 1)) * 100}%` }}></div></div>
            </div>
          </div>
        </div>
        
        <div className="bg-slate-900 p-6 rounded-2xl shadow-lg">
          <h3 className="font-bold text-white mb-4">System Health</h3>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full border-4 border-brand-500 flex items-center justify-center text-white text-xl font-bold">{data.active_rules}</div>
            <div>
              <p className="text-white font-medium">Active Production Rules</p>
              <p className="text-sm text-slate-400">The inference engine is currently evaluating against this rule set.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
