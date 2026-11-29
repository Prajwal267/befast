import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { useAuth } from "./auth";
import { useToast } from "./components/Toast";

interface Ctx { ids: Set<string>; toggle: (providerId: string) => Promise<void>; reload: () => void }
const FavCtx = createContext<Ctx>({ ids: new Set(), toggle: async () => {}, reload: () => {} });
export const useFavorites = () => useContext(FavCtx);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const [ids, setIds] = useState<Set<string>>(new Set());

  const reload = useCallback(() => {
    if (user?.role !== "PATIENT") { setIds(new Set()); return; }
    api<{ id: string }[]>("/favorites").then((l) => setIds(new Set(l.map((p) => p.id)))).catch(() => {});
  }, [user]);
  useEffect(reload, [reload]);

  const toggle = async (providerId: string) => {
    const had = ids.has(providerId);
    const next = new Set(ids);
    if (had) next.delete(providerId); else next.add(providerId);
    setIds(next); // optimistic
    try {
      await api(`/favorites/${providerId}`, { method: had ? "DELETE" : "POST" });
      toast.show(had ? "Removed from saved" : "Saved to your list");
    } catch (e: any) {
      setIds(ids);
      toast.show(e.message, "error");
    }
  };

  return <FavCtx.Provider value={{ ids, toggle, reload }}>{children}</FavCtx.Provider>;
}
