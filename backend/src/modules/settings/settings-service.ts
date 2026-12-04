import { prisma } from "../../config/prisma.js";

const DEFAULT_STUDIO_NAME = "Studio Una";
const DEFAULT_REMINDER_TEMPLATE =
  "Olá, {cliente}! Passando para confirmar seu horário hoje às {horario} ({servicos}) no {studio}. Qualquer imprevisto, me avise por aqui!";
const DEFAULT_BIRTHDAY_TEMPLATE =
  "Feliz aniversário, {cliente}! O {studio} deseja um novo ciclo lindo e preparou um mimo especial para você neste mês. Quando quiser agendar, estamos por aqui!";

export class SettingsService {
  public async getSettings() {
    const existing = await prisma.appSetting.findFirst();
    if (existing) {
      return existing;
    }

    return prisma.appSetting.create({
      data: {
        businessName: DEFAULT_STUDIO_NAME,
        whatsappReminderTemplate: DEFAULT_REMINDER_TEMPLATE,
        whatsappBirthdayTemplate: DEFAULT_BIRTHDAY_TEMPLATE,
      },
    });
  }

  public async updateSettings(input: {
    businessName?: string;
    whatsappReminderTemplate?: string;
    whatsappBirthdayTemplate?: string;
  }) {
    const current = await this.getSettings();

    return prisma.appSetting.update({
      where: { id: current.id },
      data: {
        ...(input.businessName !== undefined
          ? { businessName: input.businessName }
          : {}),
        ...(input.whatsappReminderTemplate !== undefined
          ? { whatsappReminderTemplate: input.whatsappReminderTemplate }
          : {}),
        ...(input.whatsappBirthdayTemplate !== undefined
          ? { whatsappBirthdayTemplate: input.whatsappBirthdayTemplate }
          : {}),
      },
    });
  }
}
