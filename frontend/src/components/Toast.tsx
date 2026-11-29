import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react";

type Kind = "success" | "error" | "info";
interface Toast { id: number; msg: string; kind: Kind }
interface Ctx { show: (msg: string, kind?: Kind) => void }

const ToastCtx = createContext<Ctx>({ show: () => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const show = useCallback((msg: string, kind: Kind = "success") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, msg, kind }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), kind === "error" ? 6000 : 3500);
  }, []);
  const value = useMemo(() => ({ show }), [show]);

  const color = { success: "bg-brand-800 text-white", error: "bg-red-700 text-white", info: "bg-ink text-white" };
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-lg px-4 py-3 text-sm shadow-lg ${color[t.kind]}`}>
            <span>{t.msg}</span>
            <button aria-label="Dismiss" className="opacity-70 hover:opacity-100" onClick={() => setItems((x) => x.filter((i) => i.id !== t.id))}>×</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
