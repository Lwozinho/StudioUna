import { z } from "zod";

export const loginBodySchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(6, "A senha deve ter no mínimo 6 caracteres."),
  deviceLabel: z.string().max(100).optional(),
});

export const refreshBodySchema = z.object({
  refreshToken: z.string().min(10, "Refresh token obrigatório."),
});

export const logoutBodySchema = z.object({
  refreshToken: z.string().min(10, "Refresh token obrigatório."),
});

export const changePasswordBodySchema = z.object({
  currentPassword: z.string().min(6, "Informe sua senha atual."),
  newPassword: z
    .string()
    .min(8, "A nova senha deve ter no mínimo 8 caracteres.")
    .max(128)
    .regex(/[A-Z]/, 'Deve conter pelo menos uma letra maiúscula.')
    .regex(/[0-9]/, 'Deve conter pelo menos um número.')
});

export type LoginBody = z.infer<typeof loginBodySchema>;
export type RefreshBody = z.infer<typeof refreshBodySchema>;
export type LogoutBody = z.infer<typeof logoutBodySchema>;
export type ChangePasswordBody = z.infer<typeof changePasswordBodySchema>;
