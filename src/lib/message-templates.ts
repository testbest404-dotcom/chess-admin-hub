// Built-in message templates for the admin Messages screen (kept in code, not the database).
export type MessageType = "info" | "success" | "warning" | "system";
export type MessageTemplate = { id: string; name: string; type: MessageType; title: string; body: string };

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  { id: "welcome", name: "Welcome", type: "success", title: "Welcome to Chess, {name}!", body: "Hi {name}, thanks for joining. Your daily tokens are waiting — enjoy your first games!" },
  { id: "bonus", name: "Bonus tokens", type: "success", title: "You received bonus tokens", body: "Hi {name}, we've added bonus tokens to your wallet. Have fun!" },
  { id: "feature", name: "New feature", type: "info", title: "Something new just arrived", body: "Hi {name}, check out the latest update in the app." },
  { id: "maintenance", name: "Maintenance notice", type: "warning", title: "Scheduled maintenance", body: "Hi {name}, we'll do a short maintenance soon. Games may be unavailable for a few minutes." },
  { id: "renewal", name: "Plan renewal", type: "system", title: "Your plan renews soon", body: "Hi {name}, your {plan} plan renews soon. No action needed to keep it." },
  { id: "inactive", name: "We miss you", type: "info", title: "Come back for a game, {name}", body: "Hi {name}, it's been a while! Your tokens are piling up — jump back in." },
];

export const PLACEHOLDERS = ["{name}", "{username}", "{plan}"];

export function fillTemplate(text: string, p: { name: string; username: string; plan: string }) {
  return text.replaceAll("{name}", p.name).replaceAll("{username}", p.username).replaceAll("{plan}", p.plan);
}
