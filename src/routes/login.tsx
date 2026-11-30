import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/admin.functions";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in · Chess Admin" },
      { name: "description", content: "Sign in to the chess admin panel." },
      { property: "og:title", content: "Sign in · Chess Admin" },
      { property: "og:description", content: "Sign in to the chess admin panel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Login,
});

function Login() {
  const doLogin = useServerFn(login);
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    const res = await doLogin({ data: { password } }).catch(() => ({ ok: false as const }));
    setBusy(false);
    if (res.ok) await navigate({ to: "/" });
    else setError(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-6 rounded-lg border bg-card p-8">
        <div className="flex items-center gap-3">
          <span className="checker block size-9 rounded-sm border border-primary/60" aria-hidden />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Chess Admin</h1>
            <p className="text-sm text-muted-foreground">Enter the admin password</p>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
          {error && <p className="text-sm text-destructive">Incorrect password</p>}
        </div>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Checking…" : "Sign in"}</Button>
      </form>
    </div>
  );
}
