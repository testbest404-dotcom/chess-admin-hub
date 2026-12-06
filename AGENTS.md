<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Admin panel
- Access is one shared password (ADMIN_PASSWORD secret) checked server-side, kept in an encrypted cookie session (SESSION_SECRET). Why: the panel has a single operator and no accounts of its own.
- All data access goes through server functions in src/lib/admin.functions.ts using the service-role client, each calling requireAdmin() first. Why: the app's RLS only lets players see their own rows.
- Tables and columns the panel manages are listed in src/lib/admin-tables.ts; server writes drop any column not listed there. Why: one generic CRUD screen, with a whitelist guarding against arbitrary writes.
- Messages have a dedicated screen (src/routes/messages.tsx) instead of the generic table; templates are code constants in src/lib/message-templates.ts. Why: the user wants templates in the admin page, not in the database.
- Use the shared ConfirmRemoval dialog for removals and keep it open while requests run. Why: consistent accessible confirmation prevents duplicate actions and preserves errors.
- Use PageError for admin route failures with query reset and router retry. Why: failed screens must preserve navigation and offer recovery.
- Dehydrate and hydrate each request's QueryClient through the router, and use suspense queries for loader-backed reads. Why: initial counts and records must match between the server and browser.
- Revenue is estimated from subscriptions × PLAN_PRICES in src/lib/revenue.ts (only status "active" counts; trials shown separately). Why: the database stores no payment records.
- Player plan/status filters are URL-backed and applied before profile pagination, with shared rules in src/lib/player-filters.ts. Why: counts, search, and pages must refer to the same filtered player set.
