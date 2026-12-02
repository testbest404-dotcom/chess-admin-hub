import { describe, expect, it } from "vitest";

import { canSendToRecipients, recipientHint, recipientTotal, sendButtonLabel } from "@/lib/message-audience";

// The admin must see, before sending, exactly how many players a message reaches.
describe("Message recipient counts", () => {
  it("prevents sending to zero recipients", () => {
    expect(canSendToRecipients(0, false, false)).toBe(false);
    expect(canSendToRecipients(1, false, false)).toBe(true);
  });

  it("prevents sending until a current recipient count is available", () => {
    expect(canSendToRecipients(null, false, false)).toBe(false);
    expect(canSendToRecipients(5, true, false)).toBe(false);
    expect(canSendToRecipients(5, false, true)).toBe(false);
  });
  it("counts chosen players from the picked list", () => {
    expect(recipientTotal("selected", 3, null)).toBe(3);
  });

  it("counts all players from the database total", () => {
    expect(recipientTotal("all", 0, 42)).toBe(42);
  });

  it("counts players on a plan from the database total", () => {
    expect(recipientTotal("plan", 0, 7)).toBe(7);
  });

  it("shows the total in the send button for every audience", () => {
    expect(sendButtonLabel("selected", "Gold", 3, null, false)).toBe("Send to 3 players");
    expect(sendButtonLabel("selected", "Gold", 1, null, false)).toBe("Send to 1 player");
    expect(sendButtonLabel("all", "Gold", 0, 42, false)).toBe("Send to all players (42)");
    expect(sendButtonLabel("plan", "Gold", 0, 7, false)).toBe("Send to Gold players (7)");
  });

  it("does not claim a total while it is still being counted", () => {
    expect(sendButtonLabel("all", "Gold", 0, null, false)).toBe("Send to all players (…)");
    expect(recipientHint("plan", 0, null)).toBe("Counting players…");
  });

  it("tells the admin the reach under the audience picker", () => {
    expect(recipientHint("all", 0, 42)).toBe("This message will reach 42 players");
    expect(recipientHint("plan", 0, 1)).toBe("This message will reach 1 player");
    expect(recipientHint("selected", 2, 2)).toBe("2 players chosen");
  });
});
