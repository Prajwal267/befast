import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { api, clearToken, getToken, setToken } from "./api";

export type Role = "PATIENT" | "NURSE" | "DOCTOR" | "ADMIN";
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  patient?: { address: string; city: string } | null;
  provider?: any;
}

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: Record<string, unknown>) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);
export const useAuth = () => useContext(Ctx);
export const isProvider = (u: User | null) => !!u && (u.role === "NURSE" || u.role === "DOCTOR");

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await api<User>("/me"));
    } catch {
      clearToken();
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const finish = async (r: { token: string }) => {
    setToken(r.token);
    const me = await api<User>("/me");
    setUser(me);
    return me;
  };

  const value: AuthCtx = {
    user,
    loading,
    refresh,
    login: async (email, password) => finish(await api("/auth/login", { body: { email, password } })),
    register: async (data) => finish(await api("/auth/register", { body: data })),
    logout: () => {
      clearToken();
      setUser(null);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
