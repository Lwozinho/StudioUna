import type { FastifyReply, FastifyRequest } from "fastify";
import {
  createExpenseBodySchema,
  createExpenseCategoryBodySchema,
  expenseParamsSchema,
  listExpensesQuerySchema,
} from "./expense-schemas.js";
import { ExpenseService } from "./expense-service.js";

const expenseService = new ExpenseService();

export class ExpenseController {
  public async listCategories(
    _request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const categories = await expenseService.listCategories();
    return reply.status(200).send({ categories });
  }

  public async createCategory(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { name, kind } = createExpenseCategoryBodySchema.parse(request.body);
    const category = await expenseService.createCategory(name, kind);
    return reply.status(201).send({ category });
  }

  public async list(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { month } = listExpensesQuerySchema.parse(request.query);
    const result = await expenseService.listByMonth(month);
    return reply.status(200).send(result);
  }

  public async create(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const body = createExpenseBodySchema.parse(request.body);
    const expense = await expenseService.create(body);
    return reply.status(201).send({ expense });
  }

  public async remove(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> {
    const { id } = expenseParamsSchema.parse(request.params);
    await expenseService.remove(id);
    return reply.status(204).send();
  }
}
