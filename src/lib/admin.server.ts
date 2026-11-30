import { useSession } from "@tanstack/react-start/server";
import { redirect } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getTable, type TableDef } from "./admin-tables";

type AdminSession = { admin?: boolean };

export function sessionConfig() {
  return {
    password: process.env["SESSION_SECRET"]!,
    name: "admin-session",
    maxAge: 60 * 60 * 12,
    cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" },
  };
}

export function getAdminSession() {
  return useSession<AdminSession>(sessionConfig());
}

export function passwordMatches(input: string, expected: string): boolean {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session.data.admin) throw redirect({ to: "/login" });
}

export async function adminDb(): Promise<SupabaseClient> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as SupabaseClient;
}

export function requireTable(name: string): TableDef {
  const t = getTable(name);
  if (!t) throw new Error("Unknown table");
  return t;
}

/** Keep only known, editable columns. */
export function cleanValues(t: TableDef, values: Record<string, unknown>, mode: "insert" | "update") {
  const out: Record<string, unknown> = {};
  for (const c of t.columns) {
    if (!(c.name in values)) continue;
    if (c.auto && mode === "insert") continue;
    if (mode === "update" && c.name === t.pk) continue;
    out[c.name] = values[c.name];
  }
  if (mode === "update" && t.columns.some((c) => c.name === "updated_at")) {
    out["updated_at"] = new Date().toISOString();
  }
  return out;
}
