import { useEffect, useState } from "react";
import api from "../api";

export default function Rules() {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.get("/api/knowledge/rules/")
      .then((r) => {
        // Handle BOTH paginated {results: []} and raw [] formats
        setRules(r.data.results || r.data || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = rules.filter(r => 
    r.name?.toLowerCase().includes(search.toLowerCase()) || 
    r.rule_id?.toLowerCase().includes(search.toLowerCase()) || 
    r.conclusion_fault_key?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="p-8 text-slate-500">Loading library...</div>;

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Knowledge Library</h1>
          <p className="text-slate-500 mt-1">Browse and inspect the production rules driving the inference engine.</p>
        </div>
        <div className="relative">
          <svg className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input 
            type="text" 
            placeholder="Search rules..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none w-64 shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col">
        <div className="overflow-y-auto flex-1">
          <table className="w-full text-left text-sm relative">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-xs sticky top-0 z-10">
              <tr>
                <th className="px-6 py-4 font-semibold">Rule ID</th>
                <th className="px-6 py-4 font-semibold">Name</th>
                <th className="px-6 py-4 font-semibold">Conclusion Fault</th>
                <th className="px-6 py-4 font-semibold">Weight</th>
                <th className="px-6 py-4 font-semibold">Ver.</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs font-medium text-slate-700">{r.rule_id}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{r.name}</td>
                  <td className="px-6 py-4 font-mono text-xs text-brand-600 bg-brand-50/30">{r.conclusion_fault_key || r.conclusion_fault}</td>
                  <td className="px-6 py-4 font-semibold text-slate-700">{r.confidence_weight?.toFixed(2)}</td>
                  <td className="px-6 py-4 text-slate-500 font-mono text-xs">v{r.version}</td>
                  <td className="px-6 py-4">
                    {r.expert_reviewed ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider font-bold bg-slate-100 text-slate-600 border border-slate-200">
                        Pending
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-slate-500">No rules found matching "{search}".</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
