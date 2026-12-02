import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { AdminShell } from "./AdminShell";
import { Button } from "@/components/ui/button";

export function PageError({ title }: { title: string }) {
  const router = useRouter();
  const boundary = useQueryErrorResetBoundary();
  return (
    <AdminShell>
      <div className="py-12">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted-foreground" role="alert">Your data hasn’t changed. Please try again.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => { boundary.reset(); void router.invalidate(); }}><RefreshCw className="size-4" /> Try again</Button>
          <Button asChild variant="outline"><Link to="/">Overview</Link></Button>
        </div>
      </div>
    </AdminShell>
  );
}