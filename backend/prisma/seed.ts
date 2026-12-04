import "dotenv/config";
import bcrypt from "bcryptjs";
import { ExpenseCategoryKind, PrismaClient, ProfessionalRole } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_WHATSAPP_TEMPLATE =
  "Olá, {cliente}! Passando para confirmar seu horário hoje às {horario} ({servicos}) no {studio}. Qualquer imprevisto, me avise por aqui!";

const DEFAULT_BIRTHDAY_TEMPLATE =
  "Feliz aniversário, {cliente}! O {studio} deseja um novo ciclo lindo e preparou um mimo especial para você neste mês. Quando quiser agendar, estamos por aqui!";

async function main(): Promise<void> {
  const fallbackPassword = process.env.SEED_ADMIN_PASSWORD ?? "StudioUna123!";
  const dalilaPassword =
    process.env.SEED_ADMIN_DALILA_PASSWORD ?? fallbackPassword;
  const robertaPassword =
    process.env.SEED_ADMIN_ROBERTA_PASSWORD ?? fallbackPassword;

  const admins = [
    {
      name: process.env.SEED_ADMIN_DALILA_NAME ?? "Dalila de Paula",
      email: (
        process.env.SEED_ADMIN_DALILA_EMAIL ?? "dalila@studiouna.com"
      )
        .toLowerCase()
        .trim(),
      password: dalilaPassword,
      specialty: "Nail Design",
    },
    {
      name: process.env.SEED_ADMIN_ROBERTA_NAME ?? "Roberta Mendes",
      email: (
        process.env.SEED_ADMIN_ROBERTA_EMAIL ?? "roberta@studiouna.com"
      )
        .toLowerCase()
        .trim(),
      password: robertaPassword,
      specialty: "Cabeleireira",
    },
  ];

  for (const admin of admins) {
    const passwordHash = await bcrypt.hash(admin.password, 10);
    const user = await prisma.user.upsert({
      where: { email: admin.email },
      update: {},
      create: {
        name: admin.name,
        email: admin.email,
        passwordHash,
      },
    });

    const existingProf = await prisma.professional.findUnique({
      where: { userId: user.id },
    });
    if (!existingProf) {
      await prisma.professional.create({
        data: {
          userId: user.id,
          name: admin.name,
          role: ProfessionalRole.PARTNER,
          specialty: admin.specialty,
          defaultCommissionRateBps: 5000,
        },
      });
    }
  }

  const existingSettings = await prisma.appSetting.findFirst();
  if (!existingSettings) {
    await prisma.appSetting.create({
      data: {
        businessName: "Studio Una",
        whatsappReminderTemplate: DEFAULT_WHATSAPP_TEMPLATE,
        whatsappBirthdayTemplate: DEFAULT_BIRTHDAY_TEMPLATE,
      },
    });
  }

  const defaultCategories: Array<{ name: string; kind: ExpenseCategoryKind }> = [
    { name: "Aluguel e condomínio", kind: ExpenseCategoryKind.FIXED },
    { name: "Energia e internet", kind: ExpenseCategoryKind.FIXED },
    { name: "Insumos de atendimentos", kind: ExpenseCategoryKind.SUPPLY },
    { name: "Descartáveis e esterilização", kind: ExpenseCategoryKind.SUPPLY },
    { name: "Pró-labore e comissões", kind: ExpenseCategoryKind.PRO_LABORE },
    { name: "Marketing e outros", kind: ExpenseCategoryKind.OTHER },
  ];

  for (const category of defaultCategories) {
    await prisma.expenseCategory.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    });
  }

  if (process.env.SEED_SAMPLE_SERVICES === "true") {
    const sampleServices = [
      { name: "Alongamento em Gel", defaultPriceInCents: 18000, defaultDurationMinutes: 150 },
      { name: "Manutenção de Gel", defaultPriceInCents: 13000, defaultDurationMinutes: 105 },
      { name: "Blindagem + Esmaltação em Gel", defaultPriceInCents: 9500, defaultDurationMinutes: 75 },
    ];
    for (const service of sampleServices) {
      await prisma.service.upsert({
        where: { name: service.name },
        update: {},
        create: service,
      });
    }
  }

  console.log("Seed limpo de produção do Studio Una concluído com sucesso.");
}

main()
  .catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
