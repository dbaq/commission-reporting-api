import { buildApp } from "./app";
import { env } from "./config/env";
import { dataSource } from "./db/data-source";

async function start() {
    try {
        await dataSource.initialize();

        const app = buildApp();

        await app.listen({
            host: env.host,
            port: env.port,
        });

        app.log.info(`Server listening on port ${env.port}`);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

void start();