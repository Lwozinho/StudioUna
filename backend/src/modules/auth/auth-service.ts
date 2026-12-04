import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../errors/app-error.js";

export interface AuthenticatedUserDto {
  id: string;
  name: string;
  email: string;
}

export interface SessionTokensResult {
  user: AuthenticatedUserDto;
  refreshToken: string;
}

function hashRefreshToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

async function issueRefreshToken(
  userId: string,
  deviceLabel?: string,
): Promise<string> {
  const rawToken = crypto.randomBytes(48).toString("hex");
  const tokenHash = hashRefreshToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.REFRESH_TOKEN_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  );

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      deviceLabel: deviceLabel ?? null,
      expiresAt,
    },
  });

  return rawToken;
}

export class AuthService {
  public async login(
    email: string,
    password: string,
    deviceLabel?: string,
  ): Promise<SessionTokensResult> {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      throw new AppError("E-mail ou senha inválidos.", 401, "INVALID_CREDENTIALS");
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError("E-mail ou senha inválidos.", 401, "INVALID_CREDENTIALS");
    }

    const refreshToken = await issueRefreshToken(user.id, deviceLabel);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      refreshToken,
    };
  }

  public async rotateRefreshToken(rawToken: string): Promise<SessionTokensResult> {
    const tokenHash = hashRefreshToken(rawToken);

    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken || storedToken.expiresAt.getTime() < Date.now()) {
      if (storedToken) {
        await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      }
      throw new AppError(
        "Sessão expirada. Faça login novamente.",
        401,
        "INVALID_REFRESH_TOKEN",
      );
    }

    await prisma.refreshToken.delete({ where: { id: storedToken.id } });
    const nextRefreshToken = await issueRefreshToken(
      storedToken.userId,
      storedToken.deviceLabel ?? undefined,
    );

    return {
      user: {
        id: storedToken.user.id,
        name: storedToken.user.name,
        email: storedToken.user.email,
      },
      refreshToken: nextRefreshToken,
    };
  }

  public async logout(rawToken: string): Promise<void> {
    const tokenHash = hashRefreshToken(rawToken);
    await prisma.refreshToken.deleteMany({ where: { tokenHash } });
  }

  public async getProfile(userId: string): Promise<AuthenticatedUserDto> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      throw new AppError("Usuário não encontrado.", 404, "USER_NOT_FOUND");
    }

    return user;
  }

  public async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError("Usuário não encontrado.", 404, "USER_NOT_FOUND");
    }

    const isCurrentValid = await bcrypt.compare(
      currentPassword,
      user.passwordHash,
    );
    if (!isCurrentValid) {
      throw new AppError(
        "A senha atual informada está incorreta.",
        400,
        "INVALID_CURRENT_PASSWORD",
      );
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: nextHash },
    });
  }
}
