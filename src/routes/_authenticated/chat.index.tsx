import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createConversation } from "@/lib/chat.functions";
import { Composer } from "@/components/chat/Composer";
import { Sparkles } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/chat/")({
  component: ChatIndex,
});

const STARTERS = [
  "Explain quantum entanglement like I'm a curious 12-year-old.",
  "Write a Python script to deduplicate a CSV by email.",
  "Draft a calm but firm email asking for a pay raise.",
  "What should I learn first to become a great product designer?",
];

function ChatIndex() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const createFn = useServerFn(createConversation);
  const [pending, setPending] = useState(false);

  const create = useMutation({
    mutationFn: () => createFn({ data: {} }),
    onSuccess: (c) => qc.invalidateQueries({ queryKey: ["conversations"] }).then(() => c),
  });

  const start = async (text: string) => {
    setPending(true);
    const convo = await create.mutateAsync();
    sessionStorage.setItem(`pending:${convo!.id}`, text);
    navigate({ to: "/chat/$conversationId", params: { conversationId: convo!.id } });
  };

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-6 py-20 text-center">
          <div className="inline-grid h-14 w-14 place-items-center rounded-2xl bg-gold-gradient shadow-gold">
            <Sparkles className="h-6 w-6 text-primary-foreground" />
          </div>
          <h1 className="mt-6 font-display text-5xl">How can I help, <span className="text-gold-gradient italic">today?</span></h1>
          <p className="mt-3 text-muted-foreground">Ask anything — knowledge, code, writing, life.</p>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 text-left">
            {STARTERS.map((s) => (
              <button
                key={s}
                onClick={() => start(s)}
                className="glass rounded-xl p-4 text-sm text-muted-foreground hover:text-foreground hover:border-gold/30 transition"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Composer onSubmit={start} disabled={pending} />
    </>
  );
}
