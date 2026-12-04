import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "../../config/env.js";
import {
  changePasswordBodySchema,
  loginBodySchema,
  logoutBodySchema,
  refreshBodySchema,
} from "./auth-schemas.js";
import { AuthService } from "./auth-service.js";

const authService = new AuthService();

export class AuthController {
  public async login(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { email, password, deviceLabel } = loginBodySchema.parse(request.body);
    const { user, refreshToken } = await authService.login(
      email,
      password,
      deviceLabel,
    );

    const accessToken = await reply.jwtSign(
      { sub: user.id, email: user.email, name: user.name },
      { expiresIn: env.JWT_ACCESS_EXPIRES_IN },
    );

    return reply.status(200).send({
      user,
      accessToken,
      refreshToken,
    });
  }

  public async refresh(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { refreshToken } = refreshBodySchema.parse(request.body);
    const { user, refreshToken: nextRefreshToken } =
      await authService.rotateRefreshToken(refreshToken);

    const accessToken = await reply.jwtSign(
      { sub: user.id, email: user.email, name: user.name },
      { expiresIn: env.JWT_ACCESS_EXPIRES_IN },
    );

    return reply.status(200).send({
      user,
      accessToken,
      refreshToken: nextRefreshToken,
    });
  }

  public async logout(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { refreshToken } = logoutBodySchema.parse(request.body);
    await authService.logout(refreshToken);
    return reply.status(204).send();
  }

  public async me(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const user = await authService.getProfile(request.user.sub);
    return reply.status(200).send({ user });
  }

  public async changePassword(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { currentPassword, newPassword } = changePasswordBodySchema.parse(
      request.body,
    );
    await authService.changePassword(
      request.user.sub,
      currentPassword,
      newPassword,
    );
    return reply.status(204).send();
  }
}
