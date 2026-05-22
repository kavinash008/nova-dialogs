import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar } from "@/components/nav/TopBar";
import { Footer } from "@/components/landing/Footer";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About — Nova AI" },
      { name: "description", content: "Nova AI is a premium AI assistant built for clarity, accuracy, and craft." },
      { property: "og:title", content: "About — Nova AI" },
      { property: "og:description", content: "Premium AI assistant built for clarity, accuracy, and craft." },
    ],
  }),
});

function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar />
      <main className="mx-auto max-w-3xl px-6 py-24">
        <h1 className="font-display text-5xl sm:text-6xl">About <span className="text-gold-gradient italic">Nova AI</span></h1>
        <div className="mt-8 space-y-6 text-muted-foreground leading-relaxed">
          <p>Nova AI is a premium chat assistant. We believe AI should feel calm, confident, and considered — never noisy.</p>
          <p>Under the hood, Nova AI is powered by next-generation reasoning models routed through a secure gateway. Conversations are scoped to your account with row-level security; your data is yours.</p>
          <p>Ask anything: general knowledge, programming, science, business, writing, learning, daily life. Nova will think with you, not at you.</p>
        </div>
        <Link to="/signup" className="mt-12 inline-flex rounded-full bg-gold-gradient px-6 py-3 text-primary-foreground font-medium shadow-gold">
          Try it now
        </Link>
      </main>
      <Footer />
    </div>
  );
}
