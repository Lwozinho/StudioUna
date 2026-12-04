import { formatTimeBrazil } from "./date.js";

export interface ReminderTemplateData {
  clientName: string;
  startsAt: Date;
  serviceNames: string[];
  studioName: string;
}

export function normalizeBrazilPhone(rawPhone: string): string {
  const digitsOnly = rawPhone.replace(/\D/g, "");
  if (digitsOnly.startsWith("55") && digitsOnly.length >= 12) {
    return digitsOnly;
  }
  return `55${digitsOnly}`;
}

export function renderWhatsAppReminderMessage(
  template: string,
  data: ReminderTemplateData,
): string {
  const formattedTime = formatTimeBrazil(data.startsAt);
  const formattedServices = data.serviceNames.join(", ");

  return template
    .replaceAll("{cliente}", data.clientName)
    .replaceAll("{horario}", formattedTime)
    .replaceAll("{servicos}", formattedServices)
    .replaceAll("{studio}", data.studioName);
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const normalizedPhone = normalizeBrazilPhone(phone);
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${normalizedPhone}?text=${encodedMessage}`;
}
