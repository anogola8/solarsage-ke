import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth";
import api from "../api";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    api.get("/api/knowledge/quality/")
      .then(r => setStats(r.data))
      .catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 rounded-2xl p-8 flex items-center justify-between shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500 opacity-10 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <div className="relative z-10">
          <h1 className="text-3xl font-bold text-white mb-2">Welcome back, {user?.username}</h1>
          <p className="text-slate-400 max-w-lg">Your knowledge-based diagnostic engine is online and ready.</p>
        </div>
        <Link to="/diagnose" className="relative z-10 bg-brand-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-brand-500 transition-colors shadow-[0_0_20px_rgba(43,93,224,0.3)]">
          Start New Diagnosis
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm"><p className="text-sm font-medium text-slate-500 mb-1">Total Rules</p><p className="text-4xl font-bold text-slate-900">{stats?.total_rules || "-"}</p></div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm"><p className="text-sm font-medium text-slate-500 mb-1">Expert Reviewed</p><p className="text-4xl font-bold text-slate-900">{stats?.expert_reviewed || "-"}</p></div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm"><p className="text-sm font-medium text-slate-500 mb-1">Total Sessions</p><p className="text-4xl font-bold text-slate-900">{stats?.total_sessions || "-"}</p></div>
        <div className="bg-slate-900 p-6 rounded-2xl shadow-lg relative overflow-hidden flex flex-col justify-between"><div><p className="text-sm font-medium text-slate-400 mb-1">System Coverage</p><p className="text-4xl font-bold text-white">{stats?.coverage_percentage || 0}%</p></div><div className="w-full bg-slate-800 rounded-full h-1.5 mt-4"><div className="bg-brand-500 h-1.5 rounded-full" style={{ width: `${stats?.coverage_percentage || 0}%` }}></div></div></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link to="/diagnose" className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-white hover:border-brand-200 hover:shadow-sm transition-all group">
              <div className="flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg></div><div><p className="font-semibold text-slate-900 group-hover:text-brand-700">Run Diagnostic Interview</p><p className="text-xs text-slate-500">Evaluate symptoms against the rule base</p></div></div>
              <svg className="w-5 h-5 text-slate-400 group-hover:text-brand-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
            </Link>
            <Link to="/history" className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-white hover:border-indigo-200 hover:shadow-sm transition-all group">
              <div className="flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg></div><div><p className="font-semibold text-slate-900 group-hover:text-indigo-700">Review Case Management</p><p className="text-xs text-slate-500">View past sessions and verified fixes</p></div></div>
              <svg className="w-5 h-5 text-slate-400 group-hover:text-indigo-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
            </Link>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Knowledge Base Health</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1"><span className="text-slate-600">Rule Coverage</span><span className="font-semibold">{stats?.coverage_percentage || 0}%</span></div>
              <div className="w-full bg-slate-100 rounded-full h-2"><div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${stats?.coverage_percentage || 0}%` }}></div></div>
            </div>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">A higher coverage percentage indicates more rules have been verified by human domain experts.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
