import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

export default function Messages() {
  const { userId } = useParams();
  const { user } = useAuth();
  const [convos, setConvos] = useState<any[]>([]);
  const [thread, setThread] = useState<{ user: { id: string; name: string }; messages: any[] } | null>(null);
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const loadConvos = useCallback(() => { api("/messages/conversations").then(setConvos).catch(() => {}); }, []);
  const loadThread = useCallback(() => {
    if (!userId) { setThread(null); return; }
    api(`/messages/${userId}`).then(setThread).catch((e) => setErr(e.message));
  }, [userId]);

  useEffect(() => { loadConvos(); loadThread(); const t = setInterval(() => { loadConvos(); loadThread(); }, 5000); return () => clearInterval(t); }, [loadConvos, loadThread]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [thread?.messages.length]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !userId) return;
    setErr("");
    try { await api("/messages", { body: { toUserId: userId, body } }); setBody(""); loadThread(); loadConvos(); } catch (e: any) { setErr(e.message); }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-4 px-4 py-8 md:grid-cols-[280px_1fr]">
      <aside className={`panel h-fit ${userId ? "hidden md:block" : ""}`}>
        <h1 className="text-xl font-bold">Messages</h1>
        {convos.length === 0 && <p className="mt-3 text-sm text-ink/60">No conversations yet. Open a booking and choose Message to start one.</p>}
        <ul className="mt-3 divide-y divide-ink/10">
          {convos.map((c) => (
            <li key={c.user.id}>
              <Link to={`/messages/${c.user.id}`} className={`block py-3 ${userId === c.user.id ? "font-semibold" : ""}`}>
                <span className="flex items-center justify-between"><span>{c.user.name}</span>{c.unread > 0 && <span className="rounded-full bg-sun px-1.5 text-xs font-bold">{c.unread}</span>}</span>
                <span className="block truncate text-sm font-normal text-ink/60">{c.last.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </aside>

      <section className={`panel flex h-[70vh] flex-col ${userId ? "" : "hidden md:flex"}`}>
        {!userId && <p className="m-auto text-ink/60">Select a conversation.</p>}
        {userId && (
          <>
            <div className="flex items-center justify-between border-b border-ink/10 pb-3">
              <h2 className="text-lg font-bold">{thread?.user.name ?? "…"}</h2>
              <Link to="/messages" className="text-sm text-brand-700 underline md:hidden">All messages</Link>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto py-3" aria-live="polite">
              {thread?.messages.length === 0 && <p className="text-sm text-ink/60">Say hello. Please don't share payment details in chat.</p>}
              {thread?.messages.map((m) => (
                <div key={m.id} className={`flex ${m.senderId === user?.id ? "justify-end" : ""}`}>
                  <p className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.senderId === user?.id ? "bg-brand-700 text-white" : "bg-brand-50"}`}>{m.body}</p>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
            <form onSubmit={send} className="flex gap-2 border-t border-ink/10 pt-3">
              <label className="sr-only" htmlFor="msg">Message</label>
              <input id="msg" className="input" placeholder="Write a message" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} />
              <button className="btn-primary">Send</button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
