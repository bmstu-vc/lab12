import "dotenv/config";

import cors from "@fastify/cors";
import { buildServiceContext } from "@packages/shared";
import type { CreateFastifyContextOptions } from "@trpc/server/adapters/fastify";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import Fastify from "fastify";
import { jwtSecret } from "./auth";
import { usersRouter } from "./router";
import { fastifyTRPCOpenApiPlugin } from "trpc-to-openapi";
import { openapiDocument } from "./openapi";
import scalarFastifyApiReference from "@scalar/fastify-api-reference";

const app = Fastify();

await app.register(cors, {
  origin: true,
  credentials: true
});

await app.register(fastifyTRPCPlugin, {
  prefix: "/trpc",
  trpcOptions: {
    router: usersRouter,
    createContext: ({ req }: CreateFastifyContextOptions) => buildServiceContext(req.headers.authorization, jwtSecret),
  }
});

await app.register(fastifyTRPCOpenApiPlugin, {
  basePath: "/openapi",
  router: usersRouter,
  createContext: ({ req }: CreateFastifyContextOptions) => buildServiceContext(req.headers.authorization, jwtSecret),
});

app.get('/openapi.json', (_req, res) => {
  res.header('Content-Type', 'application/json');
  res.send(openapiDocument);
});

await app.register(scalarFastifyApiReference, {
  routePrefix: '/docs',
  configuration: {
    title: 'Users Service',
    url: '/openapi.json',
  },
  prefix: '/docs',
});

const port = Number(process.env.USERS_SERVICE_PORT ?? 4001);
await app.listen({ port, host: "0.0.0.0" });
console.log(`users service running on http://localhost:${port}/trpc`);
