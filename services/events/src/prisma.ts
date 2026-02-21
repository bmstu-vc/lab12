import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma";

const adapter = new PrismaPg({
  connectionString: process.env.EVENTS_DATABASE_URL,
});

export const prisma = new PrismaClient({ adapter });
