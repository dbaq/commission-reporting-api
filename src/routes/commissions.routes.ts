import type { FastifyPluginAsync } from "fastify";

import { CommissionsController } from "../controllers/commissions.controller";
import { dataSource } from "../db/data-source";
import { CommissionsRepository } from "../repositories/commissions.repository";
import { commissionListQuerySchema } from "../schemas/commissions.schema";
import { CommissionsService } from "../services/commissions.service";
import type { CommissionListQuery } from "../types/reporting";

export const commissionsRoutes: FastifyPluginAsync =
    async (app) => {
        const repository =
            new CommissionsRepository(dataSource);

        const service =
            new CommissionsService(repository);

        const controller =
            new CommissionsController(service);

        app.get<{
            Querystring: CommissionListQuery;
        }>(
            "/",
            {
                schema: {
                    querystring: commissionListQuerySchema
                }
            },
            controller.list
        );
    };