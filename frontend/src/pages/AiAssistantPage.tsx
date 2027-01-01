import {
  Bot,
  CircleStop,
  LoaderCircle,
  Send,
  Sparkles,
  Trash2,
  UserRound
} from "lucide-react";
import { type FormEvent, useMemo, useRef, useState } from "react";

import { useAuth } from "../app/providers/AuthProvider";
import { DashboardShell, type DashboardNavigationItem } from "../components/layout/DashboardShell";
import { getApiErrorMessage } from "../lib/api";
import { sendAiMessage } from "../features/ai/aiApi";

type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
};

const navigationItems: DashboardNavigationItem[] = [
  { icon: Sparkles, label: "AI assistant", to: "/assistant" }
];

const suggestionsFor = (role?: string): string[] =>
  role === "AGENCY"
    ? [
        "Which of my availability windows are active?",
        "How should I evaluate a suitable load?",
        "Explain the bidding workflow"
      ]
    : [
        "How do I create a shipment?",
        "How should I compare received bids?",
        "Explain my booking workflow"
      ];

const newConversationId = (): string => crypto.randomUUID();

export const AiAssistantPage = () => {
  const { accessToken, user } = useAuth();
  const [conversationId, setConversationId] = useState(newConversationId);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        user?.role === "AGENCY"
          ? "Hi! I can help you understand loads, bids, availability and bookings."
          : "Hi! I can help you understand shipments, bids, freight costs and bookings."
    }
  ]);
  const messageListRef = useRef<HTMLDivElement>(null);
  const suggestions = useMemo(() => suggestionsFor(user?.role), [user?.role]);
  const roleLabel = user?.role === "AGENCY" ? "Truck agency workspace" : "Shipper workspace";

  const clearConversation = () => {
    setConversationId(newConversationId());
    setDraft("");
    setErrorMessage(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content:
          user?.role === "AGENCY"
            ? "New conversation started. Ask me about your loads, bids or availability."
            : "New conversation started. Ask me about shipments, bids or bookings."
      }
    ]);
  };

  const submitMessage = async (event?: FormEvent) => {
    event?.preventDefault();
    const message = draft.trim();

    if (!message || !accessToken || isSending) return;

    setDraft("");
    setErrorMessage(null);
    setMessages((current) => [
      ...current,
      { id: `user-${Date.now()}`, role: "user", content: message }
    ]);
    setIsSending(true);

    try {
      const result = await sendAiMessage(accessToken, message, conversationId);
      setMessages((current) => [
        ...current,
        { id: `assistant-${Date.now()}`, role: "assistant", content: result.message }
      ]);
      requestAnimationFrame(() => {
        messageListRef.current?.scrollTo({
          top: messageListRef.current.scrollHeight,
          behavior: "smooth"
        });
      });
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "The assistant is unavailable right now. Please try again.")
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <DashboardShell navigationItems={navigationItems} roleLabel={roleLabel} title="AI assistant">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="flex min-h-[680px] flex-col overflow-hidden rounded-3xl border border-movenet-border bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-movenet-border px-5 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-movenet-mint text-movenet-emerald">
                <Sparkles className="size-5" />
              </span>
              <div>
                <h2 className="font-extrabold text-movenet-forest">MoveNet AI</h2>
                <p className="text-xs text-movenet-muted">Secure logistics guidance</p>
              </div>
            </div>
            <button
              aria-label="Start a new conversation"
              className="flex size-10 items-center justify-center rounded-xl border border-movenet-border text-movenet-muted hover:bg-movenet-cloud hover:text-movenet-forest"
              onClick={clearConversation}
              title="New conversation"
              type="button"
            >
              <Trash2 className="size-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-7" ref={messageListRef}>
            {messages.map((message) => (
              <div className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`} key={message.id}>
                {message.role === "assistant" ? (
                  <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl bg-movenet-forest text-white"><Bot className="size-4" /></span>
                ) : null}
                <div className={`max-w-[min(680px,86%)] rounded-2xl px-4 py-3 text-sm leading-6 whitespace-pre-wrap ${message.role === "user" ? "rounded-br-md bg-movenet-emerald text-white" : "rounded-bl-md bg-movenet-surface text-movenet-text"}`}>
                  {message.content}
                </div>
                {message.role === "user" ? (
                  <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl bg-movenet-mint text-movenet-emerald"><UserRound className="size-4" /></span>
                ) : null}
              </div>
            ))}
            {isSending ? (
              <div className="flex items-center gap-3 text-sm text-movenet-muted" role="status">
                <span className="flex size-8 items-center justify-center rounded-xl bg-movenet-forest text-white"><Bot className="size-4" /></span>
                <span className="flex items-center gap-2 rounded-2xl bg-movenet-surface px-4 py-3"><LoaderCircle className="size-4 animate-spin" /> Thinking…</span>
              </div>
            ) : null}
          </div>

          {errorMessage ? <p className="mx-5 mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-7" role="alert">{errorMessage}</p> : null}

          <form className="border-t border-movenet-border p-4 sm:p-5" onSubmit={(event) => void submitMessage(event)}>
            <div className="flex items-end gap-3 rounded-2xl border border-movenet-border bg-movenet-surface p-2 focus-within:border-movenet-emerald">
              <label className="sr-only" htmlFor="ai-message">Ask MoveNet AI</label>
              <textarea
                className="max-h-32 min-h-11 flex-1 resize-none border-0 bg-transparent px-2 py-2 text-sm outline-none placeholder:text-movenet-muted"
                disabled={isSending}
                id="ai-message"
                maxLength={2_000}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void submitMessage();
                  }
                }}
                placeholder="Ask about shipments, bids, bookings or freight…"
                value={draft}
              />
              <button aria-label={isSending ? "Sending message" : "Send message"} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-movenet-emerald text-white hover:bg-[#d94a17] disabled:cursor-not-allowed disabled:opacity-50" disabled={!draft.trim() || isSending} type="submit">
                {isSending ? <CircleStop className="size-5" /> : <Send className="size-5" />}
              </button>
            </div>
            <p className="mt-2 px-2 text-[11px] text-movenet-muted">MoveNet AI can make mistakes. It cannot change shipments or bookings.</p>
          </form>
        </section>

        <aside className="h-fit rounded-3xl border border-movenet-border bg-white p-5 shadow-sm sm:p-6">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-movenet-emerald">Suggested questions</p>
          <div className="mt-4 space-y-2">
            {suggestions.map((suggestion) => (
              <button className="w-full rounded-xl border border-movenet-border px-3 py-3 text-left text-sm font-semibold leading-5 text-movenet-forest hover:border-movenet-emerald hover:bg-movenet-mint" key={suggestion} onClick={() => setDraft(suggestion)} type="button">
                {suggestion}
              </button>
            ))}
          </div>
          <div className="mt-6 rounded-2xl bg-movenet-surface p-4 text-xs leading-5 text-movenet-muted">
            <p className="font-extrabold text-movenet-forest">Privacy by design</p>
            <p className="mt-1">Only your authenticated role and authorized records are used. Credentials and private identity details are never sent to the model.</p>
          </div>
        </aside>
      </div>
    </DashboardShell>
  );
};
