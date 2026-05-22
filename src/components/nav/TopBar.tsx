import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

export function TopBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/40 backdrop-blur-xl bg-background/60">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gold-gradient shadow-gold">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display text-2xl tracking-tight">Nova<span className="text-gold">AI</span></span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link to="/about" className="text-muted-foreground hover:text-foreground transition">About</Link>
          <Link to="/login" className="text-muted-foreground hover:text-foreground transition">Sign in</Link>
          <Link
            to="/signup"
            className="rounded-full bg-gold-gradient px-4 py-1.5 text-primary-foreground font-medium shadow-gold hover:opacity-90 transition"
          >
            Start free
          </Link>
        </nav>
      </div>
    </header>
  );
}
