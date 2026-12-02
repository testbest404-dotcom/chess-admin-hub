import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ColumnDef, TableDef } from "@/lib/admin-tables";

type Props = {
  table: TableDef;
  row: Record<string, unknown> | null; // null = new row
  open: boolean;
  saving: boolean;
  onOpenChange: (o: boolean) => void;
  onSave: (values: Record<string, unknown>) => void;
};

function toInput(c: ColumnDef, v: unknown): string | boolean {
  if (c.kind === "bool") return Boolean(v);
  if (v === null || v === undefined) return "";
  if (c.kind === "json") return JSON.stringify(v, null, 2);
  if (c.kind === "timestamp") return String(v).slice(0, 16);
  return String(v);
}

function fromInput(c: ColumnDef, v: string | boolean): unknown {
  if (c.kind === "bool") return Boolean(v);
  const s = String(v);
  if (s === "" && c.nullable) return null;
  if (c.kind === "int") return Number(s);
  if (c.kind === "json") return JSON.parse(s || "{}");
  if (c.kind === "timestamp") return new Date(s).toISOString();
  return s;
}

export function RowDialog({ table, row, open, saving, onOpenChange, onSave }: Props) {
  const isNew = row === null;
  const cols = table.columns.filter((c) => !(isNew && c.auto));
  const [values, setValues] = useState<Record<string, string | boolean>>(() =>
    Object.fromEntries(cols.map((c) => [c.name, toInput(c, row?.[c.name] ?? (c.kind === "json" ? {} : ""))])),
  );
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    try {
      const out: Record<string, unknown> = {};
      for (const c of cols) {
        if (c.auto || (!isNew && c.name === table.pk)) continue;
        out[c.name] = fromInput(c, values[c.name] ?? "");
      }
      setError(null);
      onSave(out);
    } catch {
      setError("One of the JSON fields isn't valid JSON.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!saving) onOpenChange(value); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isNew ? `New ${table.label.toLowerCase()} row` : `Edit ${table.label.toLowerCase()}`}</DialogTitle>
          <DialogDescription>{table.description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={saving} className="space-y-4">
          {cols.map((c) => {
            const locked = c.auto || (!isNew && c.name === table.pk);
            const v = values[c.name] ?? "";
            const set = (nv: string | boolean) => setValues((p) => ({ ...p, [c.name]: nv }));
            const id = `f-${c.name}`;
            return (
              <div key={c.name} className="space-y-1.5">
                <Label htmlFor={id} className="font-mono text-xs text-muted-foreground">{c.name}</Label>
                {c.kind === "bool" ? (
                  <div><Switch id={id} checked={Boolean(v)} onCheckedChange={set} disabled={locked} /></div>
                ) : c.kind === "enum" ? (
                  <select
                    id={id}
                    value={String(v)}
                    disabled={locked}
                    onChange={(e) => set(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {(c.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : c.kind === "longtext" || c.kind === "json" ? (
                  <Textarea id={id} value={String(v)} disabled={locked} onChange={(e) => set(e.target.value)}
                    className={c.kind === "json" ? "font-mono text-xs" : ""} rows={c.kind === "json" ? 5 : 3} />
                ) : (
                  <Input
                    id={id}
                    value={String(v)}
                    disabled={locked}
                    required={!c.nullable && c.kind !== "color"}
                    onChange={(e) => set(e.target.value)}
                    type={c.kind === "int" ? "number" : c.kind === "timestamp" ? "datetime-local" : c.kind === "date" ? "date" : c.kind === "color" ? "color" : "text"}
                    className={c.kind === "color" ? "h-9 w-20 p-1" : ""}
                  />
                )}
              </div>
            );
          })}
          </fieldset>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={saving} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
