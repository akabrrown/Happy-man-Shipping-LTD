const TRACKING_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Normalises and validates an HMS tracking number (`HMS-` + 8 body chars + 1 check char)
 * matching `public.gen_tracking_no()` in `05_HMS_Schema.sql`.
 */
export function normalizeTrackingNo(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

export function computeTrackingCheckChar(body: string): string | null {
  if (body.length !== 8) return null;
  let acc = 0;
  for (let i = 0; i < 8; i++) {
    const ch = body[i];
    if (!ch) return null;
    const idx = TRACKING_ALPHABET.indexOf(ch);
    if (idx === -1) return null;
    acc += idx * (i + 1);
  }
  return TRACKING_ALPHABET[acc % 32] ?? null;
}

export function isValidTrackingNo(input: string): boolean {
  const normalized = normalizeTrackingNo(input);
  if (!normalized.startsWith("HMS-") || normalized.length !== 13) {
    return false;
  }
  const body = normalized.slice(4, 12);
  const checkChar = normalized[12];
  const expected = computeTrackingCheckChar(body);
  return expected !== null && checkChar === expected;
}

export function formatMoney(minorUnits: number, currency: "GBP" | "GHS"): string {
  const major = minorUnits / 100;
  if (currency === "GBP") {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(major);
  }
  return `GHS ${major.toFixed(2)}`;
}
