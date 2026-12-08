import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import api from "./api";

type User = {
  id: number; username: string; email: string; role: string; is_staff: boolean;
  tier: string; onboarding_completed: boolean;
  diagnosis_limit: number; diagnosis_used: number;
};

type AuthCtx = {
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  loading: boolean;
};

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchMe() {
    const token = localStorage.getItem("access");
    if (!token) { setLoading(false); return; }
    try {
      const { data } = await api.get("/api/auth/me/");
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchMe(); }, []);

  async function login(username: string, password: string) {
    const { data } = await api.post("/api/auth/token/", { username, password });
    localStorage.setItem("access", data.access);
    localStorage.setItem("refresh", data.refresh);
    await fetchMe();
  }

  function logout() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setUser(null);
    window.location.href = "/login";
  }

  return <Ctx.Provider value={{ user, login, logout, refresh: fetchMe, loading }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  return useContext(Ctx);
}

