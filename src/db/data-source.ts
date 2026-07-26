import "reflect-metadata";

import { DataSource } from "typeorm";

import { env } from "../config/env";

export const dataSource = new DataSource({
    type: "postgres",

    host: env.database.host,
    port: env.database.port,
    username: env.database.user,
    password: env.database.password,
    database: env.database.database,

    synchronize: false,
    logging: false,
});