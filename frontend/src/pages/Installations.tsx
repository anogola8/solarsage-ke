import { useEffect, useState } from "react";
import api from "../api";

export default function Installations() {
  const [installations, setInstallations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", installation_type: "household", location: "", panel_rated_watts: 1000, battery_capacity_ah: 100 });

  useEffect(() => { fetchInstallations(); }, []);

  function fetchInstallations() {
    setLoading(true);
    api.get("/api/installations/")
      .then(r => setInstallations(r.data.results || r.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await api.post("/api/installations/", form);
    setShowForm(false);
    setForm({ name: "", installation_type: "household", location: "", panel_rated_watts: 1000, battery_capacity_ah: 100 });
    fetchInstallations();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Asset Registry</h1>
          <p className="text-slate-500 mt-1">Manage physical solar installations and connected assets.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700 shadow-sm">
          + Register Asset
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2"><h3 className="font-bold text-lg mb-2">Register New Installation</h3></div>
          <div><label className="block text-sm mb-1">Site Name</label><input required value={form.name} onChange={e=>setForm({...form, name: e.target.value})} className="w-full border rounded p-2" placeholder="e.g., Karen Primary School" /></div>
          <div><label className="block text-sm mb-1">Location</label><input value={form.location} onChange={e=>setForm({...form, location: e.target.value})} className="w-full border rounded p-2" placeholder="e.g., Nairobi" /></div>
          <div><label className="block text-sm mb-1">Panel Capacity (Watts)</label><input type="number" value={form.panel_rated_watts} onChange={e=>setForm({...form, panel_rated_watts: parseInt(e.target.value)})} className="w-full border rounded p-2" /></div>
          <div><label className="block text-sm mb-1">Battery Capacity (Ah)</label><input type="number" value={form.battery_capacity_ah} onChange={e=>setForm({...form, battery_capacity_ah: parseInt(e.target.value)})} className="w-full border rounded p-2" /></div>
          <div className="md:col-span-2 flex justify-end gap-2 mt-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded text-sm">Save Asset</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-4">Asset Name</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Location</th>
              <th className="px-6 py-4">Panels</th>
              <th className="px-6 py-4">Battery</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? <tr><td colSpan={5} className="p-6 text-center text-slate-500">Loading assets...</td></tr> : installations.map((inst) => (
              <tr key={inst.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-medium text-slate-900">{inst.name}</td>
                <td className="px-6 py-4 capitalize"><span className="bg-slate-100 px-2 py-1 rounded text-xs">{inst.installation_type}</span></td>
                <td className="px-6 py-4 text-slate-600">{inst.location || "N/A"}</td>
                <td className="px-6 py-4 text-slate-600">{inst.panel_rated_watts || 0} W</td>
                <td className="px-6 py-4 text-slate-600">{inst.battery_capacity_ah || 0} Ah</td>
              </tr>
            ))}
            {installations.length === 0 && !loading && (
              <tr><td colSpan={5} className="p-12 text-center text-slate-500">No installations registered yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
