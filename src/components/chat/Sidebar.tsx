import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listConversations,
  createConversation,
  deleteConversation,
  renameConversation,
} from "@/lib/chat.functions";
import { supabase } from "@/integrations/supabase/client";
import { MessagesSquare, Plus, Search, Settings, Sparkles, Trash2, Pencil, LogOut } from "lucide-react";
import { toast } from "sonner";

export function Sidebar() {
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { conversationId?: string };
  const qc = useQueryClient();
  const listFn = useServerFn(listConversations);
  const createFn = useServerFn(createConversation);
  const delFn = useServerFn(deleteConversation);
  const renameFn = useServerFn(renameConversation);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  const { data: conversations } = useSuspenseQuery({
    queryKey: ["conversations"],
    queryFn: () => listFn(),
  });

  const create = useMutation({
    mutationFn: () => createFn({ data: {} }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ["conversations"] });
      if (c) navigate({ to: "/chat/$conversationId", params: { conversationId: c.id } });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: (_d, id) => {
      qc.invalidateQueries({ queryKey: ["conversations"] });
      if (params.conversationId === id) navigate({ to: "/chat" });
    },
  });

  const rename = useMutation({
    mutationFn: (v: { id: string; title: string }) => renameFn({ data: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["conversations"] }),
  });

  const filtered = useMemo(
    () => conversations.filter((c) => c.title.toLowerCase().includes(query.toLowerCase())),
    [conversations, query],
  );

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out.");
    navigate({ to: "/" });
  };

  return (
    <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-border/40 bg-sidebar text-sidebar-foreground">
      <div className="p-4">
        <Link to="/" className="flex items-center gap-2 mb-6">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gold-gradient shadow-gold">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display text-xl">Nova<span className="text-gold">AI</span></span>
        </Link>
        <button
          onClick={() => create.mutate()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gold-gradient text-primary-foreground py-2.5 text-sm font-medium shadow-gold hover:opacity-95 transition"
        >
          <Plus className="h-4 w-4" /> New chat
        </button>
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            className="w-full rounded-lg bg-input border border-border/60 pl-9 pr-3 py-2 text-sm outline-none focus:border-gold transition"
          />
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
        {filtered.length === 0 && (
          <p className="px-3 py-6 text-center text-xs text-muted-foreground">No conversations yet.</p>
        )}
        {filtered.map((c) => {
          const active = c.id === params.conversationId;
          const isEditing = editingId === c.id;
          return (
            <div
              key={c.id}
              className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm transition ${active ? "bg-sidebar-accent text-foreground" : "hover:bg-sidebar-accent/50 text-muted-foreground"}`}
            >
              <MessagesSquare className="h-4 w-4 shrink-0" />
              {isEditing ? (
                <input
                  autoFocus
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onBlur={() => {
                    if (editingTitle.trim()) rename.mutate({ id: c.id, title: editingTitle.trim() });
                    setEditingId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  className="flex-1 bg-transparent outline-none text-foreground"
                />
              ) : (
                <Link
                  to="/chat/$conversationId"
                  params={{ conversationId: c.id }}
                  className="flex-1 truncate"
                >
                  {c.title}
                </Link>
              )}
              {!isEditing && (
                <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5">
                  <button
                    onClick={(e) => { e.preventDefault(); setEditingId(c.id); setEditingTitle(c.title); }}
                    className="p-1 rounded hover:bg-accent" aria-label="Rename"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => { e.preventDefault(); if (confirm("Delete this conversation?")) remove.mutate(c.id); }}
                    className="p-1 rounded hover:bg-accent" aria-label="Delete"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="border-t border-border/40 p-3 flex items-center justify-between">
        <Link to="/settings" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition">
          <Settings className="h-4 w-4" /> Settings
        </Link>
        <button onClick={signOut} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </aside>
  );
}
