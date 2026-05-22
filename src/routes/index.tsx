import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar } from "@/components/nav/TopBar";
import { Hero } from "@/components/landing/Hero";
import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Nova AI — Intelligence, refined." },
      { name: "description", content: "A premium AI chat assistant for ideas, code, learning, and life. Beautiful, fast, and accurate." },
    ],
  }),
});

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar />
      <main>
        <Hero />
        <Features />
        <section className="mx-auto max-w-3xl px-6 py-20 text-center">
          <h2 className="font-display text-4xl sm:text-5xl">Ready when you are.</h2>
          <p className="mt-4 text-muted-foreground">Sign up in seconds. No credit card. No setup.</p>
          <Link
            to="/signup"
            className="mt-8 inline-flex rounded-full bg-gold-gradient px-7 py-3 text-primary-foreground font-medium shadow-gold"
          >
            Start chatting
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
