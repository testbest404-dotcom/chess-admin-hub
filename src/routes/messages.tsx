import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Mail, MailOpen, Search, Send, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { bulkMessageAction, countRecipients, listMessages, listPlayers, sendMessages } from "@/lib/admin.functions";
import { PAGE_SIZE } from "@/lib/admin-tables";
import { recipientHint, recipientTotal, sendButtonLabel } from "@/lib/message-audience";
import { fillTemplate, MESSAGE_TEMPLATES, PLACEHOLDERS, type MessageType } from "@/lib/message-templates";

const msgsQuery = (page: number, q: string, type: string, read: string) =>
  queryOptions({
    queryKey: ["messages-admin", page, q, type, read],
    queryFn: () => listMessages({ data: { page, q, type, read } }),
    placeholderData: keepPreviousData,
  });

export const Route = createFileRoute("/messages")({
  validateSearch: (s: Record<string, unknown>) => ({
    page: Math.max(1, Number(s["page"]) || 1),
    q: typeof s["q"] === "string" ? s["q"] : "",
    type: typeof s["type"] === "string" ? s["type"] : "",
    read: typeof s["read"] === "string" ? s["read"] : "",
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(msgsQuery(deps.page, deps.q, deps.type, deps.read)),
  head: () => ({ meta: [{ title: "Messages · Chess Admin" }, { name: "robots", content: "noindex" }] }),
  component: MessagesPage,
  errorComponent: () => <p className="p-10 text-destructive">Couldn't load messages.</p>,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

const TYPES: MessageType[] = ["info", "success", "warning", "system"];
const PLANS = ["Basic", "Gold", "Platinum", "Diamond"] as const;
const typeCls: Record<string, string> = {
  info: "border-sky-500/40 text-sky-400", success: "border-emerald-500/40 text-emerald-400",
  warning: "border-amber-500/40 text-amber-400", system: "border-violet-500/40 text-violet-400",
};
type Picked = { user_id: string; name: string };

function Composer({ onSent }: { onSent: () => void }) {
  const [audience, setAudience] = useState<"selected" | "all" | "plan">("selected");
  const [plan, setPlan] = useState<(typeof PLANS)[number]>("Gold");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [find, setFind] = useState("");
  const [type, setType] = useState<MessageType>("info");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const players = useServerFn(listPlayers);
  const { data: found } = useQuery({
    queryKey: ["player-pick", find],
    queryFn: () => players({ data: { page: 1, q: find } }),
    enabled: audience === "selected",
    placeholderData: keepPreviousData,
  });
  const send = useServerFn(sendMessages);
  const count = useServerFn(countRecipients);
  const { data: reach } = useQuery({
    queryKey: ["recipient-count", audience, plan],
    queryFn: () => count({ data: { audience, plan } }),
    enabled: audience !== "selected",
    placeholderData: keepPreviousData,
  });
  const reachCount = recipientTotal(audience, picked.length, reach?.count ?? null);
  const m = useMutation({
    mutationFn: () => send({ data: { audience, plan, userIds: picked.map((p) => p.user_id), type, title, body } }),
    onSuccess: (r) => {
      toast.success(r.sent ? `Sent to ${r.sent} player${r.sent === 1 ? "" : "s"}` : "No players matched");
      if (r.sent) { setTitle(""); setBody(""); setPicked([]); onSent(); }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Send failed"),
  });
  const toggle = (p: Picked) =>
    setPicked((cur) => (cur.some((c) => c.user_id === p.user_id) ? cur.filter((c) => c.user_id !== p.user_id) : [...cur, p]));
  const preview = { name: picked[0]?.name ?? "Alex", username: "alex", plan: audience === "plan" ? plan : "Gold" };
  const canSend = title.trim() && body.trim() && (audience !== "selected" || picked.length > 0);

  return (
    <section className="mt-6 grid gap-6 rounded-lg border bg-card p-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div>
        <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Templates</p>
        <div className="space-y-1">
          {MESSAGE_TEMPLATES.map((t) => (
            <button key={t.id} type="button"
              onClick={() => { setType(t.type); setTitle(t.title); setBody(t.body); }}
              className="w-full rounded-md border border-transparent px-3 py-2 text-left text-sm hover:border-border hover:bg-muted">
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium">{t.name}</span>
                <span className={`rounded border px-1.5 font-mono text-[10px] ${typeCls[t.type]}`}>{t.type}</span>
              </span>
              <span className="block truncate text-xs text-muted-foreground">{t.title}</span>
            </button>
          ))}
        </div>
      </div>

      <form className="min-w-0 space-y-4" onSubmit={(e) => { e.preventDefault(); if (canSend) m.mutate(); }}>
        <div>
          <Label className="mb-1.5 block">Send to</Label>
          <div className="flex flex-wrap gap-2">
            {([["selected", "Chosen players"], ["all", "All players"], ["plan", "Players on a plan"]] as const).map(([v, l]) => (
              <Button key={v} type="button" size="sm" variant={audience === v ? "default" : "outline"} onClick={() => setAudience(v)}>{l}</Button>
            ))}
            {audience === "plan" && (
              <select aria-label="Plan" value={plan} onChange={(e) => setPlan(e.target.value as typeof plan)}
                className="h-8 rounded-md border border-input bg-background px-2 text-sm">
                {PLANS.map((p) => <option key={p}>{p}</option>)}
              </select>
            )}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {recipientHint(audience, picked.length, reachCount)}
          </p>
        </div>

        {audience === "selected" && (
          <div className="space-y-2">
            {picked.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {picked.map((p) => (
                  <span key={p.user_id} className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs text-primary">
                    {p.name}
                    <button type="button" aria-label={`Remove ${p.name}`} onClick={() => toggle(p)}><X className="size-3" /></button>
                  </span>
                ))}
              </div>
            )}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find players by name, username or email…" className="pl-9" aria-label="Find players" />
            </div>
            <div className="max-h-48 overflow-y-auto rounded-md border">
              {(found?.players ?? []).map((p) => {
                const name = p.display_name || p.username || p.email || "Unnamed";
                const on = picked.some((c) => c.user_id === p.user_id);
                return (
                  <button key={p.user_id} type="button" onClick={() => toggle({ user_id: p.user_id, name })}
                    className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-muted">
                    <span className="size-6 shrink-0 rounded-full" style={{ backgroundColor: p.avatar_color }} />
                    <span className="min-w-0"><span className="block truncate">{name}</span><span className="block truncate text-xs text-muted-foreground">{p.email}{p.plan ? ` · ${p.plan}` : ""}</span></span>
                    {on ? <Check className="size-4 text-primary" /> : <span className="size-4" />}
                  </button>
                );
              })}
              {found && found.players.length === 0 && <p className="p-3 text-sm text-muted-foreground">No players found.</p>}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <Label htmlFor="m-type">Type</Label>
            <select id="m-type" value={type} onChange={(e) => setType(e.target.value as MessageType)}
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-title">Title</Label>
            <Input id="m-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="m-body">Message</Label>
          <Textarea id="m-body" value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={5000} />
          <p className="text-xs text-muted-foreground">
            Personalise with {PLACEHOLDERS.map((p) => (
              <button key={p} type="button" className="mx-0.5 rounded bg-muted px-1 font-mono" onClick={() => setBody((b) => b + p)}>{p}</button>
            ))}
          </p>
        </div>
        {(title || body) && (
          <div className="rounded-md border border-dashed p-3 text-sm">
            <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Preview for {preview.name}</p>
            <p className="font-medium">{fillTemplate(title, preview)}</p>
            <p className="whitespace-pre-wrap text-muted-foreground">{fillTemplate(body, preview)}</p>
          </div>
        )}
        <Button type="submit" disabled={!canSend || m.isPending}>
          <Send className="size-4" />
          {sendButtonLabel(audience, plan, picked.length, reachCount, m.isPending)}
        </Button>
      </form>
    </section>
  );
}

function MessagesPage() {
  const { page, q, type, read } = Route.useSearch();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const { data } = useQuery(msgsQuery(page, q, type, read));
  const [search, setSearch] = useState(q);
  const [sel, setSel] = useState<string[]>([]);
  const act = useServerFn(bulkMessageAction);
  const refresh = () => qc.invalidateQueries({ queryKey: ["messages-admin"] });
  const bulk = useMutation({
    mutationFn: (action: "delete" | "read" | "unread") => act({ data: { ids: sel, action } }),
    onSuccess: async (_r, action) => { toast.success(action === "delete" ? "Deleted" : "Updated"); setSel([]); await refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Action failed"),
  });
  const msgs = data?.messages ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allOn = msgs.length > 0 && msgs.every((m) => sel.includes(m.id));
  const setFilter = (patch: Partial<{ type: string; read: string }>) => { setSel([]); void navigate({ search: (p) => ({ ...p, ...patch, page: 1 }) }); };

  return (
    <AdminShell>
      <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Players · messages</p>
      <h1 className="text-3xl font-semibold tracking-tight">Messages</h1>
      <p className="mt-1 text-muted-foreground">Send notices to one, many or all players, and manage what's been sent.</p>

      <Composer onSent={() => void refresh()} />

      <h2 className="mt-10 text-xl font-semibold">Sent messages <span className="text-sm font-normal text-muted-foreground">({total})</span></h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setSel([]); void navigate({ search: (p) => ({ ...p, q: search, page: 1 }) }); }}>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Player name, title or text…" aria-label="Search messages" className="w-64" />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
        <select aria-label="Filter by type" value={type} onChange={(e) => setFilter({ type: e.target.value })} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          <option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Filter by status" value={read} onChange={(e) => setFilter({ read: e.target.value })} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          <option value="">Read & unread</option><option value="unread">Unread</option><option value="read">Read</option>
        </select>
      </div>

      {sel.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
          <span>{sel.length} selected</span>
          <Button size="sm" variant="outline" onClick={() => bulk.mutate("read")}><MailOpen className="size-4" /> Mark read</Button>
          <Button size="sm" variant="outline" onClick={() => bulk.mutate("unread")}><Mail className="size-4" /> Mark unread</Button>
          <Button size="sm" variant="destructive" onClick={() => { if (confirm(`Delete ${sel.length} message(s)? This can't be undone.`)) bulk.mutate("delete"); }}><Trash2 className="size-4" /> Delete</Button>
        </div>
      )}
      {data?.error && <p className="mt-4 text-destructive">{data.error}</p>}

      <div className="mt-3 overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="w-10 px-4 py-2.5"><Checkbox aria-label="Select all" checked={allOn} onCheckedChange={(v) => setSel(v ? msgs.map((m) => m.id) : [])} /></th>
              <th className="px-4 py-2.5 font-mono font-normal">Player</th>
              <th className="px-4 py-2.5 font-mono font-normal">Message</th>
              <th className="px-4 py-2.5 font-mono font-normal">Type</th>
              <th className="px-4 py-2.5 font-mono font-normal">Status</th>
              <th className="px-4 py-2.5 font-mono font-normal">Sent</th>
            </tr>
          </thead>
          <tbody>
            {msgs.map((m) => (
              <tr key={m.id} className="border-b align-top last:border-0">
                <td className="px-4 py-3"><Checkbox aria-label={`Select message to ${m.player_name}`} checked={sel.includes(m.id)} onCheckedChange={(v) => setSel((s) => (v ? [...s, m.id] : s.filter((x) => x !== m.id)))} /></td>
                <td className="px-4 py-3">
                  <Link to="/players/$userId" params={{ userId: m.user_id }} className="flex items-center gap-2 hover:underline">
                    <span className="size-6 shrink-0 rounded-full" style={{ backgroundColor: m.avatar_color }} />
                    <span className="min-w-0"><span className="block whitespace-nowrap font-medium">{m.player_name}</span>{m.player_username && <span className="block text-xs text-muted-foreground">@{m.player_username}</span>}</span>
                  </Link>
                </td>
                <td className="max-w-md px-4 py-3"><p className="font-medium">{m.title}</p><p className="line-clamp-2 text-muted-foreground">{m.body}</p></td>
                <td className="px-4 py-3"><span className={`rounded border px-1.5 py-0.5 font-mono text-xs ${typeCls[m.type] ?? ""}`}>{m.type}</span></td>
                <td className="px-4 py-3">{m.read ? <span className="text-muted-foreground">Read</span> : <span className="text-primary">Unread</span>}</td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{new Date(m.created_at).toLocaleString()}</td>
              </tr>
            ))}
            {msgs.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No messages match.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>Page {page} of {pages}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { setSel([]); void navigate({ search: (p) => ({ ...p, page: page - 1 }) }); }}>Previous</Button>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => { setSel([]); void navigate({ search: (p) => ({ ...p, page: page + 1 }) }); }}>Next</Button>
        </div>
      </div>
    </AdminShell>
  );
}
