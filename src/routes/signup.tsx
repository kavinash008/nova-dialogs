import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Sparkles, Loader2 } from "lucide-react";

export const Route = createFileRoute("/signup")({
  component: SignupPage,
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/chat" });
  },
  head: () => ({
    meta: [
      { title: "Create account — Nova AI" },
      { name: "description", content: "Create your Nova AI account in seconds." },
    ],
  }),
});

function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
        data: { display_name: name || email.split("@")[0] },
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Welcome to Nova AI.");
    navigate({ to: "/chat" });
  };

  return (
    <div className="min-h-screen grid place-items-center bg-background text-foreground px-6">
      <div className="noir-glow absolute inset-0 -z-10" aria-hidden />
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-10">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gold-gradient shadow-gold">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display text-3xl">Nova<span className="text-gold">AI</span></span>
        </Link>
        <div className="glass rounded-2xl p-8">
          <h1 className="font-display text-3xl">Create your account</h1>
          <p className="mt-2 text-sm text-muted-foreground">Start chatting in seconds.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs text-muted-foreground">Display name</label>
              <input
                type="text" value={name} onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg bg-input border border-border/60 px-4 py-2.5 text-sm outline-none focus:border-gold transition"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Email</label>
              <input
                type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg bg-input border border-border/60 px-4 py-2.5 text-sm outline-none focus:border-gold transition"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Password</label>
              <input
                type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg bg-input border border-border/60 px-4 py-2.5 text-sm outline-none focus:border-gold transition"
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full rounded-lg bg-gold-gradient py-2.5 text-primary-foreground font-medium shadow-gold disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create account
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account? <Link to="/login" className="text-gold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
