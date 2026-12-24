import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export function hashAccessToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function generateAccessToken(): { raw: string; hash: string } {
  const raw = randomBytes(24).toString("base64url");
  return { raw, hash: hashAccessToken(raw) };
}

export function signGuestLink(entityId: string, scope: "quote" | "booking", expiresAtUnix: number): string {
  const secret = process.env.HMS_TOKEN_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("HMS_TOKEN_SECRET must be configured (min 16 chars)");
  }
  const payload = `${scope}:${entityId}:${expiresAtUnix}`;
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
}

export function verifyGuestLink(
  token: string,
  expectedScope: "quote" | "booking"
): { entityId: string } | null {
  const secret = process.env.HMS_TOKEN_SECRET;
  if (!secret || secret.length < 16) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  let payload: string;
  try {
    payload = Buffer.from(encodedPayload, "base64url").toString("utf8");
  } catch {
    return null;
  }

  const expectedSig = createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  const segments = payload.split(":");
  if (segments.length !== 3) return null;
  const [scope, entityId, expStr] = segments;
  if (scope !== expectedScope || !entityId || !expStr) return null;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Math.floor(Date.now() / 1000) > exp) return null;

  return { entityId };
}
