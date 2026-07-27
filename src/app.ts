import Fastify, {
    type FastifyError,
    type FastifyInstance
} from "fastify";

import { AppError } from "./errors/app-error";
import { commissionsRoutes } from "./routes/commissions.routes";
import { reportsRoutes } from "./routes/reports.routes";

interface BuildAppOptions {
    logger?: boolean;
}

export function buildApp(
    options: BuildAppOptions = {}
): FastifyInstance {
    const app = Fastify({
        logger: options.logger ?? true
    });

    // Map domain, validation, and unexpected failures to a consistent JSON shape.
    app.setErrorHandler(
        (error, request, reply) => {
            if (error instanceof AppError) {
                void reply
                    .status(error.statusCode)
                    .send({
                        code: error.code,
                        message: error.message
                    });

                return;
            }

            if (
                typeof error === "object" &&
                error !== null &&
                "validation" in error
            ) {
                const validationError = error as FastifyError;

                void reply.status(400).send({
                    code: "VALIDATION_ERROR",
                    message: validationError.message
                });

                return;
            }

            request.log.error(error);

            void reply
                .status(500)
                .send({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "An unexpected error occurred"
                });
        }
    );

    app.get("/health", async () => ({
        status: "ok"
    }));

    void app.register(
        commissionsRoutes,
        {
            prefix: "/api/v1/commissions"
        }
    );

    app.register(
        reportsRoutes,
        {
            prefix: "/api/v1/reports"
        }
    );

    return app;
}