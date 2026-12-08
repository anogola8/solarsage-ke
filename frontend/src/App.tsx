import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import Layout from "./Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Diagnose from "./pages/Diagnose";
import Result from "./pages/Result";
import Rules from "./pages/Rules";
import Graph from "./pages/Graph";
import AdminRules from "./pages/AdminRules";
import History from "./pages/History";
import Maintenance from "./pages/Maintenance";
import Installations from "./pages/Installations";
import Analytics from "./pages/Analytics";
import TechnicianWorkspace from "./pages/TechnicianWorkspace";
import Settings from "./pages/Settings";
import Onboarding from "./pages/Onboarding";

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-slate-500">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.onboarding_completed && window.location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route path="/analytics" element={<Protected><Analytics /></Protected>} />
      <Route path="/technician" element={<Protected><TechnicianWorkspace /></Protected>} />
      <Route path="/installations" element={<Protected><Installations /></Protected>} />
      <Route path="/diagnose" element={<Protected><Diagnose /></Protected>} />
      <Route path="/result/:id" element={<Protected><Result /></Protected>} />
      <Route path="/history" element={<Protected><History /></Protected>} />
      <Route path="/rules" element={<Protected><Rules /></Protected>} />
      <Route path="/graph" element={<Protected><Graph /></Protected>} />
      <Route path="/maintenance" element={<Protected><Maintenance /></Protected>} />
      <Route path="/settings" element={<Protected><Settings /></Protected>} />
      <Route path="/admin/rules" element={<Protected><AdminRules /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

