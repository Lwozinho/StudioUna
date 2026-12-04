import type { FastifyReply, FastifyRequest } from "fastify";
import { dashboardQuerySchema } from "./dashboard-schemas.js";
import { DashboardService } from "./dashboard-service.js";

const dashboardService = new DashboardService();

export class DashboardController {
  public async summary(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { month } = dashboardQuerySchema.parse(request.query);
    const summary = await dashboardService.getSummary(month, request.user?.sub);
    return reply.status(200).send(summary);
  }

  public async exportCsv(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { month } = dashboardQuerySchema.parse(request.query);
    const { filename, csvContent } =
      await dashboardService.generateMonthlyCsv(month);

    return reply
      .header("Content-Type", "text/csv; charset=utf-8")
      .header("Content-Disposition", `attachment; filename="${filename}"`)
      .status(200)
      .send(csvContent);
  }
}
