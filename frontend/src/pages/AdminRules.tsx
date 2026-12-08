import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../auth";

export default function AdminRules() {
  const { user } = useAuth();
  const [rules, setRules] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ weight: 0, reviewed: false, reason: "" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const isExpert = user?.role === "expert" || user?.is_staff;

  useEffect(() => {
    if (isExpert) fetchData();
  }, [isExpert]);

  function fetchData() {
    setLoading(true);
    Promise.all([
      api.get("/api/knowledge/rules/"),
      api.get("/api/knowledge/audits/")
    ]).then(([r, a]) => {
      setRules(r.data.results);
      setAudits(a.data.results);
    }).finally(() => setLoading(false));
  }

  function startEdit(rule: any) {
    setEditingId(rule.id);
    setForm({ weight: rule.confidence_weight, reviewed: rule.expert_reviewed, reason: "" });
    setMessage("");
  }

  async function saveEdit(id: number) {
    if (!form.reason.trim()) {
      setMessage("Error: A reason is required for the audit log.");
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/api/knowledge/rules/${id}/`, {
        confidence_weight: form.weight,
        expert_reviewed: form.reviewed,
        reason: form.reason
      });
      setEditingId(null);
      setMessage("Rule updated successfully.");
      fetchData();
    } catch {
      setMessage("Failed to update rule.");
    } finally {
      setSaving(false);
    }
  }

  if (!isExpert) return <div className="p-8 text-red-600 font-bold">403 - Expert Access Required</div>;
  if (loading) return <div className="p-8 text-slate-500">Loading Admin Workspace...</div>;

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold text-slate-900">Expert Knowledge Administration</h1>
        <p className="text-slate-500 mt-1">Manage rule confidence weights, expert verification, and review immutable audit logs.</p>
        {message && <div className="mt-4 p-3 bg-brand-50 border border-brand-200 text-brand-700 text-sm rounded-lg">{message}</div>}
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
        
        {/* Left Pane: Rule Management */}
        <div className="flex-1 flex flex-col bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-bold text-slate-800">Production Rules ({rules.length})</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ul className="divide-y divide-slate-100">
              {rules.map((r) => (
                <li key={r.id} className="p-4 hover:bg-slate-50 transition-colors">
                  {editingId === r.id ? (
                    /* Edit Mode */
                    <div className="bg-brand-50 p-4 rounded-xl border border-brand-200">
                      <div className="flex justify-between items-start mb-4">
                        <h3 className="font-bold text-brand-900">{r.rule_id} - {r.name}</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Weight (0.0 - 1.0)</label>
                          <input type="number" step="0.01" min="0" max="1" value={form.weight} onChange={(e) => setForm({...form, weight: parseFloat(e.target.value)})} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Expert Verified</label>
                          <select value={form.reviewed ? "yes" : "no"} onChange={(e) => setForm({...form, reviewed: e.target.value === "yes"})} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none">
                            <option value="no">No - Pending Review</option>
                            <option value="yes">Yes - Verified</option>
                          </select>
                        </div>
                      </div>
                      <div className="mb-4">
                        <label className="block text-xs font-medium text-slate-700 mb-1">Reason for Change (Required)</label>
                        <input type="text" value={form.reason} onChange={(e) => setForm({...form, reason: e.target.value})} placeholder="e.g., Validated against field data" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none" />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <button onClick={() => setEditingId(null)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg">Cancel</button>
                        <button onClick={() => saveEdit(r.id)} disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg disabled:opacity-50">
                          {saving ? "Saving..." : "Save Changes"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* View Mode */
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{r.rule_id}</span>
                          <span className="font-medium text-slate-900">{r.name}</span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono">Conclusion: {r.conclusion_fault_key} | Weight: {r.confidence_weight} | v{r.version}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${r.expert_reviewed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                          {r.expert_reviewed ? "Verified" : "Pending"}
                        </span>
                        <button onClick={() => startEdit(r)} className="text-brand-600 hover:text-brand-800 text-sm font-medium">Edit</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Pane: Audit Log */}
        <div className="w-full lg:w-96 shrink-0 flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-lg overflow-hidden">
          <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
            <h2 className="font-bold text-white text-sm uppercase tracking-wider">Immutable Audit Log</h2>
            <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {audits.map((a) => (
              <div key={a.id} className="relative pl-4 border-l border-slate-700">
                <div className="absolute w-2 h-2 bg-brand-500 rounded-full -left-[4.5px] top-1.5 ring-4 ring-slate-900"></div>
                <div className="flex justify-between items-start mb-1">
                  <span className="text-brand-400 font-mono text-xs font-bold">{a.rule_rule_id}</span>
                  <span className="text-slate-500 text-[10px]">{new Date(a.changed_at).toLocaleString()}</span>
                </div>
                <p className="text-sm text-slate-300 font-medium mb-1">Version {a.previous_version} &rarr; {a.new_version}</p>
                <p className="text-xs text-slate-400 mb-2">By: <span className="text-slate-300">{a.changed_by_username || "System Engine"}</span></p>
                <div className="bg-slate-800/50 p-2 rounded text-xs text-slate-400 italic">
                  "{a.reason}"
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
