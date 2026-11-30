import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { RowDialog } from "@/components/admin/RowDialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getTable, PAGE_SIZE, type ColumnDef } from "@/lib/admin-tables";
import { deleteRow, insertRow, listRows, updateRow } from "@/lib/admin.functions";

const rowsQuery = (table: string, page: number, q: string) =>
  queryOptions({
    queryKey: ["rows", table, page, q],
    queryFn: () => listRows({ data: { table, page, q } }),
    placeholderData: keepPreviousData,
  });

export const Route = createFileRoute("/tables/$table")({
  validateSearch: (search: Record<string, unknown>) => ({
    page: Math.max(1, Number(search["page"]) || 1),
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  loaderDeps: ({ search }) => ({ page: search.page, q: search.q }),
  loader: async ({ context, params, deps }) => {
    if (!getTable(params.table)) throw notFound();
    await context.queryClient.ensureQueryData(rowsQuery(params.table, deps.page, deps.q));
  },
  head: ({ params }) => {
    const title = `${getTable(params.table)?.label ?? "Table"} · Chess Admin`;
    return {
      meta: [
        { title },
        { name: "description", content: "Browse and edit rows." },
        { property: "og:title", content: title },
        { property: "og:description", content: "Browse and edit rows." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: TablePage,
  errorComponent: () => <p className="p-10 text-destructive">Couldn't load this table.</p>,
  notFoundComponent: () => (
    <div className="p-10"><p>That table doesn't exist.</p><Link to="/" className="text-primary underline">Back to overview</Link></div>
  ),
});

function Cell({ c, v }: { c: ColumnDef; v: unknown }) {
  if (v === null || v === undefined) return <span className="text-muted-foreground/60">—</span>;
  if (c.kind === "bool")
    return <span className={v ? "text-primary" : "text-muted-foreground"}>{v ? "yes" : "no"}</span>;
  if (c.kind === "timestamp") return <span className="font-mono text-xs">{new Date(String(v)).toLocaleString()}</span>;
  if (c.kind === "color")
    return <span className="inline-flex items-center gap-2 font-mono text-xs"><span className="size-3 rounded-full" style={{ backgroundColor: String(v) }} />{String(v)}</span>;
  if (c.kind === "enum") return <span className="rounded border px-1.5 py-0.5 font-mono text-xs">{String(v)}</span>;
  if (c.kind === "json") return <span className="font-mono text-xs">{JSON.stringify(v)}</span>;
  if (c.kind === "int") return <span className="font-mono tabular-nums">{String(v)}</span>;
  const s = String(v);
  return <span className={c.name.endsWith("id") ? "font-mono text-xs" : ""}>{s.length > 60 ? s.slice(0, 60) + "…" : s}</span>;
}

function TablePage() {
  const { table: name } = Route.useParams();
  const { page, q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const table = getTable(name)!;
  const qc = useQueryClient();
  const { data } = useQuery(rowsQuery(name, page, q));
  const [search, setSearch] = useState(q);
  const [editing, setEditing] = useState<Record<string, unknown> | null | undefined>(undefined);
  const [toDelete, setToDelete] = useState<Record<string, unknown> | null>(null);

  const ins = useServerFn(insertRow);
  const upd = useServerFn(updateRow);
  const del = useServerFn(deleteRow);
  const refresh = () => Promise.all([
    qc.invalidateQueries({ queryKey: ["rows", name] }),
    qc.invalidateQueries({ queryKey: ["overview"] }),
  ]);

  const save = useMutation({
    mutationFn: (values: Record<string, unknown>) =>
      editing
        ? upd({ data: { table: name, key: editing[table.pk] as string | number, values } })
        : ins({ data: { table: name, values } }),
    onSuccess: async () => { toast.success("Saved"); setEditing(undefined); await refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });
  const remove = useMutation({
    mutationFn: (key: string | number) => del({ data: { table: name, key } }),
    onSuccess: async () => { toast.success("Deleted"); setToDelete(null); await refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Delete failed"),
  });

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AdminShell>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{table.group} · {table.name}</p>
          <h1 className="truncate text-3xl font-semibold tracking-tight">{table.label}</h1>
          <p className="mt-1 text-muted-foreground">{table.description} {total} rows.</p>
        </div>
        <Button onClick={() => setEditing(null)}><Plus className="size-4" /> Add row</Button>
      </div>

      <form
        className="mt-6 flex max-w-md gap-2"
        onSubmit={(e) => { e.preventDefault(); void navigate({ search: { page: 1, q: search } }); }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search text fields…" className="pl-9" aria-label="Search" />
        </div>
        <Button type="submit" variant="secondary">Search</Button>
      </form>

      {data?.error && <p className="mt-4 text-destructive">{data.error}</p>}

      <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              {table.columns.map((c) => (
                <th key={c.name} className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] font-normal uppercase tracking-wider text-muted-foreground">{c.name}</th>
              ))}
              <th className="sticky right-0 w-20 bg-card" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={String(r[table.pk])} className="hover:bg-accent/40">
                {table.columns.map((c) => (
                  <td key={c.name} className="whitespace-nowrap px-4 py-2.5"><Cell c={c} v={r[c.name]} /></td>
                ))}
                <td className="sticky right-0 whitespace-nowrap bg-card px-2 text-right shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.6)]">
                  <Button size="icon" variant="ghost" aria-label="Edit row" onClick={() => setEditing(r)}><Pencil className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Delete row" onClick={() => setToDelete(r)}><Trash2 className="size-4 text-destructive" /></Button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={table.columns.length + 1} className="px-4 py-10 text-center text-muted-foreground">No rows{q ? " match your search" : ""}.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>Page {page} of {pages}</span>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => void navigate({ search: (p) => ({ ...p, page: page - 1 }) })}>Previous</Button>
          <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => void navigate({ search: (p) => ({ ...p, page: page + 1 }) })}>Next</Button>
        </div>
      </div>

      {editing !== undefined && (
        <RowDialog
          key={editing ? String(editing[table.pk]) : "new"}
          table={table}
          row={editing}
          open
          saving={save.isPending}
          onOpenChange={(o) => { if (!o) setEditing(undefined); }}
          onSave={(v) => save.mutate(v)}
        />
      )}

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => { if (!o) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this row?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes <span className="font-mono">{String(toDelete?.[table.pk] ?? "")}</span> from {table.label.toLowerCase()}. It can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (toDelete) remove.mutate(toDelete[table.pk] as string | number); }}
            >Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
