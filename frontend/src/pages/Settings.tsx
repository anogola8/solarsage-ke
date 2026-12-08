import { useState } from "react";
import { useAuth } from "../auth";
import api from "../api";

export default function Settings() {
  const { user, logout } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirm, setConfirm] = useState("");

  async function handleExport() {
    setExporting(true);
    try {
      const { data } = await api.get("/api/auth/export/");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `solarsage-data-${user?.username}.json`;
      a.click();
    } catch {
      alert("Export failed.");
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete() {
    if (confirm !== "DELETE") {
      alert("Type DELETE in the box to confirm.");
      return;
    }
    setDeleting(true);
    try {
      await api.post("/api/auth/delete/");
      alert("Account deleted.");
      logout();
    } catch {
      alert("Delete failed.");
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your account, privacy, and billing.</p>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="font-bold text-slate-900 mb-4">Account</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-slate-500">Username</span><p className="font-medium">{user?.username}</p></div>
          <div><span className="text-slate-500">Email</span><p className="font-medium">{user?.email}</p></div>
          <div><span className="text-slate-500">Role</span><p className="font-medium capitalize">{user?.role}</p></div>
          <div><span className="text-slate-500">Tier</span><p className="font-medium capitalize">{user?.tier}</p></div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="font-bold text-slate-900 mb-1">Usage & Billing</h2>
        <p className="text-slate-500 text-sm mb-4">You're on the <strong className="capitalize">{user?.tier}</strong> plan.</p>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-medium">{user?.diagnosis_used} / {user?.diagnosis_limit} diagnoses this month</span>
        </div>
        <div className="w-full bg-slate-100 h-2 rounded-full mb-4">
          <div className="bg-brand-500 h-2 rounded-full" style={{ width: `${Math.min(100, ((user?.diagnosis_used || 0) / (user?.diagnosis_limit || 1)) * 100)}%` }}></div>
        </div>
        {user?.tier === "free" && (
          <button className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800" onClick={() => alert("Billing integration requires Stripe account setup — out of scope for this session.")}>
            Upgrade to Pro
          </button>
        )}
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="font-bold text-slate-900 mb-1">Export your data</h2>
        <p className="text-slate-500 text-sm mb-4">Download all your personal data as JSON (GDPR / POPIA compliant).</p>
        <button onClick={handleExport} disabled={exporting} className="bg-slate-100 text-slate-900 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-200 disabled:opacity-50">
          {exporting ? "Exporting..." : "Download my data"}
        </button>
      </div>

      <div className="bg-red-50 p-6 rounded-2xl border border-red-200 shadow-sm">
        <h2 className="font-bold text-red-900 mb-1">Delete account</h2>
        <p className="text-red-700 text-sm mb-4">This will permanently deactivate your account. This action cannot be undone.</p>
        <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type DELETE to confirm" className="w-full border border-red-300 rounded-lg px-3 py-2 text-sm outline-none mb-3" />
        <button onClick={handleDelete} disabled={deleting || confirm !== "DELETE"} className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">
          {deleting ? "Deleting..." : "Delete my account"}
        </button>
      </div>
    </div>
  );
}
