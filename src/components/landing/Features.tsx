import { motion } from "framer-motion";
import { Brain, Code2, Feather, Gauge, Lock, MessagesSquare } from "lucide-react";

const FEATURES = [
  { icon: Brain, title: "Deep reasoning", body: "Step-by-step explanations for science, math, business, and learning." },
  { icon: Code2, title: "Code that ships", body: "Generate, debug, and review code with syntax-highlighted output." },
  { icon: MessagesSquare, title: "Persistent memory", body: "Conversations are saved, searchable, and resumable from any device." },
  { icon: Gauge, title: "Streaming responses", body: "Tokens render the moment they're generated — no waiting screens." },
  { icon: Feather, title: "Beautiful by default", body: "A premium Noir & Gold interface designed to disappear into your work." },
  { icon: Lock, title: "Secure & private", body: "Per-user row-level security. Your conversations are yours alone." },
];

export function Features() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <div className="text-center">
        <h2 className="font-display text-4xl sm:text-5xl">Crafted for thinkers,<br/><span className="text-gold-gradient italic">builders, and curious minds.</span></h2>
      </div>
      <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.05 }}
            className="glass rounded-2xl p-6 hover:shadow-gold transition"
          >
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-gold-gradient shadow-gold">
              <f.icon className="h-5 w-5 text-primary-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-medium">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
