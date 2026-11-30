// Client-safe description of every table the admin panel manages.
export type ColumnKind = "text" | "longtext" | "int" | "bool" | "json" | "timestamp" | "date" | "enum" | "color";

export type ColumnDef = {
  name: string;
  kind: ColumnKind;
  options?: string[];
  nullable?: boolean;
  /** Filled in by the database on insert (defaults / identity); hidden on create. */
  auto?: boolean;
};

export type TableDef = {
  name: string;
  label: string;
  group: "Players" | "Settings" | "Economy";
  description: string;
  pk: string;
  orderBy: string;
  columns: ColumnDef[];
};

const MESSAGE_TYPES = ["info", "success", "warning", "system"];
const PLANS = ["Basic", "Gold", "Platinum", "Diamond"];
const SUB_STATUS = ["active", "canceled", "past_due", "trialing"];
const TOKEN_SOURCES = ["spend", "ad_credit", "daily_grant"];

export const TABLES: TableDef[] = [
  {
    name: "profiles", label: "Profiles", group: "Players", pk: "user_id", orderBy: "joined_at",
    description: "Every player's public identity.",
    columns: [
      { name: "user_id", kind: "text" },
      { name: "display_name", kind: "text" },
      { name: "username", kind: "text" },
      { name: "email", kind: "text" },
      { name: "bio", kind: "longtext" },
      { name: "avatar_color", kind: "color" },
      { name: "joined_at", kind: "timestamp", auto: true },
      { name: "updated_at", kind: "timestamp", auto: true },
    ],
  },
  {
    name: "messages", label: "Messages", group: "Players", pk: "id", orderBy: "created_at",
    description: "Inbox notices sent to players.",
    columns: [
      { name: "id", kind: "text", auto: true },
      { name: "user_id", kind: "text" },
      { name: "type", kind: "enum", options: MESSAGE_TYPES },
      { name: "title", kind: "text" },
      { name: "body", kind: "longtext" },
      { name: "read", kind: "bool" },
      { name: "created_at", kind: "timestamp", auto: true },
    ],
  },
  {
    name: "subscriptions", label: "Subscriptions", group: "Economy", pk: "user_id", orderBy: "updated_at",
    description: "Each player's plan and billing status.",
    columns: [
      { name: "user_id", kind: "text" },
      { name: "plan", kind: "enum", options: PLANS },
      { name: "status", kind: "enum", options: SUB_STATUS },
      { name: "current_period_end", kind: "timestamp", nullable: true },
      { name: "updated_at", kind: "timestamp", auto: true },
    ],
  },
  {
    name: "token_wallets", label: "Token wallets", group: "Economy", pk: "user_id", orderBy: "updated_at",
    description: "Current token balance per player.",
    columns: [
      { name: "user_id", kind: "text" },
      { name: "balance", kind: "int" },
      { name: "last_grant_date", kind: "date", nullable: true },
      { name: "updated_at", kind: "timestamp", auto: true },
    ],
  },
  {
    name: "token_ledger", label: "Token ledger", group: "Economy", pk: "id", orderBy: "created_at",
    description: "Every token earned or spent.",
    columns: [
      { name: "id", kind: "int", auto: true },
      { name: "user_id", kind: "text" },
      { name: "delta", kind: "int" },
      { name: "balance_after", kind: "int" },
      { name: "source", kind: "enum", options: TOKEN_SOURCES },
      { name: "created_at", kind: "timestamp", auto: true },
    ],
  },
  {
    name: "appearance_prefs", label: "Appearance", group: "Settings", pk: "user_id", orderBy: "updated_at",
    description: "Theme, board and piece choices.",
    columns: [
      { name: "user_id", kind: "text" },
      { name: "theme", kind: "text" },
      { name: "board_style", kind: "text" },
      { name: "piece_set", kind: "text" },
      { name: "custom_colors", kind: "json" },
      { name: "updated_at", kind: "timestamp", auto: true },
    ],
  },
  {
    name: "engine_prefs", label: "Engine", group: "Settings", pk: "user_id", orderBy: "updated_at",
    description: "Chess engine strength and timing.",
    columns: [
      { name: "user_id", kind: "text" },
      { name: "mode", kind: "text" },
      { name: "engine_type", kind: "text" },
      { name: "move_time", kind: "int" },
      { name: "depth", kind: "int" },
      { name: "separate_time", kind: "bool" },
      { name: "bot_time", kind: "int" },
      { name: "player_time", kind: "int" },
      { name: "updated_at", kind: "timestamp", auto: true },
    ],
  },
  {
    name: "notification_prefs", label: "Notifications", group: "Settings", pk: "user_id", orderBy: "updated_at",
    description: "Which emails and alerts players get.",
    columns: [
      { name: "user_id", kind: "text" },
      { name: "daily_tokens", kind: "bool" },
      { name: "game_summaries", kind: "bool" },
      { name: "product_updates", kind: "bool" },
      { name: "promotions", kind: "bool" },
      { name: "email_digest", kind: "bool" },
      { name: "updated_at", kind: "timestamp", auto: true },
    ],
  },
];

export function getTable(name: string): TableDef | undefined {
  return TABLES.find((t) => t.name === name);
}

export const PAGE_SIZE = 25;

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
export type Row = { [k: string]: Json };
