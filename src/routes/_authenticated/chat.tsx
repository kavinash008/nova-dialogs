import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Sidebar } from "@/components/chat/Sidebar";
import { listConversations } from "@/lib/chat.functions";
import { queryOptions } from "@tanstack/react-query";

const conversationsQO = queryOptions({
  queryKey: ["conversations"],
  queryFn: () => listConversations(),
});

export const Route = createFileRoute("/_authenticated/chat")({
  loader: ({ context }) => context.queryClient.ensureQueryData(conversationsQO),
  component: ChatLayout,
  head: () => ({
    meta: [{ title: "Chat — Nova AI" }],
  }),
});

function ChatLayout() {
  return (
    <div className="flex h-screen bg-background text-foreground">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
