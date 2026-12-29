export interface NotificationPayload {
  trackingNo?: string;
  quoteRef?: string;
  status?: string;
  reason?: string;
  estimatedArrival?: string;
  amountFormatted?: string;
  actionUrl?: string;
  baseUrl?: string;
}

export interface RenderedMessage {
  subject: string;
  text: string;
  trackingUrl: string;
}

export interface WhatsAppTemplateComponent {
  type: "body" | "button";
  sub_type?: "url";
  index?: string;
  parameters: Array<{ type: "text"; text: string }>;
}

export interface WhatsAppTemplateRequest {
  messaging_product: "whatsapp";
  to: string;
  type: "template";
  template: {
    name: string;
    language: { code: string };
    components: WhatsAppTemplateComponent[];
  };
}

const DEFAULT_WEB_URL = "https://happymenshipping.co.uk";

export function buildTrackingUrl(trackingNo?: string, baseUrl?: string): string {
  const origin = (baseUrl?.trim() || DEFAULT_WEB_URL).replace(/\/+$/, "");
  if (!trackingNo || !trackingNo.trim()) {
    return `${origin}/track`;
  }
  return `${origin}/track/${encodeURIComponent(trackingNo.trim().toUpperCase())}`;
}

/**
 * Renders customer-safe status & event messages with a 1-tap tracking link.
 * Security rule (TDD T18): WhatsApp/SMS templates carry tracking number and status only;
 * never include street addresses or item prices in short messaging channels.
 */
export function renderNotificationMessage(
  template: string,
  payload: NotificationPayload
): RenderedMessage {
  const ref = payload.trackingNo?.trim().toUpperCase() ?? payload.quoteRef ?? "your shipment";
  const trackingUrl = buildTrackingUrl(payload.trackingNo, payload.baseUrl);
  const origin = (payload.baseUrl?.trim() || DEFAULT_WEB_URL).replace(/\/+$/, "");

  switch (template) {
    case "quote_submitted":
      return {
        subject: `Quote request ${ref} received — Happy Men Shipping`,
        text: `Happy Men Shipping: We received your quote request (${ref}). Our team will reply within 4 working hours (Mon-Sat 8am-5pm GMT/BST).`,
        trackingUrl,
      };
    case "quote_sent":
      return {
        subject: `Your shipping quote ${ref} is ready`,
        text: `Happy Men Shipping: Your quote ${ref} is ready. Review and accept online: ${payload.actionUrl ?? `${origin}/quote`}`,
        trackingUrl,
      };
    case "booking_confirmed":
    case "booking_approved":
    case "status_booking_received":
      return {
        subject: `Booking confirmed (${ref})`,
        text: `Happy Men Shipping: Booking approved and confirmed. Tracking number: ${ref}. Track live: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_received_uk":
      return {
        subject: `Received at UK warehouse (${ref})`,
        text: `Happy Men Shipping: Your parcel ${ref} has been scanned into our UK warehouse (LU7 9HL). Track live: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_inspected":
      return {
        subject: `Inspected & ready for loading (${ref})`,
        text: `Happy Men Shipping: Your parcel ${ref} has been inspected and prepared for UK departure. Track live: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_dispatched":
    case "status_in_transit":
      return {
        subject: `Dispatched from UK (${ref})`,
        text: `Happy Men Shipping: Your shipment ${ref} has departed the UK on its way to Ghana. Track live: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_arrived_gh":
      return {
        subject: `Arrived in Ghana (${ref})`,
        text: `Good news: your parcel ${ref} has arrived in Ghana and is moving into clearance. Track live: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_customs_clearance":
      return {
        subject: `Customs clearance update (${ref})`,
        text: `Happy Men Shipping: Your parcel ${ref} is clearing Ghana customs at Tema/Kotoka. Track live: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_ready_for_collection":
      return {
        subject: `Ready for collection (${ref})`,
        text: `Happy Men Shipping: Your parcel ${ref} is ready at our Nsawam Adoagyiri branch (Mon-Sat 8am-5pm GMT). Track live: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_out_for_delivery":
      return {
        subject: `Out for delivery today (${ref})`,
        text: `Your parcel ${ref} is out for delivery today in Ghana. Keep your phone on or call +233556121881. Track live: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_delivered":
      return {
        subject: `Delivered (${ref})`,
        text: `Happy Men Shipping: Your parcel ${ref} has been delivered with proof of handover. View status: ${trackingUrl}`,
        trackingUrl,
      };
    case "status_on_hold":
    case "delay_alert":
      return {
        subject: `Update on shipment ${ref}`,
        text: `Your parcel ${ref} is delayed (${payload.reason ?? "operational hold"}).${payload.estimatedArrival ? ` New estimate: ${payload.estimatedArrival}.` : ""} Track: ${trackingUrl} or WhatsApp +447414463551.`,
        trackingUrl,
      };
    case "invoice_issued":
    case "balance_reminder":
      return {
        subject: `Invoice / balance notice (${ref})`,
        text: `A balance${payload.amountFormatted ? ` of ${payload.amountFormatted}` : ""} is due on ${ref} before delivery. Pay in your portal (${origin}/account/invoices) or WhatsApp +447414463551.`,
        trackingUrl,
      };
    case "payment_received":
      return {
        subject: `Payment received (${ref})`,
        text: `Happy Men Shipping: Payment received for ${ref}. Track live: ${trackingUrl}`,
        trackingUrl,
      };
    default:
      return {
        subject: `Shipment update (${ref})`,
        text: `Happy Men Shipping: Status update for ${ref}. Track live: ${trackingUrl}`,
        trackingUrl,
      };
  }
}

/**
 * Builds a Meta WhatsApp Business Cloud API template payload containing
 * the tracking number body parameter and a 1-tap dynamic URL button parameter
 * pointing straight to /track/<trackingNo>.
 */
export function buildWhatsAppTemplateRequest(params: {
  to: string;
  template: string;
  payload: NotificationPayload;
}): WhatsAppTemplateRequest {
  const normalizedPhone = params.to.replace(/[^\d]/g, "");
  const trackingNo = params.payload.trackingNo?.trim().toUpperCase();
  const ref = trackingNo ?? params.payload.quoteRef ?? "HMS";
  const trackingUrl = buildTrackingUrl(trackingNo, params.payload.baseUrl);

  const components: WhatsAppTemplateComponent[] = [
    {
      type: "body",
      parameters: [
        { type: "text", text: ref },
        { type: "text", text: trackingUrl },
      ],
    },
  ];

  if (trackingNo) {
    components.push({
      type: "button",
      sub_type: "url",
      index: "0",
      parameters: [{ type: "text", text: trackingNo }],
    });
  }

  return {
    messaging_product: "whatsapp",
    to: normalizedPhone,
    type: "template",
    template: {
      name: params.template,
      language: { code: "en_GB" },
      components,
    },
  };
}
