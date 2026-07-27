import type {
    FastifyReply,
    FastifyRequest
} from "fastify";

import type { CommissionsService } from "../services/commissions.service";
import type { CommissionListQuery } from "../types/reporting";

export class CommissionsController {
    public constructor(
        private readonly commissionsService: CommissionsService
    ) {}

    public list = async (
        request: FastifyRequest<{
            Querystring: CommissionListQuery;
        }>,
        reply: FastifyReply
    ): Promise<void> => {
        const result =
            await this.commissionsService.list(request.query);

        await reply.status(200).send(result);
    };
}