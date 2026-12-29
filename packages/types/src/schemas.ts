import { z } from "zod";
import {
  CollectionMethodSchema,
  CurrencyCodeSchema,
  DeliveryMethodSchema,
  FreightModeSchema,
  PackageCategorySchema,
  PaymentMethodSchema,
  ShipmentStatusSchema,
} from "./enums";
import { isValidTrackingNo } from "./tracking";

const UK_OR_GH_PHONE_REGEX = /^(\+44\d{9,10}|0\d{9,10}|\+233\d{9})$/;

export const PhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .refine((v) => UK_OR_GH_PHONE_REGEX.test(v), {
    message: "Enter a valid UK (+44 / 07...) or Ghana (+233 / 0...) phone number",
  });

export const TrackingNoSchema = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .refine((v) => isValidTrackingNo(v), {
    message: "Enter a valid tracking number (for example HMS-7K3QX9PD2)",
  });

export const CreateQuoteSchema = z.object({
  contactName: z.string().trim().min(2, "Enter your full name").max(120),
  contactPhone: PhoneSchema,
  contactEmail: z.string().trim().email("Enter a valid email address").optional().or(z.literal("")),
  originCity: z.string().trim().min(2, "Enter UK origin town or city").max(100),
  destinationCity: z.string().trim().min(2, "Enter Ghana destination town or city").max(100),
  destinationRegion: z.string().trim().max(100).optional(),
  freightMode: FreightModeSchema.default("undecided"),
  itemDescription: z.string().trim().min(5, "Describe the items you are sending").max(2000),
  quantity: z.coerce.number().int().positive().max(10000).optional(),
  estWeightKg: z.coerce.number().positive().max(50000).optional(),
  estDimensions: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2000).optional(),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: "You must accept the shipping terms before submitting" }),
  }),
  whatsappOptIn: z.boolean().default(false),
  smsOptIn: z.boolean().default(false),
  turnstileToken: z.string().optional(),
  honeypot: z.string().max(0).optional(),
});
export type CreateQuoteInput = z.infer<typeof CreateQuoteSchema>;

export const PriceQuoteSchema = z.object({
  priceMinor: z.number().int().nonnegative(),
  currency: CurrencyCodeSchema,
  priceNote: z.string().trim().max(1000).optional(),
  expiresAt: z.string().datetime(),
  followUpAt: z.string().datetime().optional(),
});

export const InventoryItemInputSchema = z.object({
  description: z.string().trim().min(2).max(200),
  quantity: z.coerce.number().positive().max(10000),
  unitValueMinor: z.coerce.number().int().nonnegative().optional(),
  currency: CurrencyCodeSchema.optional(),
  condition: z.enum(["new", "used"]).optional(),
});

export const CreateBookingSchema = z.object({
  quoteId: z.string().uuid().optional(),
  recipientId: z.string().uuid().optional(),
  senderName: z.string().trim().min(2).max(120),
  senderPhone: PhoneSchema,
  senderEmail: z.string().trim().email().optional().or(z.literal("")),
  pickupAddress: z
    .object({
      line1: z.string().trim().min(3).max(200),
      line2: z.string().trim().max(200).optional(),
      city: z.string().trim().min(2).max(100),
      postcode: z.string().trim().min(3).max(20),
    })
    .optional(),
  recipientName: z.string().trim().min(2).max(120),
  recipientPhone: PhoneSchema,
  recipientWhatsapp: PhoneSchema.optional(),
  recipientAddressLine: z.string().trim().min(3).max(250),
  recipientCity: z.string().trim().min(2).max(100),
  recipientRegion: z.string().trim().max(100).optional(),
  recipientLandmark: z.string().trim().max(200).optional(),
  recipientDigitalAddress: z.string().trim().max(40).optional(),
  collectionMethod: CollectionMethodSchema,
  deliveryMethod: DeliveryMethodSchema.default("home_delivery"),
  freightMode: FreightModeSchema.default("undecided"),
  packageDescription: z.string().trim().min(3).max(1000),
  packageCategory: PackageCategorySchema.default("clothing_personal"),
  inventoryItems: z.array(InventoryItemInputSchema).min(1, "Add at least one item to the shipper's inventory"),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: "You must accept the shipping terms" }),
  }),
  whatsappOptIn: z.boolean().default(false),
  smsOptIn: z.boolean().default(false),
});
export type CreateBookingInput = z.infer<typeof CreateBookingSchema>;

export const StatusTransitionInputSchema = z.object({
  to: ShipmentStatusSchema,
  place: z.string().trim().max(120).optional(),
  publicPlace: z.string().trim().max(120).optional(),
  note: z.string().trim().max(1000).optional(),
  overrideReason: z.string().trim().min(5).max(500).optional(),
});

export const SubmitPodSchema = z
  .object({
    recipientName: z.string().trim().min(2).max(120),
    recipientPhone: PhoneSchema,
    signaturePath: z.string().trim().min(1).optional(),
    typedNameFallback: z.string().trim().min(2).max(120).optional(),
    photoPath: z.string().trim().min(1),
    deliveredAt: z.string().datetime(),
    clientEventId: z.string().uuid(),
    scannedPackageIds: z.array(z.string().uuid()).min(1),
    pinCode: z.string().trim().length(4).optional(),
  })
  .refine((v) => Boolean(v.signaturePath || v.typedNameFallback), {
    message: "Capture a signature or enter a typed-name fallback",
  });

export const RecordManualPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  method: PaymentMethodSchema,
  amountMinor: z.number().int().positive(),
  currency: CurrencyCodeSchema,
  fxPair: z.string().trim().max(12).optional(),
  fxRate: z.number().positive().optional(),
  reference: z.string().trim().min(2).max(120),
  proofPath: z.string().trim().optional(),
});

export const PublicTrackResponseSchema = z.object({
  trackingNo: z.string(),
  currentStatus: ShipmentStatusSchema,
  freightMode: FreightModeSchema,
  estimatedArrival: z.string().nullable(),
  history: z.array(
    z.object({
      status: ShipmentStatusSchema,
      at: z.string(),
      place: z.string().nullable(),
    })
  ),
});
export type PublicTrackResponse = z.infer<typeof PublicTrackResponseSchema>;

export const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password cannot exceed 128 characters");

export const OptionalPhoneSchema = z
  .union([PhoneSchema, z.literal("")])
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

export const UK_GH_COUNTRY_CODES = ["+44", "+233"] as const;
export type UkGhCountryCode = (typeof UK_GH_COUNTRY_CODES)[number];

const STRICT_UK_GH_E164_REGEX = /^(\+44[1-9]\d{8,9}|\+233[1-9]\d{8})$/;

/**
 * Combines a selected UK (+44) or Ghana (+233) country code with a local phone input.
 * If the user pastes a full international number starting with "+", preserves its country code
 * so non-UK/GH codes are rejected cleanly by SignupPhoneSchema.
 */
export function normalizeUkGhPhone(countryCode: UkGhCountryCode, rawInput: string): string {
  const cleaned = rawInput.trim().replace(/[\s()-]/g, "");
  if (!cleaned) return "";
  if (cleaned.startsWith("+")) {
    return cleaned;
  }
  const withoutLeadingZero = cleaned.startsWith("0") ? cleaned.slice(1) : cleaned;
  return `${countryCode}${withoutLeadingZero}`;
}

export const SignupPhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .refine((v) => v.startsWith("+44") || v.startsWith("+233"), {
    message: "Only UK (+44) and Ghana (+233) country codes are supported",
  })
  .refine((v) => STRICT_UK_GH_E164_REGEX.test(v), {
    message: "Enter a valid UK (+44, 9–10 digits) or Ghana (+233, 9 digits) phone number",
  });

export const OptionalSignupPhoneSchema = z
  .union([SignupPhoneSchema, z.literal("")])
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

export type CustomerRegion = "GB" | "GH";

/**
 * Determines whether a customer's default portal experience is UK (GB) or Ghana (GH).
 * An explicit user preference always wins so diaspora customers travelling between
 * the UK and Ghana can switch freely without losing access to any feature.
 */
export function inferCustomerRegion(
  phone?: string | null,
  explicitRegion?: string | null
): CustomerRegion {
  if (explicitRegion === "GH" || explicitRegion === "GB") {
    return explicitRegion;
  }
  const cleaned = (phone ?? "").trim().replace(/[\s()-]/g, "");
  if (
    cleaned.startsWith("+233") ||
    cleaned.startsWith("233") ||
    /^0[25]\d{8}$/.test(cleaned)
  ) {
    return "GH";
  }
  return "GB";
}

export const UpdateCustomerProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  phone: OptionalPhoneSchema,
  companyName: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});
export type UpdateCustomerProfileInput = z.infer<typeof UpdateCustomerProfileSchema>;

export const SavedRecipientSchema = z.object({
  fullName: z.string().trim().min(2, "Enter recipient full name").max(120),
  phone: PhoneSchema,
  whatsapp: OptionalPhoneSchema,
  addressLine: z.string().trim().min(3, "Enter street or house description").max(250),
  city: z.string().trim().min(2, "Enter Ghana city or town").max(100),
  region: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  landmark: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  digitalAddress: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});
export type SavedRecipientInput = z.infer<typeof SavedRecipientSchema>;

export const SavedAddressSchema = z.object({
  label: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  line1: z.string().trim().min(3, "Enter street address").max(200),
  line2: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  city: z.string().trim().min(2, "Enter town or city").max(100),
  region: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  postcode: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  country: z.enum(["GB", "GH"]).default("GB"),
  landmark: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  digitalAddress: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});
export type SavedAddressInput = z.infer<typeof SavedAddressSchema>;

export const UpdateConsentSchema = z.object({
  channel: z.enum(["whatsapp", "sms", "email"]),
  purpose: z.enum(["service_updates", "marketing"]).default("service_updates"),
  granted: z.boolean(),
});
export type UpdateConsentInput = z.infer<typeof UpdateConsentSchema>;

export const TicketCategorySchema = z.enum([
  "delay",
  "damage",
  "missing_item",
  "payment",
  "other",
]);

export const CreateTicketSchema = z.object({
  category: TicketCategorySchema.default("other"),
  shipmentId: z
    .union([z.string().uuid(), z.literal("")])
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  message: z
    .string()
    .trim()
    .min(5, "Describe the issue in at least 5 characters")
    .max(2000, "Keep the message under 2,000 characters"),
});
export type CreateTicketInput = z.infer<typeof CreateTicketSchema>;

export const ReplyTicketSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, "Enter a reply message")
    .max(2000, "Keep the message under 2,000 characters"),
});
export type ReplyTicketInput = z.infer<typeof ReplyTicketSchema>;

export const CreateDataRequestSchema = z.object({
  kind: z.enum(["deletion", "export", "withdraw_consent", "correction"]),
  note: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});
export type CreateDataRequestInput = z.infer<typeof CreateDataRequestSchema>;
