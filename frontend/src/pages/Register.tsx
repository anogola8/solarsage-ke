import { FormEvent, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";

export default function Register() {
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/auth/register/", { username, email, password });
      nav("/login");
    } catch (e: any) {
      const data = e?.response?.data;
      setError(JSON.stringify(data || "Registration failed"));
    }
  }

  return (
    <div className="min-h-full flex items-center justify-center px-4">
      <form onSubmit={onSubmit} className="bg-white p-8 rounded-lg shadow-md w-full max-w-sm">
        <h1 className="text-2xl font-bold text-brand-700 mb-1">Register</h1>
        <p className="text-sm text-slate-500 mb-6">Create a customer account</p>
        {error && <div className="mb-4 text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded">{error}</div>}
        <label className="block text-sm mb-1">Username</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full border rounded px-3 py-2 mb-3" />
        <label className="block text-sm mb-1">Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded px-3 py-2 mb-3" />
        <label className="block text-sm mb-1">Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded px-3 py-2 mb-4" />
        <button className="w-full bg-brand-600 text-white rounded py-2 font-medium hover:bg-brand-700">Create account</button>
        <p className="text-sm text-center mt-4">
          Have an account? <Link to="/login" className="text-brand-600">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
