import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getProfile, updateProfile } from "@/lib/chat.functions";
import { useMutation, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";

const profileQO = queryOptions({
  queryKey: ["profile"],
  queryFn: () => getProfile(),
});

export const Route = createFileRoute("/_authenticated/settings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQO),
  component: SettingsPage,
  head: () => ({ meta: [{ title: "Settings — Nova AI" }] }),
});

function SettingsPage() {
  const navigate = useNavigate();
  const { data: profile } = useSuspenseQuery(profileQO);
  const updateFn = useServerFn(updateProfile);
  const [name, setName] = useState(profile?.display_name ?? "");

  useEffect(() => setName(profile?.display_name ?? ""), [profile]);

  const save = useMutation({
    mutationFn: () => updateFn({ data: { display_name: name } }),
    onSuccess: () => toast.success("Saved."),
    onError: (e: any) => toast.error(e.message),
  });

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-6 py-12">
        <Link to="/chat" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition">
          <ArrowLeft className="h-4 w-4" /> Back to chat
        </Link>
        <h1 className="mt-6 font-display text-4xl">Settings</h1>
        <div className="mt-8 glass rounded-2xl p-6">
          <h2 className="text-lg">Profile</h2>
          <div className="mt-4">
            <label className="text-xs text-muted-foreground">Display name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg bg-input border border-border/60 px-4 py-2.5 text-sm outline-none focus:border-gold transition"
            />
          </div>
          <button
            onClick={() => save.mutate()}
            disabled={save.isPending || !name.trim()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gold-gradient px-5 py-2 text-primary-foreground font-medium shadow-gold disabled:opacity-60"
          >
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save changes
          </button>
        </div>
        <div className="mt-6 glass rounded-2xl p-6">
          <h2 className="text-lg">Account</h2>
          <button
            onClick={signOut}
            className="mt-4 rounded-lg border border-border px-5 py-2 text-sm hover:bg-accent/40 transition"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
