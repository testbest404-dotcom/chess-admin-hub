# Chess Admin Hub

A password-protected administration panel for an existing Supabase-backed chess app. It brings player profiles, subscription details, token activity, inbox messages, and estimated subscription revenue into one workspace.

This is the **admin app**, not the chess game or a payment processor. It reads and writes the connected chess app's data directly.

> **Important:** Admin changes use a privileged Supabase client and bypass player-facing Row Level Security (RLS). Changes affect real records. Back up important data before editing or deleting it.

## Contents

- [Main screens](#main-screens)
- [Revenue calculations](#revenue-calculations)
- [Messaging rules and limits](#messaging-rules-and-limits)
- [Database reference](#database-reference)
- [How the app works](#how-the-app-works)
- [Security and access](#security-and-access)
- [Setup and local development](#setup-and-local-development)
- [Commands and tests](#commands-and-tests)
- [Project structure](#project-structure)
- [Deployment and GitHub](#deployment-and-github)
- [Limitations and operational cautions](#limitations-and-operational-cautions)
- [Troubleshooting](#troubleshooting)

## Main screens

The main navigation contains **Overview**, **Players**, and **Messages**, plus a sign-out control. The former Economy and Settings navigation sections are not shown; their underlying table tools still exist at direct URLs.

| Screen | URL | Purpose |
| --- | --- | --- |
| Sign in | `/login` | Enter the shared admin password. |
| Overview | `/` | Review revenue estimates, players, plans, tokens, and recent activity. |
| Players | `/players` | Search and filter players, then open an individual profile. |
| Player details | `/players/<userId>` | View a player's subscription, wallet, token history, and messages; edit key details. |
| Messages | `/messages` | Compose personalized inbox notices and organize sent messages. |
| Table editor | `/tables/<table>` | Browse, create, edit, and remove rows from a supported table. |

### Overview

The dashboard includes:

- Estimated monthly revenue, yearly run rate, paying-player count, and average revenue per paying player.
- Potential monthly revenue from players currently in a free trial.
- A revenue-by-plan chart and table with prices, active subscriptions, trials, and monthly totals.
- A subscription-status chart.
- New-player sign-ups and tokens earned versus spent over the last six months.
- Total player profiles, active/trialing plan counts, tokens currently held, and stored messages.
- The five newest players, each linked to their profile.

The **Active plans** count and **Plans in use** breakdown include both `active` and `trialing` subscriptions, including Basic. They are not the same as the **Paying players** figure.

### Players

The player list combines profile data with subscriptions and token wallets. Each row shows the player's name, username, email, plan, subscription status, token balance, and join date.

- Search by display name, username, email, or user ID.
- Filter with the plan and subscription-status dropdowns.
- Choose **No plan** to find profiles with no subscription record; this is different from a Basic subscription.
- Use **Clear filters** to reset the filters.
- Open any player to see their details and activity.

Search, filters, and page number are stored in the URL. Subscription filters are applied **before** pagination so the result count and displayed rows use the same filtered player set. Dropdown options come from values currently present in the subscriptions table. Lists show 25 records per page.

### Player details and editing

Each profile shows identity details, subscription and wallet records, join date, recent token activity, and inbox messages.

**Edit player** allows changes to:

- Display name, username, profile email, bio, and avatar color.
- Subscription plan: Basic, Gold, Platinum, or Diamond.
- Subscription status: `active`, `canceled`, `past_due`, or `trialing`.
- Token balance; the form requires a nonnegative whole number and a nonempty username.

The editor updates the profile, then the subscription, then the wallet. Missing subscription or wallet records are created on save. Join dates and activity history are not editable through this form.

Token activity shows the latest **100 ledger entries**. Messages show the latest **50 inbox records**. Earned/spent totals and unread counts on this page are calculated from those loaded records, not the player's entire lifetime history.

Use the trash control beside a message to permanently remove it from that player's inbox after confirmation.

### Messages

To send a notice:

1. Choose a built-in template or write a custom title and body.
2. Choose **Chosen players**, **All players**, or **Players on a plan**.
3. For chosen players, search and select recipients by visible player names. For a plan audience, select the plan.
4. Choose the message type and review the personalized preview.
5. Check the recipient count on the send button, then send.

Built-in templates are **Welcome**, **Bonus tokens**, **New feature**, **Maintenance notice**, **Plan renewal**, and **We miss you**. They live in `src/lib/message-templates.ts`, not in Supabase.

The title and body support these placeholders:

| Placeholder | Replacement |
| --- | --- |
| `{name}` | Display name, falling back to username, then `player`. |
| `{username}` | Username, or an empty string if unavailable. |
| `{plan}` | Subscription plan, falling back to Basic. |

The preview uses the first chosen player when available; otherwise it uses a sample player. Final personalization is performed separately for every recipient on the server.

Sent messages show recipient names, usernames, message text, type, read status, and send date. You can search message titles/bodies or player identity, filter by type and read status, expand a message to read its body, and select messages to mark read, mark unread, or delete. **Select all** selects the current page, not every message in the database.

### Direct table tools

The generic table editor remains available for the eight supported tables listed below. It provides text search, 25-row pagination, create/edit forms, and confirmed removal. Forms adapt to text, numbers, booleans, enums, dates, timestamps, colors, and JSON fields. Primary keys are locked on edit; database-generated fields are not editable in the form.

Use the dedicated Players and Messages screens for routine work. Direct table editing is a lower-level tool and can change records that are view-only in a player profile.

## Revenue calculations

All amounts are **USD**. Monthly prices are defined in `src/lib/revenue.ts`:

| Plan | Monthly price |
| --- | ---: |
| Basic / free | $0 |
| Gold | $10 |
| Platinum | $19 |
| Diamond | $50 |

- **Estimated monthly revenue:** sum of active subscriptions on each plan × that plan's monthly price.
- **Yearly run rate:** estimated monthly revenue × 12.
- **Paying players:** active subscriptions on plans priced above $0.
- **Average per paying player:** estimated monthly revenue ÷ paying players, or $0 when there are none.
- **Free-trial value:** trialing subscriptions × monthly price, shown separately as potential revenue.

Canceled, past-due, and trialing subscriptions do not contribute to monthly revenue. Basic contributes $0. For example, one active Platinum subscription produces a $19 monthly estimate and a $228 yearly run rate; one Diamond trial adds $50 in potential trial value, not earned revenue.

**These figures are estimates, not money collected or profit.** The panel has no payment transaction records and does not account for invoices, refunds, discounts, taxes, processing fees, expenses, failed payments, or historical collections. Updating plan prices changes the current estimates; it does not change billing in the chess app.

Activity charts group records by UTC calendar month. The server loads activity beginning at the start of the month 11 months ago; the screen displays six months. The dashboard ledger query is capped at 20,000 rows, so high-volume data can produce incomplete token-flow totals.

## Messaging rules and limits

| Rule | Current behavior |
| --- | --- |
| Delivery | Inserts inbox records into `messages`; no email, SMS, or push delivery is implemented here. |
| All-player audience | Resolves recipients from `profiles`. |
| Plan audience | Includes subscriptions on the selected plan with status `active` or `trialing`. |
| Chosen-player input | Accepts at most 5,000 user IDs per request; duplicates are removed before sending. |
| Picker results | Shows the first 25 matching players; refine the search to find others. |
| Title | Required, trimmed, maximum 200 characters before personalization. |
| Body | Required, trimmed, maximum 5,000 characters before personalization. |
| Types | `info`, `success`, `warning`, `system`. |
| Initial read state | New messages are unread. |
| Insert batches | Up to 500 message rows per database insert. |
| Bulk inbox actions | Accept 1–500 message IDs per request. |

The recipient count is a pre-send estimate; records can change between counting and sending. The server resolves the audience again when sending. All-player and plan audiences use unpaginated Supabase queries, so configured API row limits can constrain very large audiences; there is no guaranteed large-scale broadcast delivery.

Templates only insert text. **Bonus tokens** does not credit a wallet, **Plan renewal** does not renew a subscription, and **We miss you** does not automatically identify inactive players. Choose the recipients and perform any related account changes separately.

## Database reference

This project expects the connected Supabase project to already contain the chess app's tables. It does not create the chess schema or store admin-only template tables. The following is the panel's supported-column reference, not a complete SQL schema or a description of database constraints, indexes, or RLS policies.

Most records connect through `user_id`. Player lists are based on **profiles**, not an enumeration of Supabase Auth accounts.

| Table | Primary key | Columns recognized by the admin panel |
| --- | --- | --- |
| `profiles` | `user_id` | `user_id`, `display_name`, `username`, `email`, `bio`, `avatar_color`, `joined_at`, `updated_at` |
| `messages` | `id` | `id`, `user_id`, `type`, `title`, `body`, `read`, `created_at` |
| `subscriptions` | `user_id` | `user_id`, `plan`, `status`, `current_period_end`, `updated_at` |
| `token_wallets` | `user_id` | `user_id`, `balance`, `last_grant_date`, `updated_at` |
| `token_ledger` | `id` | `id`, `user_id`, `delta`, `balance_after`, `source`, `created_at` |
| `appearance_prefs` | `user_id` | `user_id`, `theme`, `board_style`, `piece_set`, `custom_colors`, `updated_at` |
| `engine_prefs` | `user_id` | `user_id`, `mode`, `engine_type`, `move_time`, `depth`, `separate_time`, `bot_time`, `player_time`, `updated_at` |
| `notification_prefs` | `user_id` | `user_id`, `daily_tokens`, `game_summaries`, `product_updates`, `promotions`, `email_digest`, `updated_at` |

Token-ledger sources offered by the editor are `spend`, `ad_credit`, and `daily_grant`. The authoritative table/column allowlist and editor field types are in `src/lib/admin-tables.ts`. Unknown tables are rejected, unknown write fields are dropped, and `updated_at` is set automatically on updates to tables that expose it.

## How the app works

```text
Browser: admin screens
    |
    | TanStack Start server-function request + admin session cookie
    v
Server: validate input and requireAdmin()
    |
    | Server-only Supabase service-role client
    v
Connected chess Supabase database
    |
    v
Results -> React Query cache -> updated admin screen
```

The app uses:

- **React 19 and TypeScript** for the interface.
- **TanStack Start v1** for server rendering and server functions.
- **TanStack Router** for file-based routes and URL-backed search/filter state.
- **TanStack Query** for cached reads and refreshing affected screens after writes.
- **Supabase JavaScript client** for database access.
- **Tailwind CSS v4**, shadcn/Radix UI controls, and Lucide icons for the interface.
- **Recharts** for dashboard charts and **Sonner** for notifications.
- **Zod** for server input validation.
- **Vite**, Lovable's TanStack configuration, and Nitro for development and deployment, with Cloudflare as the configured default build target.
- **Vitest and Testing Library** for tests.

Loader-backed screens populate a request-specific QueryClient on the server and hydrate it in the browser, preventing initial data flicker and cross-request cache sharing. Admin reads and writes live in `src/lib/admin.functions.ts`; server-only session and database helpers live in `src/lib/admin.server.ts`. Route failures use a shared recovery screen with retry behavior.

## Security and access

- The panel uses **one shared password**, not separate administrator accounts or player logins.
- `ADMIN_PASSWORD` is checked on the server using SHA-256 digests and a timing-safe comparison.
- Successful login stores an admin flag in an encrypted session cookie secured by `SESSION_SECRET`.
- The cookie is named `admin-session`, lasts 12 hours, and uses `HttpOnly`, `Secure`, `SameSite=None`, and path `/`.
- Protected data functions call `requireAdmin()` before accessing Supabase. An absent admin session redirects to `/login`.
- Sign out clears the admin session.
- Server-function requests are covered by CSRF middleware in `src/start.ts`.
- The privileged Supabase client is dynamically imported on the server after the admin check; never expose the service-role key to browser code.
- Content routes include `noindex` metadata. This discourages indexing but is **not** an access-control mechanism.

Keep the admin password strong and share it only with trusted operators. There are no per-operator roles, MFA, password-reset workflow, built-in login rate limiter, or admin audit trail. For a public deployment, consider additional hosting-level access restrictions and rate limiting.

Changing `SESSION_SECRET` invalidates existing encrypted sessions. Changing `ADMIN_PASSWORD` alone does not revoke sessions already issued; rotate the session secret too when revoking access.

## Setup and local development

### Requirements

- Access to the connected chess Supabase project and its existing schema.
- Its project URL and a **server-only service-role key**.
- A current Node.js version supported by the installed Vite release and Bun for the checked-in `bun.lock` workflow.
- A strong admin password and a random session secret of at least 32 characters.

### Required server configuration

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Shared password used to sign in to this panel. |
| `SESSION_SECRET` | Secret used to encrypt/sign the admin session. |
| `SUPABASE_URL` | URL of the connected chess Supabase project. |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged key used by server-side admin database functions. |

In Lovable, manage private values through **Project Settings → Secrets** and connect the intended Supabase project through project settings. Connection-generated files may also contain public project URL/publishable-key configuration for the browser Supabase client. Those public settings do not grant admin access; this panel's data functions use the server configuration above.

For local development, provide private variables through your shell or an ignored `.env.local` file. Do not commit real credentials, put them in `VITE_*` variables, or add them to this README. `.env.local` is covered by the repository's `*.local` ignore rule; do not assume every `.env` filename is ignored.

An example local configuration, with illustrative values only:

```dotenv
ADMIN_PASSWORD=<a-strong-private-password>
SESSION_SECRET=<a-random-secret-at-least-32-characters-long>
SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-server-only-service-role-key>
```

Clone the connected repository, open its directory, then run:

```sh
bun install
bun run dev
```

Open the address printed by Vite, visit `/login`, and sign in with `ADMIN_PASSWORD`. Lovable's sandbox serves the preview on port 8080; local ports depend on the environment. The session cookie is `Secure`, so use a browser-trusted localhost setup or HTTPS and check cookie handling if local login does not persist. Do not weaken production cookie security to solve a local setup problem.

Prefer a separate development Supabase project when testing writes. Pointing local development at production means local edits and sends affect production data.

## Commands and tests

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start the development server. |
| `bun run build` | Create a production build with the configured deployment target. |
| `bun run build:dev` | Build in development mode. |
| `bun run preview` | Run Vite's build-preview command. |
| `bun run lint` | Run ESLint. |
| `bun run format` | Format the project with Prettier; this modifies files. |
| `bun run test --maxWorkers=2` | Run the test suite with limited concurrency. |
| `bun run test:watch` | Run tests in watch mode. |

Current tests cover revenue calculations, recipient-count helpers, player-filter rules, and router/cache hydration behavior. They do not establish that every live database write succeeds. Test profile saves, message sending, and deletion separately against a development database when changing those flows.

## Project structure

```text
src/
  routes/
    __root.tsx                  Shared document and root layout
    index.tsx                   Overview and charts
    login.tsx                   Shared-password sign-in
    players/index.tsx           Player list, search, and filters
    players/$userId.tsx         Player details, edits, and activity
    messages.tsx                Composer and sent-message management
    tables.$table.tsx           Generic table editor
  components/admin/
    AdminShell.tsx              Navigation and page layout
    PlayerEditDialog.tsx        Player editing form
    RowDialog.tsx               Generic record form
    ConfirmRemoval.tsx         Shared deletion confirmation
    PageError.tsx               Recoverable route-error screen
    PlanBadge.tsx               Plan display
  components/ui/                Shared interface controls
  lib/
    admin.functions.ts          Validated admin server functions
    admin.server.ts             Sessions, access checks, privileged DB helper
    admin-tables.ts             Supported tables and editable columns
    message-templates.ts        Built-in templates and personalization
    message-audience.ts         Recipient-count and send-state helpers
    player-filters.ts           Shared plan/status filtering rules
    revenue.ts                  Prices and revenue calculations
  integrations/supabase/        Connection-generated clients and types
  test/                         Automated tests
  router.tsx                    Router and request-specific query cache
  start.ts                      Request error handling and CSRF middleware
  server.ts                     Server entry and SSR error handling
  styles.css                    Global styles and semantic design tokens
AGENTS.md                       Project maintenance rules
roadmap.md                      Task checklist
vite.config.ts                  Lovable/TanStack build configuration
supabase/config.toml            Supabase project configuration
```

The route tree is generated automatically; do not edit `src/routeTree.gen.ts`. Follow `AGENTS.md` when maintaining the project, especially the server-only data-access boundary, table allowlist, and code-only message templates.

## Deployment and GitHub

The project is maintained in the [Lovable editor](https://lovable.dev/projects/601b1743-727e-4e78-8ba8-2abc5f839d94).

1. Confirm that the deployment uses the intended Supabase project and all required private server variables.
2. Check sign-in and read-only screens against the real deployment environment.
3. Use Lovable's publish control to publish the app; saving code or syncing GitHub is not the same as publishing.
4. Verify session persistence and the admin access boundary at the published HTTPS URL.

GitHub synchronization is managed through Lovable's Git integration. Check the connection and branch in project settings rather than assuming this README proves a repository is connected. Commits on the connected branch can sync back into Lovable; avoid rewriting published history. Do not treat a successful local preview as proof that server behavior works on the deployed Cloudflare runtime.

This is a full-stack app with required server functions, so hosting only static browser assets is insufficient. For deployment outside Lovable, provision the configured server runtime and private environment variables as well as the public assets.

## Limitations and operational cautions

- **No billing actions:** changing plan/status does not charge, refund, cancel, or renew an external payment subscription.
- **No automatic chess-rule side effects:** plan changes do not automatically adjust tokens, engine settings, or other entitlements unless the connected database itself implements them.
- **Direct balance replacement:** editing a wallet balance does not create a matching token-ledger record. Wallet balances and historical ledger totals can diverge.
- **Profile email only:** editing `profiles.email` does not update a Supabase Auth login email.
- **Profile deletion is not Auth-account deletion:** the generic editor removes a table row, not the user's Supabase Auth account. Related-row behavior depends on the database's foreign keys and triggers.
- **No transaction across player edits:** profile, subscription, and wallet saves are separate requests; a later failure can leave earlier changes saved.
- **No atomic broadcast or automatic rollback:** message batches are inserted separately. If a later batch fails, earlier batches remain sent; blindly retrying can send duplicates.
- **No undo or admin audit log:** deletions are permanent from the panel's perspective. Confirmation dialogs are not backups.
- **Limited history:** individual profiles load recent activity only; chess-game history, match analysis, and a comprehensive user activity log are not implemented here.
- **No realtime subscription:** screens use query reads and cache invalidation, not Supabase Realtime. Reload if data changed elsewhere or a dashboard number appears stale.
- **Database/API limits apply:** large broadcasts, search matches, subscription reads, and dashboard queries may need pagination for larger datasets. Message search resolves at most 200 matching player IDs.
- **Some read errors degrade to empty/zero data:** do not interpret every zero as proof that no records exist; check server errors and the Supabase connection when totals look unexpectedly empty.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| “Admin password is not configured” | `ADMIN_PASSWORD` is present in the server environment. |
| Login fails | The entered shared password matches the configured value; this is not a player account login. |
| Login succeeds but returns to sign-in | `SESSION_SECRET` is valid and stable, and the browser accepts the secure session cookie for the app's origin. |
| Empty players list | The connected project contains `profiles`; Supabase Auth users without profiles are not listed. Clear plan/status/search filters. |
| No recipients for a plan | Subscriptions match the selected plan and have `active` or `trialing` status. A missing subscription is not Basic. |
| Missing/incorrect revenue | Confirm subscription plan/status values and the prices in `src/lib/revenue.ts`; these are current estimates, not payment totals. |
| Database read or save fails | Check the project URL, service-role key, supported columns, database constraints, and server logs. |
| Only part of a broadcast arrived | Check database/API row limits and whether a later insert batch failed before retrying. |
| Profile shows less history than expected | The page intentionally loads only 100 ledger entries and 50 messages. |
| Page fails to load | Use the page's retry control; if it persists, check server logs and connection configuration. |

Keep secrets and player personal data out of screenshots, public issue reports, and repository history.
