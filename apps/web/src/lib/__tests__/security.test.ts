import { describe, expect, it } from "vitest";
import { checkDistributedRateLimit, checkRateLimit, hashIp } from "../security";

describe("rate limiting and IP hashing", () => {
  it("enforces in-memory rate limits cleanly within the window", () => {
    const key = `unit-test-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("falls back to memory cleanly when Upstash Redis is unconfigured", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    const res = await checkDistributedRateLimit(`dist-${Date.now()}`, 5, 60_000);
    expect(res.allowed).toBe(true);
    expect(res.source).toBe("memory");
  });

  it("hashes IP addresses deterministically to 16 hex chars", () => {
    const h = hashIp("192.0.2.1");
    expect(h).toHaveLength(16);
    expect(h).toBe(hashIp("192.0.2.1"));
    expect(h).not.toBe(hashIp("192.0.2.2"));
  });
});
