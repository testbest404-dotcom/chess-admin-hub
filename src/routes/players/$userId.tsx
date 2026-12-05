import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ConfirmRemoval } from "@/components/admin/ConfirmRemoval";
import { PageError } from "@/components/admin/PageError";
import { AdminShell } from "@/components/admin/AdminShell";
import { PlanBadge } from "@/components/admin/PlanBadge";
import { PlayerEditDialog, type PlayerEdit } from "@/components/admin/PlayerEditDialog";
import { Button } from "@/components/ui/button";
import type { Row } from "@/lib/admin-tables";
import { deleteRow, getPlayer, insertRow, updateRow } from "@/lib/admin.functions";
import { ANY } from "@/lib/player-filters";

const playerQuery = (userId: string) =>
  queryOptions({ queryKey: ["player", userId], queryFn: () => getPlayer({ data: { userId } }) });

export const Route = createFileRoute("/players/$userId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(playerQuery(params.userId)),
  head: ({ loaderData }) => {
    const p = loaderData?.profile;
    const title = `${p ? String(p["display_name"] || p["username"] || "Player") : "Player"} · Chess Admin`;
    return {
      meta: [
        { title },
        { name: "description", content: "Player details and activity." },
        { property: "og:title", content: title },
        { property: "og:description", content: "Player details and activity." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: PlayerPage,
  errorComponent: () => <PageError title="Couldn't load this player" />,
  notFoundComponent: () => (
    <div className="p-10"><p>That player doesn't exist.</p><Link to="/players" search={{ page: 1, q: "", plan: ANY, status: ANY }} className="text-primary underline">Back to players</Link></div>
  ),
});

const fmt = (v: unknown) => (v ? new Date(String(v)).toLocaleString() : "—");

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between gap-2 border-b py-3">
        <h2 className="font-medium">{title}</h2>{action}
      </div>
      {children}
    </section>
  );
}

function KV({ row, skip = [] }: { row: Row | null; skip?: string[] }) {
  if (!row) return <p className="px-5 py-4 text-sm text-muted-foreground">Nothing saved yet.</p>;
  return (
    <dl className="divide-y text-sm">
      {Object.entries(row).filter(([k]) => !skip.includes(k)).map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 px-5 py-2">
          <dt className="truncate font-mono text-xs text-muted-foreground">{k}</dt>
          <dd className="max-w-[16rem] break-words text-right">
            {typeof v === "boolean" ? (v ? "on" : "off") : k.endsWith("_at") || k.endsWith("_end") ? fmt(v) : typeof v === "object" ? JSON.stringify(v) : String(v ?? "—")}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border bg-card p-5">
      <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <div className="mt-2 text-2xl font-semibold tabular-nums">{children}</div>
    </div>
  );
}

function PlayerPage() {
  const { userId } = Route.useParams();
  const { data } = useSuspenseQuery(playerQuery(userId));
  const qc = useQueryClient();
  const upd = useServerFn(updateRow);
  const ins = useServerFn(insertRow);
  const del = useServerFn(deleteRow);
  const removeMsg = useMutation({
    mutationFn: (id: string) => del({ data: { table: "messages", key: id } }),
    onSuccess: async () => {
      toast.success("Message removed");
      setMessageToRemove(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["player", userId] }),
        qc.invalidateQueries({ queryKey: ["messages-admin"] }),
        qc.invalidateQueries({ queryKey: ["overview"] }),
      ]);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't remove message"),
  });
  const [editing, setEditing] = useState(false);
  const [messageToRemove, setMessageToRemove] = useState<string | null>(null);
  const p = data.profile;

  const save = useMutation({
    mutationFn: async (v: PlayerEdit) => {
      await upd({ data: { table: "profiles", key: userId, values: v.profile } });
      await (data.subscription
        ? upd({ data: { table: "subscriptions", key: userId, values: v.subscription } })
        : ins({ data: { table: "subscriptions", values: { ...v.subscription, user_id: userId } } }));
      await (data.wallet
        ? upd({ data: { table: "token_wallets", key: userId, values: v.wallet } })
        : ins({ data: { table: "token_wallets", values: { ...v.wallet, user_id: userId } } }));
    },
    onSuccess: async () => {
      toast.success("Saved");
      setEditing(false);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["player", userId] }),
        qc.invalidateQueries({ queryKey: ["players"] }),
        qc.invalidateQueries({ queryKey: ["overview"] }),
        qc.invalidateQueries({ queryKey: ["rows"] }),
      ]);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  const spent = data.ledger.filter((l) => Number(l["delta"]) < 0).reduce((s, l) => s - Number(l["delta"]), 0);
  const earned = data.ledger.filter((l) => Number(l["delta"]) > 0).reduce((s, l) => s + Number(l["delta"]), 0);
  const unread = data.messages.filter((m) => !m["read"]).length;

  return (
    <AdminShell>
      <Link to="/players" search={{ page: 1, q: "", plan: ANY, status: ANY }} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All players
      </Link>

      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 sm:flex">
        <span className="size-14 shrink-0 rounded-full" style={{ backgroundColor: String(p["avatar_color"]) }} aria-hidden />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-3xl font-semibold tracking-tight">{String(p["display_name"] || p["username"] || "Unnamed")}</h1>
          <p className="truncate text-muted-foreground">@{String(p["username"])} · {String(p["email"] || "No email")}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{userId}</p>
        </div>
        <Button variant="secondary" onClick={() => setEditing(true)} className="col-span-2"><Pencil className="size-4" /> Edit player</Button>
      </div>
      {p["bio"] ? <p className="mt-4 max-w-2xl text-sm">{String(p["bio"])}</p> : null}

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Plan"><PlanBadge plan={data.subscription ? String(data.subscription["plan"]) : null} /></Stat>
        <Stat label="Token balance">{data.wallet ? String(data.wallet["balance"]) : "—"}</Stat>
        <Stat label="Tokens earned / spent">{earned} / {spent}</Stat>
        <Stat label="Joined"><span className="text-base">{new Date(String(p["joined_at"])).toLocaleDateString()}</span></Stat>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Section title="Subscription">
          <KV row={data.subscription} skip={["user_id"]} />
        </Section>
        <Section title="Wallet"><KV row={data.wallet} skip={["user_id"]} /></Section>
      </div>

      <div className="mt-6">
        <Section title={`Token activity (${data.ledger.length})`}>
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-2 font-normal">When</th><th className="px-5 py-2 font-normal">Source</th>
                  <th className="px-5 py-2 text-right font-normal">Change</th><th className="px-5 py-2 text-right font-normal">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.ledger.map((l) => {
                  const d = Number(l["delta"]);
                  return (
                    <tr key={String(l["id"])}>
                      <td className="whitespace-nowrap px-5 py-2 font-mono text-xs">{fmt(l["created_at"])}</td>
                      <td className="px-5 py-2">{String(l["source"]).replace("_", " ")}</td>
                      <td className={`px-5 py-2 text-right font-mono tabular-nums ${d < 0 ? "text-destructive" : "text-chart-2"}`}>{d > 0 ? "+" : ""}{d}</td>
                      <td className="px-5 py-2 text-right font-mono tabular-nums">{String(l["balance_after"])}</td>
                    </tr>
                  );
                })}
                {data.ledger.length === 0 && <tr><td colSpan={4} className="px-5 py-6 text-center text-muted-foreground">No token activity.</td></tr>}
              </tbody>
            </table>
          </div>
        </Section>
      </div>

      <div className="mt-6">
        <Section title={`Messages (${data.messages.length}, ${unread} unread)`}>
          <ul className="max-h-96 divide-y overflow-y-auto">
            {data.messages.map((m) => (
              <li key={String(m["id"])} className="px-5 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 break-words font-medium">
                    {!m["read"] && <span className="mr-2 inline-block size-2 rounded-full bg-primary align-middle" aria-label="Unread" />}
                    {String(m["title"] || "(no title)")}
                  </p>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{fmt(m["created_at"])}</span>
                    <Button
                      size="icon" variant="ghost" className="size-7 text-muted-foreground hover:text-destructive"
                      title="Remove message" aria-label="Remove message" disabled={removeMsg.isPending}
                      onClick={() => setMessageToRemove(String(m["id"]))}
                    ><Trash2 className="size-4" /></Button>
                  </div>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                  <span className="mr-2 rounded border px-1.5 font-mono text-[11px]">{String(m["type"])}</span>{String(m["body"])}
                </p>
              </li>
            ))}
            {data.messages.length === 0 && <li className="px-5 py-6 text-center text-sm text-muted-foreground">No messages.</li>}
          </ul>
        </Section>
      </div>

      <ConfirmRemoval open={messageToRemove !== null} title="Remove this message?" description="This permanently removes the message from this player’s inbox. This cannot be undone." pending={removeMsg.isPending} onCancel={() => setMessageToRemove(null)} onConfirm={() => { if (messageToRemove) removeMsg.mutate(messageToRemove); }} />
      {editing && (
        <PlayerEditDialog
          profile={p}
          subscription={data.subscription}
          wallet={data.wallet}
          saving={save.isPending}
          onClose={() => setEditing(false)}
          onSave={(v) => save.mutate(v)}
        />
      )}
    </AdminShell>
  );
}
