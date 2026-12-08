import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth";
import api from "../api";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    api.get("/api/knowledge/quality/").then((r) => setStats(r.data)).catch(() => {});
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">System Overview</h1>
        <p className="text-slate-500 mt-1">Welcome back, {user?.username}. Here is the current state of the knowledge base.</p>
      </div>

      {/* Premium Stat Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Active Rules</p>
            <p className="text-3xl font-bold text-slate-900">{stats.total_rules}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Expert Reviewed</p>
            <p className="text-3xl font-bold text-slate-900">{stats.expert_reviewed}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-sm font-medium text-slate-500 mb-1">Total Sessions</p>
            <p className="text-3xl font-bold text-slate-900">{stats.total_sessions}</p>
          </div>
          <div className="bg-brand-600 p-6 rounded-2xl shadow-md text-white">
            <p className="text-sm font-medium text-brand-100 mb-1">Knowledge Coverage</p>
            <p className="text-3xl font-bold">{stats.coverage_percentage}%</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-start justify-between">
          <div>
            <div className="w-12 h-12 bg-brand-50 rounded-xl flex items-center justify-center text-brand-600 mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Start a Diagnosis</h2>
            <p className="text-slate-500 text-sm mb-6">Run the forward-chaining inference engine against a new set of symptoms.</p>
          </div>
          <Link to="/diagnose" className="bg-slate-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
            Begin Interview
          </Link>
        </div>

        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-start justify-between">
          <div>
            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Case History</h2>
            <p className="text-slate-500 text-sm mb-6">Review past sessions, inspect reasoning traces, and view verified resolutions.</p>
          </div>
          <Link to="/history" className="bg-slate-100 text-slate-700 px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors">
            View Records
          </Link>
        </div>
      </div>
    </div>
  );
}
