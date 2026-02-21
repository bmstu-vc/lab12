import "dotenv/config";
import { type PrismaConfig, env } from "prisma/config";

export default {
    schema: "./prisma/schema.prisma",
    migrations: {
        path: "./prisma/migrations",
    },
    datasource: {
        url: env('USERS_DATABASE_URL'),
    }
} satisfies PrismaConfig;
