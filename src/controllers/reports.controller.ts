import type {
    FastifyReply,
    FastifyRequest
} from "fastify";

import type { ReportsService } from "../services/reports.service";
import type { SummaryQuery } from "../types/reporting";

export class ReportsController {
    public constructor(
        private readonly reportsService: ReportsService
    ) {}

    public getSummary = async (
        request: FastifyRequest<{
            Querystring: SummaryQuery;
        }>,
        reply: FastifyReply
    ): Promise<void> => {
        const result =
            await this.reportsService.getSummary(request.query);

        await reply.status(200).send(result);
    };
}