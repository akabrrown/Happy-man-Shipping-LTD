import { describe, expect, it } from "vitest";
import { hashAccessToken, signGuestLink, verifyGuestLink } from "../tokens";

describe("guest and quote signed tokens", () => {
  it("signs and verifies a valid non-expired token", () => {
    process.env.HMS_TOKEN_SECRET = "test-secret-key-at-least-32-chars-long";
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = signGuestLink("11111111-1111-1111-1111-111111111111", "booking", exp);
    expect(verifyGuestLink(token, "booking")).toEqual({
      entityId: "11111111-1111-1111-1111-111111111111",
    });
    expect(verifyGuestLink(token, "quote")).toBeNull();
  });

  it("rejects expired or tampered tokens", () => {
    process.env.HMS_TOKEN_SECRET = "test-secret-key-at-least-32-chars-long";
    const expired = Math.floor(Date.now() / 1000) - 10;
    const token = signGuestLink("11111111-1111-1111-1111-111111111111", "quote", expired);
    expect(verifyGuestLink(token, "quote")).toBeNull();
    expect(verifyGuestLink(`${token}tampered`, "quote")).toBeNull();
  });

  it("produces deterministic sha256 hashes for raw access tokens", () => {
    const h1 = hashAccessToken("abc123");
    const h2 = hashAccessToken("abc123");
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
