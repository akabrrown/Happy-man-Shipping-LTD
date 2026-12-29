import {
  buildWhatsAppTemplateRequest,
  renderNotificationMessage,
  type NotificationPayload,
} from "./templates";

export interface SendResult {
  ok: boolean;
  providerRef?: string;
  error?: string;
}

function getEnv(): Record<string, string | undefined> {
  return (
    (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process
      ?.env ?? {}
  );
}

export async function sendEmailViaResend(params: {
  to: string;
  template: string;
  payload: NotificationPayload;
}): Promise<SendResult> {
  const env = getEnv();
  const apiKey = env.RESEND_API_KEY;
  const from = env.HMS_EMAIL_FROM ?? "Happy Men Shipping <bookings@happymenshipping.co.uk>";
  if (!apiKey) {
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }

  const { subject, text } = renderNotificationMessage(params.template, {
    ...params.payload,
    baseUrl: params.payload.baseUrl ?? env.NEXT_PUBLIC_WEB_URL,
  });
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [params.to], subject, text }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    return { ok: false, error: `Resend HTTP ${res.status}: ${body.slice(0, 200)}` };
  }
  const data = (await res.json()) as { id?: string };
  return { ok: true, providerRef: data.id };
}

export async function sendWhatsAppTemplate(params: {
  to: string;
  template: string;
  payload: NotificationPayload;
}): Promise<SendResult> {
  const env = getEnv();
  const token = env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) {
    return { ok: false, error: "WhatsApp Business API credentials not configured" };
  }

  const enrichedPayload: NotificationPayload = {
    ...params.payload,
    baseUrl: params.payload.baseUrl ?? env.NEXT_PUBLIC_WEB_URL,
  };
  const normalizedPhone = params.to.replace(/[^\d]/g, "");

  // Optional sandbox text mode (with 1-tap clickable tracking link preview) when Meta templates are pending review
  const useTextFallback = env.WHATSAPP_USE_TEXT_FALLBACK === "true";
  const bodyPayload = useTextFallback
    ? {
        messaging_product: "whatsapp",
        to: normalizedPhone,
        type: "text",
        text: {
          preview_url: true,
          body: renderNotificationMessage(params.template, enrichedPayload).text,
        },
      }
    : buildWhatsAppTemplateRequest({
        to: params.to,
        template: params.template,
        payload: enrichedPayload,
      });

  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(bodyPayload),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    return { ok: false, error: `WhatsApp HTTP ${res.status}: ${body.slice(0, 200)}` };
  }
  const data = (await res.json()) as { messages?: Array<{ id?: string }> };
  return { ok: true, providerRef: data.messages?.[0]?.id };
}

export async function sendSmsAdapter(params: {
  to: string;
  template: string;
  payload: NotificationPayload;
}): Promise<SendResult> {
  const env = getEnv();
  const isGhana = params.to.startsWith("+233") || params.to.startsWith("233");
  const apiKey = isGhana ? env.SMS_GH_API_KEY : env.SMS_UK_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      error: isGhana ? "SMS_GH_API_KEY not configured" : "SMS_UK_API_KEY not configured",
    };
  }
  // Provider-specific HTTP dispatch is wired here once UK/Ghana SMS vendor is confirmed.
  const { text } = renderNotificationMessage(params.template, {
    ...params.payload,
    baseUrl: params.payload.baseUrl ?? env.NEXT_PUBLIC_WEB_URL,
  });
  void text;
  return { ok: false, error: "SMS vendor endpoint pending client confirmation" };
}
