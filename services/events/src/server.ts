import "dotenv/config";

import cors from "@fastify/cors";
import scalarFastifyApiReference from "@scalar/fastify-api-reference";
import { buildServiceContext } from "@packages/shared";
import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import Fastify from "fastify";
import { fastifyTRPCOpenApiPlugin } from "trpc-to-openapi";
import { jwtSecret } from "./auth";
import { openapiDocument } from "./openapi";
import { eventsRouter } from "./router";

const app = Fastify();

await app.register(cors, {
  origin: true,
  credentials: true,
});

await app.register(fastifyTRPCPlugin, {
  prefix: "/trpc",
  trpcOptions: {
    router: eventsRouter,
    createContext: ({ req }: CreateFastifyContextOptions) => buildServiceContext(req.headers.authorization, jwtSecret),
  },
});

await app.register(fastifyTRPCOpenApiPlugin, {
  basePath: "/openapi",
  router: eventsRouter,
  createContext: ({ req }: CreateFastifyContextOptions) => buildServiceContext(req.headers.authorization, jwtSecret),
});

app.get("/openapi.json", (_req, res) => {
  res.header("Content-Type", "application/json");
  res.send(openapiDocument);
});

await app.register(scalarFastifyApiReference, {
  routePrefix: "/docs",
  configuration: {
    title: "Events Service",
    url: "/openapi.json",
  },
  prefix: '/docs',
});

const port = Number(process.env.EVENTS_SERVICE_PORT ?? 4002);
await app.listen({ port, host: "0.0.0.0" });
console.log(`events service running on http://localhost:${port}/trpc`);
