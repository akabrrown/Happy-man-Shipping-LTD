export interface NotificationPayload {
  trackingNo?: string;
  quoteRef?: string;
  status?: string;
  reason?: string;
  estimatedArrival?: string;
  amountFormatted?: string;
  actionUrl?: string;
}

export interface RenderedMessage {
  subject: string;
  text: string;
}

/**
 * Renders customer-safe status & event messages.
 * Security rule (TDD T18): WhatsApp/SMS templates carry tracking number and status only;
 * never include street addresses or item prices in short messaging channels.
 */
export function renderNotificationMessage(
  template: string,
  payload: NotificationPayload
): RenderedMessage {
  const ref = payload.trackingNo ?? payload.quoteRef ?? "your shipment";
  const trackUrl = payload.trackingNo
    ? `https://happymenshipping.co.uk/track/${payload.trackingNo}`
    : "https://happymenshipping.co.uk/track";

  switch (template) {
    case "quote_submitted":
      return {
        subject: `Quote request ${ref} received — Happy Men Shipping`,
        text: `Happy Men Shipping: We received your quote request (${ref}). Our team will reply within 4 working hours (Mon-Sat 8am-5pm).`,
      };
    case "quote_sent":
      return {
        subject: `Your shipping quote ${ref} is ready`,
        text: `Happy Men Shipping: Your quote ${ref} is ready. Review and accept online: ${payload.actionUrl ?? "https://happymenshipping.co.uk/quote"}`,
      };
    case "booking_confirmed":
    case "status_booking_received":
      return {
        subject: `Booking confirmed (${ref})`,
        text: `Happy Men Shipping: Booking confirmed. Your tracking number is ${ref}. Track it at ${trackUrl}`,
      };
    case "status_received_uk":
      return {
        subject: `Received at UK warehouse (${ref})`,
        text: `Happy Men Shipping: Your parcel ${ref} has been received at our UK warehouse. Track progress at ${trackUrl}`,
      };
    case "status_dispatched":
    case "status_in_transit":
      return {
        subject: `Dispatched from UK (${ref})`,
        text: `Happy Men Shipping: Your shipment ${ref} has departed the UK. Track progress at ${trackUrl}`,
      };
    case "status_arrived_gh":
      return {
        subject: `Arrived in Ghana (${ref})`,
        text: `Good news: your parcel ${ref} has arrived in Ghana and is being prepared for delivery. We will message you when it is out for delivery.`,
      };
    case "status_ready_for_collection":
      return {
        subject: `Ready for collection (${ref})`,
        text: `Happy Men Shipping: Your parcel ${ref} is ready for collection at our Nsawam Adoagyiri branch (Mon-Sat 8am-5pm).`,
      };
    case "status_out_for_delivery":
      return {
        subject: `Out for delivery today (${ref})`,
        text: `Your parcel ${ref} is out for delivery today. Please keep your phone on. Reply HELP or call +233556121881 if you need us.`,
      };
    case "status_delivered":
      return {
        subject: `Delivered (${ref})`,
        text: `Happy Men Shipping: Your parcel ${ref} has been delivered. Thank you for shipping with us.`,
      };
    case "status_on_hold":
    case "delay_alert":
      return {
        subject: `Update on shipment ${ref}`,
        text: `Your parcel ${ref} is delayed. We are sorry. Reason: ${payload.reason ?? "operational hold"}.${payload.estimatedArrival ? ` New estimate: ${payload.estimatedArrival}.` : ""} Call or WhatsApp us on +447414463551.`,
      };
    case "invoice_issued":
    case "balance_reminder":
      return {
        subject: `Invoice / balance notice (${ref})`,
        text: `A balance${payload.amountFormatted ? ` of ${payload.amountFormatted}` : ""} is due on ${ref} before delivery. Pay online or contact us on +447414463551.`,
      };
    case "payment_received":
      return {
        subject: `Payment received (${ref})`,
        text: `Happy Men Shipping: Payment received for ${ref}. Your receipt is ready in your portal.`,
      };
    default:
      return {
        subject: `Shipment update (${ref})`,
        text: `Happy Men Shipping: Status update for ${ref}. Track at ${trackUrl}`,
      };
  }
}
