import { describe, expect, it } from "vitest";
import {
  CreateBookingSchema,
  CreateDataRequestSchema,
  CreateTicketSchema,
  OptionalSignupPhoneSchema,
  PasswordSchema,
  ReplyTicketSchema,
  SavedRecipientSchema,
  SignupPhoneSchema,
  UpdateConsentSchema,
  UpdateCustomerProfileSchema,
  inferCustomerRegion,
  normalizeUkGhPhone,
} from "../schemas";

describe("customer portal schemas", () => {
  it("constrains password length between 8 and 128 characters", () => {
    expect(PasswordSchema.safeParse("short7!").success).toBe(false);
    expect(PasswordSchema.safeParse("a".repeat(129)).success).toBe(false);
    expect(PasswordSchema.safeParse("StrongPassphrase2026!").success).toBe(true);
  });

  it("validates customer profile updates with optional phone and company", () => {
    const valid = UpdateCustomerProfileSchema.safeParse({
      fullName: "Kwame Mensah",
      phone: "+44 7414 463551",
      companyName: "Mensah Imports Ltd",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.phone).toBe("+447414463551");
    }

    const emptyPhone = UpdateCustomerProfileSchema.safeParse({
      fullName: "Ama Boateng",
      phone: "",
      companyName: "",
    });
    expect(emptyPhone.success).toBe(true);

    const badPhone = UpdateCustomerProfileSchema.safeParse({
      fullName: "Ama Boateng",
      phone: "12345",
    });
    expect(badPhone.success).toBe(false);
  });

  it("validates saved Ghana recipients cleanly", () => {
    const valid = SavedRecipientSchema.safeParse({
      fullName: "Kofi Owusu",
      phone: "+233 55 612 1881",
      whatsapp: "+233 55 612 1881",
      addressLine: "House 14, Spintex Road",
      city: "Accra",
      region: "Greater Accra",
      landmark: "Opposite Shell Filling Station",
      digitalAddress: "GA-184-9021",
    });
    expect(valid.success).toBe(true);

    const invalid = SavedRecipientSchema.safeParse({
      fullName: "K",
      phone: "bad",
      addressLine: "x",
      city: "",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates consent updates and defaults purpose to service_updates", () => {
    const parsed = UpdateConsentSchema.safeParse({
      channel: "whatsapp",
      granted: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.purpose).toBe("service_updates");
    }

    expect(
      UpdateConsentSchema.safeParse({
        channel: "telegram",
        granted: true,
      }).success
    ).toBe(false);
  });

  it("validates ticket creation and replies", () => {
    const okTicket = CreateTicketSchema.safeParse({
      category: "delay",
      shipmentId: "2e3b9f50-5e77-41c4-9423-8e4c1d18f5f1",
      message: "Could you confirm whether our container has cleared Tema?",
    });
    expect(okTicket.success).toBe(true);

    expect(
      CreateTicketSchema.safeParse({
        category: "unknown",
        message: "hi",
      }).success
    ).toBe(false);

    expect(ReplyTicketSchema.safeParse({ message: "Thank you, here is the invoice ref." }).success).toBe(true);
    expect(ReplyTicketSchema.safeParse({ message: " " }).success).toBe(false);
  });

  it("validates GDPR / DPA data requests", () => {
    expect(
      CreateDataRequestSchema.safeParse({
        kind: "deletion",
        note: "Please remove my personal profile data.",
      }).success
    ).toBe(true);

    expect(CreateDataRequestSchema.safeParse({ kind: "invalid_kind" }).success).toBe(false);
  });

  it("allows optional saved recipientId on CreateBookingSchema", () => {
    const parsed = CreateBookingSchema.safeParse({
      recipientId: "2e3b9f50-5e77-41c4-9423-8e4c1d18f5f1",
      senderName: "Kwame Mensah",
      senderPhone: "+447414463551",
      recipientName: "Kofi Owusu",
      recipientPhone: "+233556121881",
      recipientAddressLine: "House 14, Spintex Road",
      recipientCity: "Accra",
      collectionMethod: "dropoff",
      deliveryMethod: "home_delivery",
      freightMode: "sea",
      packageDescription: "2 barrels household goods",
      packageCategory: "household",
      inventoryItems: [{ description: "Bedding and cookware", quantity: 2 }],
      termsAccepted: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.recipientId).toBe("2e3b9f50-5e77-41c4-9423-8e4c1d18f5f1");
    }
  });

  it("enforces strict UK (+44) and Ghana (+233) country codes on signup phone", () => {
    expect(normalizeUkGhPhone("+44", "07414 463551")).toBe("+447414463551");
    expect(normalizeUkGhPhone("+233", "055 612 1881")).toBe("+233556121881");
    expect(normalizeUkGhPhone("+44", "+233 55 612 1881")).toBe("+233556121881");
    expect(normalizeUkGhPhone("+44", "+1 415 555 2671")).toBe("+14155552671");

    expect(SignupPhoneSchema.safeParse("+447414463551").success).toBe(true);
    expect(SignupPhoneSchema.safeParse("+233556121881").success).toBe(true);
    expect(SignupPhoneSchema.safeParse("+14155552671").success).toBe(false);
    expect(SignupPhoneSchema.safeParse("+2348012345678").success).toBe(false);
    expect(SignupPhoneSchema.safeParse("07414463551").success).toBe(false);
    expect(SignupPhoneSchema.safeParse("+2330556121881").success).toBe(false);
    expect(OptionalSignupPhoneSchema.safeParse("").success).toBe(true);
  });

  it("infers UK (GB) vs Ghana (GH) portal region from explicit preference or phone code", () => {
    expect(inferCustomerRegion("+233556121881")).toBe("GH");
    expect(inferCustomerRegion("+447414463551")).toBe("GB");
    expect(inferCustomerRegion("0556121881")).toBe("GH");
    expect(inferCustomerRegion("07414463551")).toBe("GB");
    expect(inferCustomerRegion(null)).toBe("GB");
    // Explicit user preference overrides phone country code (e.g. UK diaspora travelling in Ghana)
    expect(inferCustomerRegion("+447414463551", "GH")).toBe("GH");
    expect(inferCustomerRegion("+233556121881", "GB")).toBe("GB");
  });
});
