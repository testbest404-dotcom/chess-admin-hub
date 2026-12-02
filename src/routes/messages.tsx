import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Mail, MailOpen, Search, Send, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmRemoval } from "@/components/admin/ConfirmRemoval";
import { PageError } from "@/components/admin/PageError";
import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { bulkMessageAction, countRecipients, listMessages, listPlayers, sendMessages } from "@/lib/admin.functions";
import { PAGE_SIZE } from "@/lib/admin-tables";
import { canSendToRecipients, recipientHint, recipientTotal, sendButtonLabel } from "@/lib/message-audience";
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
  head: () => ({ meta: [{ title: "Messages · Chess Admin" }, { name: "description", content: "Manage player inboxes and send personalised notices." }, { property: "og:title", content: "Messages · Chess Admin" }, { property: "og:description", content: "Manage player inboxes and send personalised notices." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: MessagesPage,
  errorComponent: () => <PageError title="Couldn't load messages" />,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

const TYPES: MessageType[] = ["info", "success", "warning", "system"];
const PLANS = ["Basic", "Gold", "Platinum", "Diamond"] as const;
const typeCls: Record<string, string> = {
  info: "border-chart-3/40 text-chart-3", success: "border-chart-2/40 text-chart-2",
  warning: "border-primary/40 text-primary", system: "border-chart-4/40 text-chart-4",
};
type Picked = { user_id: string; name: string; username: string; plan: string };

function Composer({ onSent }: { onSent: () => void }) {
  const [audience, setAudience] = useState<"selected" | "all" | "plan">("selected");
  const [plan, setPlan] = useState<(typeof PLANS)[number]>("Gold");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [find, setFind] = useState("");
  const [type, setType] = useState<MessageType>("info");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const players = useServerFn(listPlayers);
  const { data: found, isFetching: finding, isError: findError } = useQuery({
    queryKey: ["player-pick", find],
    queryFn: () => players({ data: { page: 1, q: find } }),
    enabled: audience === "selected",
    placeholderData: keepPreviousData,
  });
  const send = useServerFn(sendMessages);
  const count = useServerFn(countRecipients);
  const { data: reach, isFetching: counting, isError: countError } = useQuery({
    queryKey: ["recipient-count", audience, plan],
    queryFn: () => count({ data: { audience, plan } }),
    enabled: audience !== "selected",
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
  const previewPlayer = audience === "selected" ? picked[0] : undefined;
  const preview = { name: previewPlayer?.name ?? "Alex", username: previewPlayer?.username ?? "alex", plan: audience === "plan" ? plan : previewPlayer?.plan ?? "Gold" };
  const canSend = Boolean(title.trim() && body.trim() && canSendToRecipients(reachCount, audience !== "selected" && counting, audience !== "selected" && countError));

  return (
    <section className="mt-6 grid gap-6 border-y py-6 xl:grid-cols-[240px_minmax(0,1fr)]">
      <div>
        <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Templates</p>
        <div className="grid grid-cols-2 gap-1 xl:grid-cols-1">
          {MESSAGE_TEMPLATES.map((t) => (
            <Button key={t.id} type="button" variant="ghost" disabled={m.isPending}
              onClick={() => { setType(t.type); setTitle(t.title); setBody(t.body); }}
              className={`h-auto min-w-0 w-full flex-col items-stretch gap-1 whitespace-normal border px-3 py-2 text-left text-sm ${title === t.title && body === t.body ? "border-primary/50 bg-accent" : "border-transparent"}`}>
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{t.name}</span>
                <span className={`rounded border px-1.5 font-mono text-[10px] ${typeCls[t.type]}`}>{t.type}</span>
              </span>
              <span className="block truncate text-xs text-muted-foreground">{t.title}</span>
            </Button>
          ))}
        </div>
      </div>

      <form className="min-w-0 space-y-4" onSubmit={(e) => { e.preventDefault(); if (canSend && !m.isPending) m.mutate(); }}>
        <fieldset disabled={m.isPending} className="space-y-4">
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
            {countError ? "Couldn’t count recipients. Switch audience to retry." : recipientHint(audience, picked.length, counting && audience !== "selected" ? null : reachCount)}
          </p>
        </div>

        {audience === "selected" && (
          <div className="space-y-2">
            {picked.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {picked.map((p) => (
                  <span key={p.user_id} className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs text-primary">
                    {p.name}
                    <Button type="button" variant="ghost" size="icon" className="size-6" aria-label={`Remove ${p.name}`} title={`Remove ${p.name}`} onClick={() => toggle(p)}><X className="size-3" /></Button>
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
                  <Button key={p.user_id} type="button" variant="ghost" aria-pressed={on} onClick={() => toggle({ user_id: p.user_id, name, username: p.username || name, plan: p.plan || "Basic" })}
                    className="grid h-auto w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-none border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-muted">
                    <span className="size-6 shrink-0 rounded-full" style={{ backgroundColor: p.avatar_color }} />
                    <span className="min-w-0"><span className="block truncate">{name}</span><span className="block truncate text-xs text-muted-foreground">{p.email}{p.plan ? ` · ${p.plan}` : ""}</span></span>
                    {on ? <Check className="size-4 text-primary" /> : <span className="size-4" />}
                  </Button>
                );
              })}
              {finding && <p className="p-3 text-sm text-muted-foreground" role="status">Loading players…</p>}
              {findError && <p className="p-3 text-sm text-destructive" role="alert">Couldn’t load players. Try searching again.</p>}
              {!finding && found && found.players.length === 0 && <p className="p-3 text-sm text-muted-foreground">No players found.</p>}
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
              <Button key={p} type="button" variant="secondary" size="sm" className="mx-0.5 font-mono" onClick={() => setBody((b) => b + p)}>{p}</Button>
            ))}
          </p>
        </div>
        </fieldset>
        {(title || body) && (
          <div className="rounded-md border border-dashed p-3 text-sm">
            <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Preview for {preview.name}</p>
            <p className="break-words font-medium">{fillTemplate(title, preview)}</p>
            <p className="whitespace-pre-wrap break-words text-muted-foreground">{fillTemplate(body, preview)}</p>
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
  const { data, isFetching } = useSuspenseQuery(msgsQuery(page, q, type, read));
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const act = useServerFn(bulkMessageAction);
  const refresh = () => qc.invalidateQueries({ queryKey: ["messages-admin"] });
  const bulk = useMutation({
    mutationFn: (action: "delete" | "read" | "unread") => act({ data: { ids: sel, action } }),
    onSuccess: async (_r, action) => { toast.success(action === "delete" ? "Deleted" : "Updated"); setConfirmDelete(false); setSel([]); await refresh(); },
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


      <Composer onSent={() => void refresh()} />

      <h2 className="mt-10 text-xl font-semibold">Sent messages <span className="text-sm font-normal text-muted-foreground">({total})</span></h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form className="flex w-full min-w-0 gap-2 sm:w-auto" onSubmit={(e) => { e.preventDefault(); setSel([]); void navigate({ search: (p) => ({ ...p, q: search, page: 1 }) }); }}>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Player name, title or text…" aria-label="Search messages" className="min-w-0 flex-1 sm:w-64" />
          <Button type="submit" variant="secondary" size="icon" aria-label="Search messages" title="Search messages"><Search className="size-4" /></Button>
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
          <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={() => bulk.mutate("read")}><MailOpen className="size-4" /> Mark read</Button>
          <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={() => bulk.mutate("unread")}><Mail className="size-4" /> Mark unread</Button>
          <Button size="sm" variant="destructive" disabled={bulk.isPending} onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" /> Delete</Button>
        </div>
      )}
      {data?.error && <p className="mt-4 text-destructive">{data.error}</p>}

      <div className="mt-3 overflow-x-auto rounded-lg border bg-card">
        <table aria-busy={isFetching} className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="w-10 px-4 py-2.5"><Checkbox aria-label="Select all" disabled={bulk.isPending} checked={allOn ? true : sel.length > 0 ? "indeterminate" : false} onCheckedChange={(v) => setSel(v ? msgs.map((m) => m.id) : [])} /></th>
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
                <td className="px-4 py-3"><Checkbox aria-label={`Select message to ${m.player_name}`} disabled={bulk.isPending} checked={sel.includes(m.id)} onCheckedChange={(v) => setSel((s) => (v ? [...s, m.id] : s.filter((x) => x !== m.id)))} /></td>
                <td className="px-4 py-3">
                  <Link to="/players/$userId" params={{ userId: m.user_id }} className="flex items-center gap-2 hover:underline">
                    <span className="size-6 shrink-0 rounded-full" style={{ backgroundColor: m.avatar_color }} />
                    <span className="min-w-0"><span className="block whitespace-nowrap font-medium">{m.player_name}</span>{m.player_username && <span className="block text-xs text-muted-foreground">@{m.player_username}</span>}</span>
                  </Link>
                </td>
                <td className="min-w-56 max-w-md px-4 py-3"><details><summary className="cursor-pointer break-words font-medium">{m.title || "(no title)"}</summary><p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{m.body}</p></details></td>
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
      <ConfirmRemoval open={confirmDelete} title={`Remove ${sel.length} message${sel.length === 1 ? "" : "s"}?`} description="The selected messages will be permanently removed from players’ inboxes. This cannot be undone." pending={bulk.isPending} onCancel={() => setConfirmDelete(false)} onConfirm={() => bulk.mutate("delete")} />
    </AdminShell>
  );
}
