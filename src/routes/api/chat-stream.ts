import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const SYSTEM_PROMPT = `You are Nova AI, a thoughtful, articulate, and accurate assistant. You help with knowledge, coding, math, science, writing, business, learning, and life questions. Format code with fenced markdown blocks and language tags. Be concise unless the user asks for depth.`;

const BodySchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1).max(8000),
});

export const Route = createFileRoute("/api/chat-stream")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const SUPABASE_URL = process.env.SUPABASE_URL!;
        const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY!;
        const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;

        if (!LOVABLE_API_KEY) {
          return Response.json({ error: "AI service not configured" }, { status: 500 });
        }

        const authHeader = request.headers.get("authorization");
        if (!authHeader?.startsWith("Bearer ")) {
          return new Response("Unauthorized", { status: 401 });
        }
        const token = authHeader.slice(7);

        const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
        });

        const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
        if (claimsErr || !claims?.claims?.sub) {
          return new Response("Unauthorized", { status: 401 });
        }

        let parsed;
        try {
          parsed = BodySchema.parse(await request.json());
        } catch (e) {
          return Response.json({ error: "Invalid request" }, { status: 400 });
        }
        const { conversationId, content } = parsed;

        // Verify conversation belongs to user (RLS will also enforce)
        const { data: convo } = await supabase
          .from("conversations").select("id, title").eq("id", conversationId).maybeSingle();
        if (!convo) return new Response("Not found", { status: 404 });

        // Insert user message
        const { error: insErr } = await supabase
          .from("messages").insert({ conversation_id: conversationId, role: "user", content });
        if (insErr) return Response.json({ error: insErr.message }, { status: 500 });

        // Load full history
        const { data: history } = await supabase
          .from("messages").select("role, content")
          .eq("conversation_id", conversationId).order("created_at", { ascending: true });

        // Title the conversation from the first user message
        if ((convo.title === "New chat" || !convo.title) && history && history.length <= 1) {
          const newTitle = content.slice(0, 60).replace(/\s+/g, " ").trim();
          await supabase.from("conversations").update({ title: newTitle || "New chat", updated_at: new Date().toISOString() }).eq("id", conversationId);
        } else {
          await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
        }

        const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            stream: true,
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              ...(history ?? []).map((m) => ({ role: m.role, content: m.content })),
            ],
          }),
        });

        if (!aiRes.ok) {
          if (aiRes.status === 429) {
            return Response.json({ error: "Rate limit reached. Please try again in a moment." }, { status: 429 });
          }
          if (aiRes.status === 402) {
            return Response.json({ error: "AI credits exhausted. Add credits in workspace settings." }, { status: 402 });
          }
          const text = await aiRes.text();
          console.error("AI gateway error", aiRes.status, text);
          return Response.json({ error: "AI service error" }, { status: 500 });
        }

        // Tee stream: pass through to client, also collect full text to persist.
        let assembled = "";
        const reader = aiRes.body!.getReader();
        const decoder = new TextDecoder();
        const encoder = new TextEncoder();
        let buf = "";

        const stream = new ReadableStream({
          async pull(controller) {
            const { done, value } = await reader.read();
            if (done) {
              if (assembled.trim().length > 0) {
                await supabase.from("messages").insert({
                  conversation_id: conversationId,
                  role: "assistant",
                  content: assembled,
                });
                await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
              }
              controller.close();
              return;
            }
            const chunk = decoder.decode(value, { stream: true });
            buf += chunk;
            let idx: number;
            while ((idx = buf.indexOf("\n")) !== -1) {
              const line = buf.slice(0, idx);
              buf = buf.slice(idx + 1);
              const trimmed = line.replace(/\r$/, "");
              if (!trimmed.startsWith("data: ")) continue;
              const payload = trimmed.slice(6).trim();
              if (payload === "[DONE]") continue;
              try {
                const parsedChunk = JSON.parse(payload);
                const delta = parsedChunk.choices?.[0]?.delta?.content;
                if (typeof delta === "string") assembled += delta;
              } catch {
                // partial json — re-buffer
                buf = trimmed + "\n" + buf;
                break;
              }
            }
            controller.enqueue(encoder.encode(chunk));
          },
          cancel() {
            reader.cancel().catch(() => {});
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
          },
        });
      },
    },
  },
});
