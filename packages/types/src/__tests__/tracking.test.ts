import { describe, expect, it } from "vitest";
import {
  computeTrackingCheckChar,
  formatMoney,
  isValidTrackingNo,
  normalizeTrackingNo,
} from "../tracking";
import { CreateQuoteSchema } from "../schemas";

describe("tracking number validation", () => {
  it("accepts a valid HMS tracking number with matching check character", () => {
    const body = "7K3QX9PD";
    const check = computeTrackingCheckChar(body);
    expect(check).not.toBeNull();
    const valid = `HMS-${body}${check}`;
    expect(isValidTrackingNo(valid)).toBe(true);
    expect(isValidTrackingNo(`  hms-${body.toLowerCase()}${check} `)).toBe(true);
  });

  it("rejects look-alike characters (O, 0, I, 1) and tampered check digits", () => {
    expect(isValidTrackingNo("HMS-7K3OX9PD2")).toBe(false);
    expect(isValidTrackingNo("HMS-7K30X9PD2")).toBe(false);
    expect(isValidTrackingNo("HMS-7K3IX9PD2")).toBe(false);
    expect(isValidTrackingNo("HMS-7K31X9PD2")).toBe(false);

    const body = "7K3QX9PD";
    const check = computeTrackingCheckChar(body)!;
    const wrongCheck = check === "A" ? "B" : "A";
    expect(isValidTrackingNo(`HMS-${body}${wrongCheck}`)).toBe(false);
  });

  it("normalises whitespace and casing", () => {
    expect(normalizeTrackingNo("  hms-7k3qx9pd2 ")).toBe("HMS-7K3QX9PD2");
  });
});

describe("money formatting", () => {
  it("formats minor units accurately for GBP and GHS", () => {
    expect(formatMoney(12550, "GBP")).toBe("£125.50");
    expect(formatMoney(45000, "GHS")).toBe("GHS 450.00");
  });
});

describe("CreateQuoteSchema", () => {
  it("requires shipping terms acceptance and validates UK/Ghana phone numbers", () => {
    const invalid = CreateQuoteSchema.safeParse({
      contactName: "Kwame Mensah",
      contactPhone: "+447414463551",
      originCity: "London",
      destinationCity: "Accra",
      freightMode: "sea",
      itemDescription: "Two barrels of personal effects",
      termsAccepted: false,
    });
    expect(invalid.success).toBe(false);

    const valid = CreateQuoteSchema.safeParse({
      contactName: "Kwame Mensah",
      contactPhone: "+233556121881",
      originCity: "Luton",
      destinationCity: "Kumasi",
      freightMode: "sea",
      itemDescription: "Two barrels of personal effects",
      termsAccepted: true,
      whatsappOptIn: true,
    });
    expect(valid.success).toBe(true);
  });
});
