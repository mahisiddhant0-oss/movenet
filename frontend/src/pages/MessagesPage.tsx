import {
  CheckCheck,
  LayoutDashboard,
  MessageCircle,
  Paperclip,
  Search,
  Send,
  Truck
} from "lucide-react";
import { type FormEvent, useState } from "react";

import {
  DashboardShell,
  type DashboardNavigationItem
} from "../components/layout/DashboardShell";

type WorkspaceRole = "shipper" | "agency";

const conversations = [
  { id: "C-1", name: "SwiftHaul Logistics", preview: "The truck can arrive by 10 AM.", route: "Delhi → Jaipur", unread: 2 },
  { id: "C-2", name: "Doon Valley Carriers", preview: "Capacity confirmed for the cargo.", route: "Dehradun → Chandigarh", unread: 0 },
  { id: "C-3", name: "Northstar Manufacturing", preview: "Please confirm the proposed pickup time.", route: "Gurugram → Lucknow", unread: 0 }
];

export const MessagesPage = ({ role }: { role: WorkspaceRole }) => {
  const workspacePath = `/dashboard/${role}`;
  const navigationItems: DashboardNavigationItem[] = [
    { icon: LayoutDashboard, label: "Overview", to: workspacePath }
  ];
  const [activeId, setActiveId] = useState(conversations[0]?.id ?? "");
  const [messages, setMessages] = useState([
    { fromMe: false, id: "M-1", text: "Hello, we reviewed the shipment details and have a suitable closed-body truck.", time: "4:08 PM" },
    { fromMe: true, id: "M-2", text: "Can the truck arrive at the pickup point by 10 AM?", time: "4:10 PM" },
    { fromMe: false, id: "M-3", text: "Yes, the truck can arrive by 10 AM. The driver and capacity are confirmed.", time: "4:12 PM" }
  ]);
  const [query, setQuery] = useState("");
  const activeConversation = conversations.find((conversation) => conversation.id === activeId) ?? conversations[0];

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = String(data.get("message") ?? "").trim();
    if (!text) return;
    setMessages((current) => [...current, { fromMe: true, id: `M-${Date.now()}`, text, time: "Just now" }]);
    form.reset();
  };

  return (
    <DashboardShell navigationItems={navigationItems} roleLabel={role === "shipper" ? "Shipper workspace" : "Truck agency workspace"} title="Messages">
      <section className="grid min-h-[640px] overflow-hidden rounded-2xl border border-movenet-border bg-white shadow-sm lg:grid-cols-[340px_1fr]">
        <aside className="border-b border-movenet-border lg:border-b-0 lg:border-r">
          <div className="p-4"><label className="relative"><span className="sr-only">Search conversations</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-movenet-muted" /><input className="min-h-11 w-full rounded-xl border bg-movenet-surface pl-10 pr-4 text-sm" onChange={(event) => setQuery(event.target.value)} placeholder="Search conversations…" value={query} /></label></div>
          <div className="max-h-64 overflow-y-auto lg:max-h-[570px]">{conversations.filter((conversation) => conversation.name.toLowerCase().includes(query.toLowerCase())).map((conversation) => <button className={`w-full border-t border-movenet-border p-4 text-left ${activeId === conversation.id ? "bg-movenet-mint" : "hover:bg-movenet-surface"}`} key={conversation.id} onClick={() => setActiveId(conversation.id)} type="button"><div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-movenet-forest text-white"><Truck className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-extrabold text-movenet-text">{conversation.name}</p>{conversation.unread ? <span className="flex size-5 items-center justify-center rounded-full bg-movenet-emerald text-[10px] font-bold text-white">{conversation.unread}</span> : null}</div><p className="mt-1 text-xs font-bold text-movenet-emerald">{conversation.route}</p><p className="mt-1 truncate text-xs text-movenet-muted">{conversation.preview}</p></div></div></button>)}</div>
        </aside>

        <div className="flex min-h-[500px] flex-col">
          <header className="flex items-center gap-3 border-b border-movenet-border p-4 sm:p-5"><span className="flex size-11 items-center justify-center rounded-full bg-movenet-mint text-movenet-emerald"><MessageCircle className="size-5" /></span><div><h2 className="font-extrabold text-movenet-text">{activeConversation?.name}</h2><p className="mt-0.5 text-xs text-movenet-muted">{activeConversation?.route} · Frontend preview conversation</p></div></header>
          <div className="flex-1 space-y-4 overflow-y-auto bg-movenet-surface/60 p-4 sm:p-6">{messages.map((message) => <div className={`flex ${message.fromMe ? "justify-end" : "justify-start"}`} key={message.id}><div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.fromMe ? "rounded-br-md bg-movenet-forest text-white" : "rounded-bl-md border border-movenet-border bg-white text-movenet-text"}`}><p>{message.text}</p><p className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${message.fromMe ? "text-slate-300" : "text-movenet-muted"}`}>{message.time}{message.fromMe ? <CheckCheck className="size-3" /> : null}</p></div></div>)}</div>
          <form className="flex gap-2 border-t border-movenet-border p-3 sm:p-4" onSubmit={sendMessage}><button aria-label="Attach file" className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-movenet-border text-movenet-muted" title="File uploads will be connected later" type="button"><Paperclip className="size-4" /></button><input className="min-h-11 min-w-0 flex-1 rounded-xl border px-4 text-sm" name="message" placeholder="Write a message…" required /><button aria-label="Send message" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-movenet-emerald text-white" type="submit"><Send className="size-4" /></button></form>
        </div>
      </section>
    </DashboardShell>
  );
};
