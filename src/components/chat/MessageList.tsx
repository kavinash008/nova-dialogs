import { useEffect, useRef, useState } from "react";
import { Copy, RefreshCw, Sparkles, User as UserIcon, Check } from "lucide-react";
import { Markdown } from "./Markdown";
import { TypingDots } from "./TypingDots";
import { motion } from "framer-motion";

export type ChatMessage = { id: string; role: "user" | "assistant"; content: string };

export function MessageList({
  messages,
  streaming,
  onRegenerate,
}: {
  messages: ChatMessage[];
  streaming: boolean;
  onRegenerate?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  return (
    <div ref={ref} className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
        {messages.map((m, i) => (
          <MessageBubble
            key={m.id}
            message={m}
            isLast={i === messages.length - 1}
            streaming={streaming && i === messages.length - 1 && m.role === "assistant"}
            onRegenerate={onRegenerate}
          />
        ))}
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  isLast,
  streaming,
  onRegenerate,
}: {
  message: ChatMessage;
  isLast: boolean;
  streaming: boolean;
  onRegenerate?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const copy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex gap-4 group"
    >
      <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${isUser ? "bg-muted" : "bg-gold-gradient shadow-gold"}`}>
        {isUser ? <UserIcon className="h-4 w-4" /> : <Sparkles className="h-4 w-4 text-primary-foreground" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-muted-foreground mb-1">{isUser ? "You" : "Nova AI"}</div>
        {isUser ? (
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        ) : message.content ? (
          <Markdown>{message.content}</Markdown>
        ) : streaming ? (
          <TypingDots />
        ) : null}
        {!isUser && !streaming && message.content && (
          <div className="mt-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
            <button onClick={copy} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground" aria-label="Copy">
              {copied ? <Check className="h-3.5 w-3.5 text-gold" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            {isLast && onRegenerate && (
              <button onClick={onRegenerate} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground" aria-label="Regenerate">
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
