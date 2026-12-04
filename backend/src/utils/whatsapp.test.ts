import { describe, expect, it } from "vitest";
import {
  buildWhatsAppLink,
  normalizeBrazilPhone,
  renderWhatsAppReminderMessage,
} from "./whatsapp.js";

describe("whatsapp utilities", () => {
  it("normalizes Brazilian phone numbers with DDI 55", () => {
    expect(normalizeBrazilPhone("(11) 99988-7766")).toBe("5511999887766");
    expect(normalizeBrazilPhone("+55 11 99988-7766")).toBe("5511999887766");
  });

  it("renders reminder template variables and builds encoded wa.me URL", () => {
    const message = renderWhatsAppReminderMessage(
      "Olá, {cliente}! Seu horário hoje às {horario} ({servicos}) no {studio}.",
      {
        clientName: "Mariana",
        startsAt: new Date("2026-12-03T17:30:00.000Z"),
        serviceNames: ["Alongamento em Gel", "Nail Art"],
        studioName: "Studio Una",
      },
    );

    expect(message).toBe(
      "Olá, Mariana! Seu horário hoje às 14:30 (Alongamento em Gel, Nail Art) no Studio Una.",
    );

    const url = buildWhatsAppLink("(11) 98765-4321", message);
    expect(url.startsWith("https://wa.me/5511987654321?text=")).toBe(true);
    expect(decodeURIComponent(url.split("?text=")[1] ?? "")).toBe(message);
  });
});
