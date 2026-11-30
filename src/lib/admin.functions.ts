import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { notFound } from "@tanstack/react-router";
import { PAGE_SIZE, TABLES, type Row } from "./admin-tables";
import {
  adminDb, cleanValues, getAdminSession, passwordMatches, requireAdmin, requireTable,
} from "./admin.server";

export const login = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ password: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const expected = process.env["ADMIN_PASSWORD"];
    if (!expected) throw new Error("Admin password is not configured");
    if (!passwordMatches(data.password, expected)) return { ok: false as const };
    const session = await getAdminSession();
    await session.update({ admin: true });
    return { ok: true as const };
  });

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  const session = await getAdminSession();
  await session.clear();
  return { ok: true as const };
});

export const getOverview = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = await adminDb();
  const counts = await Promise.all(
    TABLES.map(async (t) => {
      const { count, error } = await db.from(t.name).select("*", { count: "exact", head: true });
      if (error) console.error(t.name, error.message);
      return { table: t.name, count: count ?? 0 };
    }),
  );
  const { data: plans } = await db.from("subscriptions").select("plan,status");
  const { data: wallets } = await db.from("token_wallets").select("balance");
  const { data: recent } = await db
    .from("profiles").select("user_id,display_name,username,email,avatar_color,joined_at")
    .order("joined_at", { ascending: false }).limit(5);
  const planCounts: Record<string, number> = {};
  for (const p of (plans ?? []) as { plan: string; status: string }[]) {
    if (p.status === "active" || p.status === "trialing") planCounts[p.plan] = (planCounts[p.plan] ?? 0) + 1;
  }
  const tokensInCirculation = ((wallets ?? []) as { balance: number }[]).reduce((s, w) => s + w.balance, 0);
  return {
    counts,
    planCounts,
    tokensInCirculation,
    recent: (recent ?? []) as {
      user_id: string; display_name: string; username: string; email: string; avatar_color: string; joined_at: string;
    }[],
  };
});

export const listRows = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z.object({ table: z.string(), page: z.number().int().min(1), q: z.string().max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const t = requireTable(data.table);
    const db = await adminDb();
    const from = (data.page - 1) * PAGE_SIZE;
    let query = db.from(t.name).select("*", { count: "exact" })
      .order(t.orderBy, { ascending: false }).range(from, from + PAGE_SIZE - 1);
    const q = data.q.trim().replace(/[,()%*]/g, " ").trim();
    if (q) {
      const textCols = t.columns.filter((c) => c.kind === "text" || c.kind === "longtext").filter((c) => c.name !== "id");
      if (textCols.length) query = query.or(textCols.map((c) => `${c.name}.ilike.%${q}%`).join(","));
    }
    const { data: rows, count, error } = await query;
    if (error) {
      console.error(error);
      return { rows: [] as Row[], total: 0, error: "Couldn't load this table." };
    }
    return { rows: JSON.parse(JSON.stringify(rows ?? [])) as Row[], total: count ?? 0, error: null };
  });

const writeSchema = z.object({
  table: z.string(),
  values: z.record(z.string(), z.unknown()),
});

function fail(message: string | undefined): never {
  throw new Error(message ?? "Save failed");
}

export const insertRow = createServerFn({ method: "POST" })
  .inputValidator((d) => writeSchema.parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const t = requireTable(data.table);
    const db = await adminDb();
    const { error } = await db.from(t.name).insert(cleanValues(t, data.values, "insert"));
    if (error) fail(error.message);
    return { ok: true };
  });

export const updateRow = createServerFn({ method: "POST" })
  .inputValidator((d) => writeSchema.extend({ key: z.union([z.string(), z.number()]) }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const t = requireTable(data.table);
    const db = await adminDb();
    const { error } = await db.from(t.name).update(cleanValues(t, data.values, "update")).eq(t.pk, data.key);
    if (error) fail(error.message);
    return { ok: true };
  });

export const deleteRow = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ table: z.string(), key: z.union([z.string(), z.number()]) }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const t = requireTable(data.table);
    const db = await adminDb();
    const { error } = await db.from(t.name).delete().eq(t.pk, data.key);
    if (error) fail(error.message);
    return { ok: true };
  });

export const listPlayers = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ page: z.number().int().min(1), q: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await adminDb();
    const from = (data.page - 1) * PAGE_SIZE;
    let query = db.from("profiles")
      .select("user_id,display_name,username,email,avatar_color,joined_at", { count: "exact" })
      .order("joined_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
    const q = data.q.trim().replace(/[,()%*]/g, " ").trim();
    if (q) query = query.or(["display_name", "username", "email", "user_id"].map((c) => `${c}.ilike.%${q}%`).join(","));
    const { data: profiles, count, error } = await query;
    if (error) {
      console.error(error);
      return { players: [], total: 0, error: "Couldn't load players." };
    }
    const list = (profiles ?? []) as {
      user_id: string; display_name: string; username: string; email: string; avatar_color: string; joined_at: string;
    }[];
    const ids = list.map((p) => p.user_id);
    const [subs, wallets] = ids.length
      ? await Promise.all([
          db.from("subscriptions").select("user_id,plan,status").in("user_id", ids),
          db.from("token_wallets").select("user_id,balance").in("user_id", ids),
        ])
      : [{ data: [] }, { data: [] }];
    const subBy = new Map(((subs.data ?? []) as { user_id: string; plan: string; status: string }[]).map((s) => [s.user_id, s]));
    const walBy = new Map(((wallets.data ?? []) as { user_id: string; balance: number }[]).map((w) => [w.user_id, w.balance]));
    return {
      players: list.map((p) => ({
        ...p,
        plan: subBy.get(p.user_id)?.plan ?? null,
        status: subBy.get(p.user_id)?.status ?? null,
        balance: walBy.get(p.user_id) ?? null,
      })),
      total: count ?? 0,
      error: null,
    };
  });

export const getPlayer = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ userId: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await adminDb();
    const id = data.userId;
    const one = (t: string) => db.from(t).select("*").eq("user_id", id).maybeSingle();
    const [profile, sub, wallet, appearance, engine, notif, messages, ledger] = await Promise.all([
      one("profiles"), one("subscriptions"), one("token_wallets"),
      one("appearance_prefs"), one("engine_prefs"), one("notification_prefs"),
      db.from("messages").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(50),
      db.from("token_ledger").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(100),
    ]);
    if (!profile.data) throw notFound();
    const j = (v: unknown) => JSON.parse(JSON.stringify(v ?? null)) as Row | null;
    const jl = (v: unknown) => JSON.parse(JSON.stringify(v ?? [])) as Row[];
    return {
      profile: j(profile.data)!,
      subscription: j(sub.data),
      wallet: j(wallet.data),
      appearance: j(appearance.data),
      engine: j(engine.data),
      notifications: j(notif.data),
      messages: jl(messages.data),
      ledger: jl(ledger.data),
    };
  });
