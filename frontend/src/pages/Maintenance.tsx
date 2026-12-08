import { useEffect, useState } from "react";
import api from "../api";

export default function Maintenance() {
  const [frames, setFrames] = useState<any[]>([]);

  useEffect(() => {
    api.get("/api/knowledge/frames/").then((r) => setFrames(r.data.results));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Maintenance Planner</h1>
      <p className="text-slate-500 mb-8">Preventive checks derived from system component frames.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {frames.map((f) => (
          <div key={f.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">{f.name}</h2>
            <ul className="space-y-3">
              {f.maintenance.map((task: string, i: number) => (
                <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
                  <svg className="w-5 h-5 text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {task}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
