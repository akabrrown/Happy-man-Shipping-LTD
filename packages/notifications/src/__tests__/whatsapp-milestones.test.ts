import { describe, expect, it } from "vitest";
import {
  buildTrackingUrl,
  buildWhatsAppTemplateRequest,
  renderNotificationMessage,
} from "../templates";

describe("WhatsApp milestone alerts & 1-tap tracking links", () => {
  it("builds clean 1-tap tracking URLs respecting custom base URLs", () => {
    expect(buildTrackingUrl("hms-7k3qx9pd2", "https://happymanshipping.vercel.app/")).toBe(
      "https://happymanshipping.vercel.app/track/HMS-7K3QX9PD2"
    );
    expect(buildTrackingUrl(undefined, "https://happymenshipping.co.uk")).toBe(
      "https://happymenshipping.co.uk/track"
    );
  });

  it("includes the 1-tap tracking link across every core UK-to-Ghana milestone", () => {
    const milestones = [
      "booking_approved",
      "status_received_uk",
      "status_dispatched",
      "status_arrived_gh",
      "status_customs_clearance",
      "status_ready_for_collection",
      "status_out_for_delivery",
      "status_delivered",
    ];

    for (const template of milestones) {
      const rendered = renderNotificationMessage(template, {
        trackingNo: "HMS-7K3QX9PD2",
        baseUrl: "https://happymenshipping.co.uk",
      });
      expect(rendered.text).toContain("HMS-7K3QX9PD2");
      expect(rendered.text).toContain("https://happymenshipping.co.uk/track/HMS-7K3QX9PD2");
    }
  });

  it("constructs Meta WhatsApp Cloud API template payloads with 1-tap URL button", () => {
    const req = buildWhatsAppTemplateRequest({
      to: "+233 55 612 1881",
      template: "status_arrived_gh",
      payload: {
        trackingNo: "HMS-7K3QX9PD2",
        baseUrl: "https://happymenshipping.co.uk",
      },
    });

    expect(req.messaging_product).toBe("whatsapp");
    expect(req.to).toBe("233556121881");
    expect(req.type).toBe("template");
    expect(req.template.name).toBe("status_arrived_gh");

    const bodyComp = req.template.components.find((c) => c.type === "body");
    const buttonComp = req.template.components.find((c) => c.type === "button");
    expect(bodyComp?.parameters[0]?.text).toBe("HMS-7K3QX9PD2");
    expect(buttonComp?.sub_type).toBe("url");
    expect(buttonComp?.parameters[0]?.text).toBe("HMS-7K3QX9PD2");
  });
});
