import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMessages } from "@/lib/chat.functions";
import { Composer } from "@/components/chat/Composer";
import { MessageList, type ChatMessage } from "@/components/chat/MessageList";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const messagesQO = (conversationId: string) =>
  queryOptions({
    queryKey: ["messages", conversationId],
    queryFn: () => getMessages({ data: { conversationId } }),
  });

export const Route = createFileRoute("/_authenticated/chat/$conversationId")({
  loader: ({ params, context }) =>
    context.queryClient.ensureQueryData(messagesQO(params.conversationId)),
  component: ChatPage,
});

function ChatPage() {
  const { conversationId } = Route.useParams();
  const qc = useQueryClient();
  const fetchMessages = useServerFn(getMessages);
  const { data: initialMessages } = useSuspenseQuery(messagesQO(conversationId));

  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages as ChatMessage[]);
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Reset when switching conversations
  useEffect(() => {
    setMessages(initialMessages as ChatMessage[]);
  }, [conversationId, initialMessages]);

  // Auto-send any pending starter prompt from /chat
  useEffect(() => {
    const pending = sessionStorage.getItem(`pending:${conversationId}`);
    if (pending) {
      sessionStorage.removeItem(`pending:${conversationId}`);
      void send(pending);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const send = async (content: string) => {
    const userMsg: ChatMessage = { id: `tmp-u-${Date.now()}`, role: "user", content };
    const assistantMsg: ChatMessage = { id: `tmp-a-${Date.now()}`, role: "assistant", content: "" };
    setMessages((m) => [...m, userMsg, assistantMsg]);
    setStreaming(true);

    const { data: sess } = await supabase.auth.getSession();
    const token = sess.session?.access_token;
    if (!token) {
      toast.error("Session expired. Please sign in again.");
      setStreaming(false);
      return;
    }

    const ctl = new AbortController();
    abortRef.current = ctl;

    try {
      const resp = await fetch("/api/chat-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ conversationId, content }),
        signal: ctl.signal,
      });

      if (!resp.ok || !resp.body) {
        let msg = "Something went wrong.";
        try { const j = await resp.json(); if (j?.error) msg = j.error; } catch {}
        toast.error(msg);
        setMessages((m) => m.slice(0, -2));
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let assembled = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buf.indexOf("\n")) !== -1) {
          const line = buf.slice(0, idx).replace(/\r$/, "");
          buf = buf.slice(idx + 1);
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (typeof delta === "string") {
              assembled += delta;
              setMessages((m) => {
                const copy = m.slice();
                copy[copy.length - 1] = { ...copy[copy.length - 1], content: assembled };
                return copy;
              });
            }
          } catch {
            buf = line + "\n" + buf;
            break;
          }
        }
      }
    } catch (e) {
      if ((e as any).name !== "AbortError") {
        console.error(e);
        toast.error("Connection error.");
      }
    } finally {
      setStreaming(false);
      // Refresh server-side cached lists
      qc.invalidateQueries({ queryKey: ["conversations"] });
      // Pull authoritative messages (gets real IDs + persisted assistant content)
      try {
        const fresh = await fetchMessages({ data: { conversationId } });
        setMessages(fresh as ChatMessage[]);
        qc.setQueryData(["messages", conversationId], fresh);
      } catch {}
    }
  };

  const regenerate = async () => {
    // Drop the last assistant message, re-send the last user message
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    setMessages((m) => {
      const copy = m.slice();
      if (copy[copy.length - 1]?.role === "assistant") copy.pop();
      return copy;
    });
    await send(lastUser.content);
  };

  return (
    <>
      <MessageList messages={messages} streaming={streaming} onRegenerate={regenerate} />
      <Composer onSubmit={send} disabled={streaming} />
    </>
  );
}
