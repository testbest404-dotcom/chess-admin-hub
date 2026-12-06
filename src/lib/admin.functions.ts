import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { notFound } from "@tanstack/react-router";
import { PAGE_SIZE, TABLES, type Row } from "./admin-tables";
import { ANY, optionValues, playerFilter, type SubRef } from "./player-filters";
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
  .inputValidator((d) => z.object({
    page: z.number().int().min(1),
    q: z.string().max(200),
    plan: z.string().max(40).optional(),
    status: z.string().max(40).optional(),
  }).parse(d))
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await adminDb();
    const plan = data.plan ?? ANY;
    const status = data.status ?? ANY;
    // One read of the small subscriptions table feeds the filter, the plan/status
    // dropdown options and the plan/status shown on each row.
    const subsRes = await db.from("subscriptions").select("user_id,plan,status");
    if (subsRes.error) {
      console.error(subsRes.error);
      return { players: [], total: 0, plans: [], statuses: [], error: "Couldn't load players." };
    }
    const subs = (subsRes.data ?? []) as SubRef[];
    const plans = optionValues(subs, "plan");
    const statuses = optionValues(subs, "status");
    const from = (data.page - 1) * PAGE_SIZE;
    let query = db.from("profiles")
      .select("user_id,display_name,username,email,avatar_color,joined_at", { count: "exact" })
      .order("joined_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
    const q = data.q.trim().replace(/[,()%*]/g, " ").trim();
    if (q) query = query.or(["display_name", "username", "email", "user_id"].map((c) => `${c}.ilike.%${q}%`).join(","));
    const filter = playerFilter(subs, plan, status);
    if (filter) {
      if ("include" in filter) {
        if (!filter.include.length) return { players: [], total: 0, plans, statuses, error: null };
        query = query.in("user_id", filter.include);
      } else if (filter.exclude.length) {
        query = query.not("user_id", "in", `(${filter.exclude.join(",")})`);
      }
    }
    const { data: profiles, count, error } = await query;
    if (error) {
      console.error(error);
      return { players: [], total: 0, plans, statuses, error: "Couldn't load players." };
    }
    const list = (profiles ?? []) as {
      user_id: string; display_name: string; username: string; email: string; avatar_color: string; joined_at: string;
    }[];
    const ids = list.map((p) => p.user_id);
    const wallets = ids.length
      ? await db.from("token_wallets").select("user_id,balance").in("user_id", ids)
      : { data: [] };
    const subBy = new Map(subs.map((s) => [s.user_id, s]));
    const walBy = new Map(((wallets.data ?? []) as { user_id: string; balance: number }[]).map((w) => [w.user_id, w.balance]));
    return {
      players: list.map((p) => ({
        ...p,
        plan: subBy.get(p.user_id)?.plan ?? null,
        status: subBy.get(p.user_id)?.status ?? null,
        balance: walBy.get(p.user_id) ?? null,
      })),
      total: count ?? 0,
      plans,
      statuses,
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

export const sendMessages = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      audience: z.enum(["selected", "all", "plan"]),
      userIds: z.array(z.string().min(1).max(200)).max(5000).default([]),
      plan: z.enum(["Basic", "Gold", "Platinum", "Diamond"]).optional(),
      type: z.enum(["info", "success", "warning", "system"]),
      title: z.string().trim().min(1).max(200),
      body: z.string().trim().min(1).max(5000),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await adminDb();
    const { fillTemplate } = await import("./message-templates");
    let ids: string[] = data.userIds;
    if (data.audience === "all") {
      const { data: all } = await db.from("profiles").select("user_id");
      ids = ((all ?? []) as { user_id: string }[]).map((p) => p.user_id);
    } else if (data.audience === "plan") {
      const { data: subs } = await db.from("subscriptions").select("user_id").eq("plan", data.plan ?? "Basic").in("status", ["active", "trialing"]);
      ids = ((subs ?? []) as { user_id: string }[]).map((s) => s.user_id);
    }
    ids = [...new Set(ids)];
    if (!ids.length) return { sent: 0 };
    const [{ data: profs }, { data: subs }] = await Promise.all([
      db.from("profiles").select("user_id,display_name,username").in("user_id", ids),
      db.from("subscriptions").select("user_id,plan").in("user_id", ids),
    ]);
    const pBy = new Map(((profs ?? []) as { user_id: string; display_name: string; username: string }[]).map((p) => [p.user_id, p]));
    const sBy = new Map(((subs ?? []) as { user_id: string; plan: string }[]).map((s) => [s.user_id, s.plan]));
    const rows = ids.map((id) => {
      const p = pBy.get(id);
      const vars = { name: p?.display_name || p?.username || "player", username: p?.username || "", plan: sBy.get(id) ?? "Basic" };
      return { user_id: id, type: data.type, title: fillTemplate(data.title, vars), body: fillTemplate(data.body, vars), read: false };
    });
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await db.from("messages").insert(rows.slice(i, i + 500));
      if (error) fail(error.message);
    }
    return { sent: rows.length };
  });

// How many players a message would reach, so the admin screen can show it before sending.
// Mirrors sendMessages' audience resolution exactly.
export const countRecipients = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z.object({
      audience: z.enum(["selected", "all", "plan"]),
      plan: z.enum(["Basic", "Gold", "Platinum", "Diamond"]).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await adminDb();
    if (data.audience === "plan") {
      const { count, error } = await db.from("subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("plan", data.plan ?? "Basic").in("status", ["active", "trialing"]);
      if (error) {
        console.error(error);
        return { count: 0, error: "Couldn't count players." };
      }
      return { count: count ?? 0, error: null };
    }
    const { count, error } = await db.from("profiles").select("*", { count: "exact", head: true });
    if (error) {
      console.error(error);
      return { count: 0, error: "Couldn't count players." };
    }
    return { count: count ?? 0, error: null };
  });

export const listMessages = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z.object({ page: z.number().int().min(1), q: z.string().max(200), type: z.string().max(20), read: z.string().max(10) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await adminDb();
    const from = (data.page - 1) * PAGE_SIZE;
    let query = db.from("messages").select("*", { count: "exact" })
      .order("created_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
    if (["info", "success", "warning", "system"].includes(data.type)) query = query.eq("type", data.type);
    if (data.read === "read") query = query.eq("read", true);
    if (data.read === "unread") query = query.eq("read", false);
    const q = data.q.trim().replace(/[,()%*]/g, " ").trim();
    if (q) {
      const { data: match } = await db.from("profiles").select("user_id")
        .or(["display_name", "username", "email"].map((c) => `${c}.ilike.%${q}%`).join(",")).limit(200);
      const uids = ((match ?? []) as { user_id: string }[]).map((m) => m.user_id);
      const ors = [`title.ilike.%${q}%`, `body.ilike.%${q}%`];
      if (uids.length) ors.push(`user_id.in.(${uids.map((u) => `"${u}"`).join(",")})`);
      query = query.or(ors.join(","));
    }
    const { data: msgs, count, error } = await query;
    if (error) {
      console.error(error);
      return { messages: [], total: 0, error: "Couldn't load messages." };
    }
    const list = (msgs ?? []) as { id: string; user_id: string; type: string; title: string; body: string; read: boolean; created_at: string }[];
    const ids = [...new Set(list.map((m) => m.user_id))];
    const { data: profs } = ids.length
      ? await db.from("profiles").select("user_id,display_name,username,avatar_color").in("user_id", ids)
      : { data: [] };
    const pBy = new Map(((profs ?? []) as { user_id: string; display_name: string; username: string; avatar_color: string }[]).map((p) => [p.user_id, p]));
    return {
      messages: list.map((m) => ({
        ...m,
        player_name: pBy.get(m.user_id)?.display_name || pBy.get(m.user_id)?.username || "Unknown player",
        player_username: pBy.get(m.user_id)?.username ?? "",
        avatar_color: pBy.get(m.user_id)?.avatar_color ?? "#888888",
      })),
      total: count ?? 0,
      error: null,
    };
  });

export const bulkMessageAction = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ ids: z.array(z.string().uuid()).min(1).max(500), action: z.enum(["delete", "read", "unread"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const db = await adminDb();
    const res = data.action === "delete"
      ? await db.from("messages").delete().in("id", data.ids)
      : await db.from("messages").update({ read: data.action === "read" }).in("id", data.ids);
    if (res.error) fail(res.error.message);
    return { ok: true };
  });

// Revenue and activity numbers for the overview dashboard.
export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const db = await adminDb();
  const since = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 11, 1)).toISOString();
  const [subs, profs, ledger] = await Promise.all([
    db.from("subscriptions").select("plan,status"),
    db.from("profiles").select("joined_at").gte("joined_at", since),
    db.from("token_ledger").select("delta,source,created_at").gte("created_at", since).limit(20000),
  ]);
  if (subs.error || profs.error || ledger.error) console.error(subs.error ?? profs.error ?? ledger.error);
  return {
    subs: (subs.data ?? []) as { plan: string; status: string }[],
    joins: ((profs.data ?? []) as { joined_at: string }[]).map((p) => p.joined_at),
    ledger: (ledger.data ?? []) as { delta: number; source: string; created_at: string }[],
  };
});
