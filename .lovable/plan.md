## Nova AI — Build Plan

A premium, futuristic ChatGPT-like chat app built on Lovable's native stack (TanStack Start + Lovable Cloud + Lovable AI Gateway). No external API keys required.

### Design direction — Noir & Gold
- Dark by default (#0d0d0d / #1a1a1a surfaces) with warm gold accents (#c9a84c → #f0d78c).
- Glassmorphism panels, subtle gold gradients, soft shadows, fine 1px gold borders.
- Typography: `Instrument Serif` for display headlines (hero, brand), `Inter` for UI/body.
- Framer Motion for page transitions, message stream-in, sidebar collapse, hover glow on CTAs.
- Tokens live in `src/styles.css` (oklch). No hardcoded Tailwind colors in components.

### Pages / routes
- `/` — Landing: hero ("Intelligence, refined."), feature cards, FAQ, footer, CTA → /chat.
- `/login`, `/signup` — Email + password (Lovable Cloud auth, auto-confirm enabled).
- `/_authenticated/chat` — Main chat dashboard (sidebar + conversation area).
- `/_authenticated/chat/$conversationId` — A specific conversation.
- `/_authenticated/settings` — Profile (display name, avatar initials), theme toggle, sign out.
- `/about` — About Nova AI.

Each shareable route gets unique `head()` meta. Index page replaces the placeholder.

### Core features (v1, per user selection)
1. Email/password auth (Lovable Cloud).
2. Persistent conversations + messages in Postgres.
3. Multi-conversation sidebar with search, rename, delete, "New chat".
4. Streaming AI responses via Lovable AI Gateway (default `google/gemini-3-flash-preview`).
5. Markdown rendering + syntax-highlighted code blocks (`react-markdown` + `react-syntax-highlighter`).
6. Copy message, regenerate last response.
7. Typing indicator / streaming cursor.
8. Auto-scroll, Enter to send, Shift+Enter newline.
9. Auth guard via `_authenticated` layout route.
10. Light/dark toggle (dark default).

Deferred (not in v1): voice input, file upload, image generation, pricing page.

### Data model (Lovable Cloud / Postgres)
- `profiles` (id uuid PK → auth.users, display_name text, created_at) — auto-created via trigger on signup.
- `conversations` (id uuid PK, user_id uuid → auth.users, title text, created_at, updated_at).
- `messages` (id uuid PK, conversation_id uuid → conversations on delete cascade, role text check in ('user','assistant'), content text, created_at).
- RLS enabled on all three; policies scope rows to `auth.uid()`.
- Index on `messages(conversation_id, created_at)` and `conversations(user_id, updated_at desc)`.

### Server functions / routes
- `src/lib/chat.functions.ts` (createServerFn, `requireSupabaseAuth`):
  - `listConversations`, `createConversation`, `renameConversation`, `deleteConversation`.
  - `getMessages(conversationId)`.
  - `appendMessage(conversationId, role, content)`.
- `src/routes/api/chat-stream.ts` (server route, POST): authenticates via bearer token, loads conversation history, calls Lovable AI Gateway with `stream: true`, proxies the SSE stream back to the client. Handles 429 / 402 with explicit messages. Persists the assistant message on stream completion.

### Frontend integration
- `QueryClient` in router context; `defaultPreloadStaleTime: 0`; `attachSupabaseAuth` registered in `src/start.ts`.
- Conversations list via `useSuspenseQuery` + `ensureQueryData` in the layout loader.
- Streaming consumed client-side via `fetch` + ReadableStream parsing (per AI Gateway pattern), token-by-token render by updating the last assistant message.
- Optimistic insert of the user message before stream starts; invalidate conversation list on first message of a new chat (for sidebar title).

### Auth + security
- `_authenticated` layout: synchronous context gate → redirect to `/login`.
- Child chat routes also do `supabase.auth.getUser()` in `beforeLoad` so the bearer token is hydrated before loaders run.
- All DB access through `requireSupabaseAuth` (RLS as that user). No service-role usage on the client.
- Input validation with Zod on every server function (content max length, role enum, UUIDs).
- `onAuthStateChange` listener in `__root.tsx` invalidates router + query cache on sign-in/out.

### Cloud + AI enablement
- Enable Lovable Cloud (provisions Postgres + auth + LOVABLE_API_KEY).
- No user-supplied secrets.

### Folder structure (new files)
```
src/
  routes/
    index.tsx                       # Landing (replaces placeholder)
    about.tsx
    login.tsx
    signup.tsx
    _authenticated.tsx              # Auth guard layout
    _authenticated/
      chat.tsx                      # Chat layout: sidebar + Outlet
      chat.index.tsx                # Empty-state "Start a new chat"
      chat.$conversationId.tsx      # Conversation view
      settings.tsx
    api/
      chat-stream.ts                # Streaming proxy to Lovable AI Gateway
  components/
    landing/Hero.tsx, Features.tsx, Footer.tsx
    chat/Sidebar.tsx, MessageList.tsx, MessageBubble.tsx,
         Composer.tsx, TypingDots.tsx, Markdown.tsx
    nav/TopBar.tsx, ThemeToggle.tsx
  lib/
    chat.functions.ts
    chat.server.ts                  # helpers using requireSupabaseAuth context
  hooks/
    useStreamChat.ts
  styles.css                        # Noir & Gold tokens (oklch)
```

### Dependencies to add
`framer-motion`, `react-markdown`, `remark-gfm`, `react-syntax-highlighter` + types.

### Out of scope (call out to user)
Voice input, file upload, AI image generation, pricing page — easy to add in a follow-up.

### Deliverable
A working app at `/` with landing → signup → chat with streaming, persistent multi-conversation history, search, rename/delete, copy/regenerate, and a premium Noir & Gold dark UI.
