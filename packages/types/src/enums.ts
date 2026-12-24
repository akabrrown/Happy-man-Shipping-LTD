import { z } from "zod";

export const AppRoleSchema = z.enum([
  "super_admin",
  "ops_manager",
  "uk_warehouse",
  "gh_warehouse",
  "rider",
  "support",
  "finance",
]);
export type AppRole = z.infer<typeof AppRoleSchema>;

export const FreightModeSchema = z.enum(["air", "sea", "undecided"]);
export type FreightMode = z.infer<typeof FreightModeSchema>;

export const CurrencyCodeSchema = z.enum(["GBP", "GHS"]);
export type CurrencyCode = z.infer<typeof CurrencyCodeSchema>;

export const QuoteStatusSchema = z.enum([
  "new",
  "in_review",
  "awaiting_approval",
  "sent",
  "accepted",
  "rejected",
  "expired",
  "converted",
]);
export type QuoteStatus = z.infer<typeof QuoteStatusSchema>;

export const BookingStatusSchema = z.enum([
  "submitted",
  "returned",
  "approved",
  "cancelled",
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const CollectionMethodSchema = z.enum(["dropoff", "pickup"]);
export type CollectionMethod = z.infer<typeof CollectionMethodSchema>;

export const DeliveryMethodSchema = z.enum(["home_delivery", "branch_pickup"]);
export type DeliveryMethod = z.infer<typeof DeliveryMethodSchema>;

export const ShipmentStatusSchema = z.enum([
  "booking_received",
  "received_uk",
  "inspected",
  "dispatched",
  "in_transit",
  "arrived_gh",
  "customs_clearance",
  "ready_for_collection",
  "out_for_delivery",
  "delivered",
  "on_hold",
  "delivery_failed",
  "cancelled",
]);
export type ShipmentStatus = z.infer<typeof ShipmentStatusSchema>;

export const ConsignmentStatusSchema = z.enum([
  "planned",
  "loading",
  "closed",
  "dispatched",
  "in_transit",
  "arrived",
  "completed",
  "delayed",
]);
export type ConsignmentStatus = z.infer<typeof ConsignmentStatusSchema>;

export const DeliveryStatusSchema = z.enum([
  "assigned",
  "out",
  "delivered",
  "failed",
  "rescheduled",
  "cancelled",
]);
export type DeliveryStatus = z.infer<typeof DeliveryStatusSchema>;

export const InvoiceStatusSchema = z.enum([
  "draft",
  "issued",
  "part_paid",
  "paid",
  "void",
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

export const PaymentMethodSchema = z.enum([
  "uk_bank_transfer",
  "gh_bank_transfer",
  "mobile_money",
  "card",
  "cash",
  "online_gateway",
]);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const PaymentStatusSchema = z.enum([
  "pending",
  "succeeded",
  "failed",
  "refunded",
  "partially_refunded",
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const PackageCategorySchema = z.enum([
  "documents",
  "clothing_personal",
  "electronics",
  "household",
  "food_non_perishable",
  "commercial",
  "machinery_tools",
  "vehicle_parts",
  "fragile_high_value",
  "oversized",
  "other",
]);
export type PackageCategory = z.infer<typeof PackageCategorySchema>;

export const SHIPMENT_MILESTONE_ORDER: ShipmentStatus[] = [
  "booking_received",
  "received_uk",
  "inspected",
  "dispatched",
  "in_transit",
  "arrived_gh",
  "customs_clearance",
  "ready_for_collection",
  "out_for_delivery",
  "delivered",
];

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  booking_received: "Booking received",
  received_uk: "Received at UK warehouse",
  inspected: "Inspected and weighed",
  dispatched: "Dispatched from UK",
  in_transit: "In transit",
  arrived_gh: "Arrived in Ghana",
  customs_clearance: "Customs clearance in progress",
  ready_for_collection: "Ready for collection",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  on_hold: "On hold",
  delivery_failed: "Delivery attempted",
  cancelled: "Cancelled",
};
