import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getTable, type Row } from "@/lib/admin-tables";

export type PlayerEdit = {
  profile: Record<string, unknown>;
  subscription: Record<string, unknown>;
  wallet: Record<string, unknown>;
};

const opts = (table: string, col: string) => getTable(table)?.columns.find((c) => c.name === col)?.options ?? [];
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export function PlayerEditDialog({ profile, subscription, wallet, saving, onClose, onSave }: {
  profile: Row; subscription: Row | null; wallet: Row | null; saving: boolean;
  onClose: () => void; onSave: (v: PlayerEdit) => void;
}) {
  const [f, setF] = useState({
    display_name: s(profile["display_name"]), username: s(profile["username"]), email: s(profile["email"]),
    bio: s(profile["bio"]), avatar_color: s(profile["avatar_color"]) || "#888888",
    plan: s(subscription?.["plan"]) || "Basic", status: s(subscription?.["status"]) || "active",
    balance: s(wallet?.["balance"] ?? 0),
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const bal = Number(f.balance);
  const valid = f.username.trim() !== "" && Number.isInteger(bal) && bal >= 0;
  const sel = "h-9 w-full rounded-md border bg-background px-3 text-sm";

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !saving) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>Edit player</DialogTitle><DialogDescription>{s(profile["display_name"]) || s(profile["username"])}</DialogDescription></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || saving) return;
            onSave({
              profile: { display_name: f.display_name, username: f.username.trim(), email: f.email, bio: f.bio, avatar_color: f.avatar_color },
              subscription: { plan: f.plan, status: f.status },
              wallet: { balance: bal },
            });
          }}
        >
          <fieldset disabled={saving} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="pe-name">Display name</Label><Input id="pe-name" value={f.display_name} onChange={set("display_name")} /></div>
            <div className="space-y-1.5"><Label htmlFor="pe-user">Username</Label><Input id="pe-user" value={f.username} onChange={set("username")} required /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="pe-email">Email</Label><Input id="pe-email" type="email" value={f.email} onChange={set("email")} /></div>
          <div className="space-y-1.5"><Label htmlFor="pe-bio">Bio</Label><Textarea id="pe-bio" value={f.bio} onChange={set("bio")} rows={3} /></div>
          <div className="space-y-1.5">
            <Label htmlFor="pe-color">Avatar color</Label>
            <div className="flex items-center gap-2">
              <input id="pe-color" type="color" value={f.avatar_color} onChange={set("avatar_color")} className="h-9 w-12 shrink-0 rounded border bg-transparent" />
              <Input value={f.avatar_color} onChange={set("avatar_color")} aria-label="Avatar color code" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5"><Label htmlFor="pe-plan">Plan</Label>
              <select id="pe-plan" className={sel} value={f.plan} onChange={set("plan")}>{opts("subscriptions", "plan").map((o) => <option key={o}>{o}</option>)}</select></div>
            <div className="space-y-1.5"><Label htmlFor="pe-status">Status</Label>
              <select id="pe-status" className={sel} value={f.status} onChange={set("status")}>{opts("subscriptions", "status").map((o) => <option key={o}>{o}</option>)}</select></div>
            <div className="space-y-1.5"><Label htmlFor="pe-bal">Token balance</Label><Input id="pe-bal" type="number" min={0} step={1} value={f.balance} onChange={set("balance")} /></div>
          </div>
          </fieldset>
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!valid || saving}>{saving ? "Saving…" : "Save changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
