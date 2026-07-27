import type { FastifyPluginAsync } from "fastify";

import { ReportsController } from "../controllers/reports.controller";
import { dataSource } from "../db/data-source";
import { ReportsRepository } from "../repositories/reports.repository";
import { reportsSummaryQuerySchema } from "../schemas/reports.schema";
import { ReportsService } from "../services/reports.service";
import type { SummaryQuery } from "../types/reporting";

export const reportsRoutes: FastifyPluginAsync =
    async (app) => {
        const repository =
            new ReportsRepository(dataSource);

        const service =
            new ReportsService(repository);

        const controller =
            new ReportsController(service);

        app.get<{
            Querystring: SummaryQuery;
        }>(
            "/summary",
            {
                schema: {
                    querystring: reportsSummaryQuerySchema
                }
            },
            controller.getSummary
        );
    };