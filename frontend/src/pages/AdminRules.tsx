import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../auth";

export default function AdminRules() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"rules" | "users">("rules");
  
  const [rules, setRules] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ weight: 0, reviewed: false, reason: "" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [updatingUser, setUpdatingUser] = useState<number | null>(null);

  const isExpert = user?.role === "expert" || user?.is_staff;

  useEffect(() => {
    if (isExpert) {
      if (activeTab === "rules") fetchRules();
      if (activeTab === "users") fetchUsers();
    }
  }, [isExpert, activeTab]);

  function fetchRules() {
    Promise.all([api.get("/api/knowledge/rules/"), api.get("/api/knowledge/audits/")])
      .then(([r, a]) => {
        setRules(r.data.results || r.data || []);
        setAudits(a.data.results || a.data || []);
      })
      .catch(console.error);
  }

  function fetchUsers() {
    api.get("/api/auth/subscriptions/")
      .then(r => setUsers(r.data.results || r.data || []))
      .catch(console.error);
  }

  function startEdit(rule: any) {
    setEditingId(rule.id);
    setForm({ weight: rule.confidence_weight, reviewed: rule.expert_reviewed, reason: "" });
    setMessage("");
  }

  async function saveEdit(id: number) {
    if (!form.reason.trim()) { setMessage("Error: A reason is required."); return; }
    setSaving(true);
    try {
      await api.patch(`/api/knowledge/rules/${id}/`, { confidence_weight: form.weight, expert_reviewed: form.reviewed, reason: form.reason });
      setEditingId(null);
      setMessage("Rule updated.");
      fetchRules();
    } catch {
      setMessage("Failed to update.");
    } finally {
      setSaving(false);
    }
  }

  async function changeTier(userId: number, newTier: string) {
    setUpdatingUser(userId);
    try {
      await api.post("/api/auth/subscriptions/", { user_id: userId, tier: newTier });
      fetchUsers();
    } catch {
      alert("Failed to update subscription.");
    } finally {
      setUpdatingUser(null);
    }
  }

  if (!isExpert) return <div className="p-8 text-red-600 font-bold">403 - Expert Access Required</div>;

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
      <div className="shrink-0 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Expert Administration</h1>
          <p className="text-slate-500 mt-1">Manage the knowledge base and user subscriptions.</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button onClick={() => setActiveTab("rules")} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "rules" ? "bg-white text-brand-700 shadow-sm" : "text-slate-500"}`}>Production Rules</button>
          <button onClick={() => setActiveTab("users")} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "users" ? "bg-white text-brand-700 shadow-sm" : "text-slate-500"}`}>Subscriptions</button>
        </div>
      </div>

      {activeTab === "rules" && (
        <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
          <div className="flex-1 flex flex-col bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            {message && <div className="p-3 bg-brand-50 border-b border-brand-200 text-brand-700 text-sm">{message}</div>}
            <div className="flex-1 overflow-y-auto">
              <ul className="divide-y divide-slate-100">
                {rules.map((r) => (
                  <li key={r.id} className="p-4 hover:bg-slate-50">
                    {editingId === r.id ? (
                      <div className="bg-brand-50 p-4 rounded-xl border border-brand-200">
                        <h3 className="font-bold text-brand-900 mb-3">{r.rule_id} - {r.name}</h3>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Weight</label>
                            <input type="number" step="0.01" min="0" max="1" value={form.weight} onChange={(e) => setForm({...form, weight: parseFloat(e.target.value)})} className="w-full px-2 py-1 text-sm border rounded" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Verified</label>
                            <select value={form.reviewed ? "yes" : "no"} onChange={(e) => setForm({...form, reviewed: e.target.value === "yes"})} className="w-full px-2 py-1 text-sm border rounded">
                              <option value="no">Pending</option>
                              <option value="yes">Verified</option>
                            </select>
                          </div>
                        </div>
                        <input type="text" value={form.reason} onChange={(e) => setForm({...form, reason: e.target.value})} placeholder="Reason for change (required)" className="w-full px-2 py-1 text-sm border rounded mb-3" />
                        <div className="flex gap-2 justify-end">
                          <button onClick={() => setEditingId(null)} className="px-3 py-1 text-sm text-slate-600 hover:bg-slate-200 rounded">Cancel</button>
                          <button onClick={() => saveEdit(r.id)} disabled={saving} className="px-3 py-1 text-sm text-white bg-brand-600 hover:bg-brand-700 rounded disabled:opacity-50">Save</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-slate-900"><span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded mr-2">{r.rule_id}</span>{r.name}</p>
                          <p className="text-xs text-slate-500 mt-1">Weight: {r.confidence_weight} | v{r.version}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${r.expert_reviewed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{r.expert_reviewed ? "Verified" : "Pending"}</span>
                          <button onClick={() => startEdit(r)} className="text-brand-600 hover:underline text-sm">Edit</button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="w-full lg:w-80 shrink-0 flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-lg overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-950">
              <h2 className="font-bold text-white text-sm uppercase tracking-wider">Audit Log</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {audits.map((a) => (
                <div key={a.id} className="pl-3 border-l border-slate-700">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-brand-400 font-mono font-bold">{a.rule_rule_id}</span>
                    <span className="text-slate-500">{new Date(a.changed_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-slate-300">v{a.previous_version} → v{a.new_version} by {a.changed_by_username || "System"}</p>
                  <p className="text-[10px] text-slate-500 italic mt-1">"{a.reason}"</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex-1">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Current Tier</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">{u.username}<br/><span className="text-xs text-slate-500 font-normal">{u.email}</span></td>
                  <td className="px-6 py-4 capitalize"><span className="bg-slate-100 px-2 py-1 rounded text-xs">{u.role}</span></td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${u.tier === "enterprise" ? "bg-purple-100 text-purple-700" : u.tier === "pro" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{u.tier}</span>
                  </td>
                  <td className="px-6 py-4">
                    <select value={u.tier} onChange={(e) => changeTier(u.id, e.target.value)} disabled={updatingUser === u.id} className="border border-slate-300 rounded px-2 py-1 text-sm bg-white outline-none focus:ring-2 focus:ring-brand-500">
                      <option value="free">Free</option>
                      <option value="pro">Pro</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
