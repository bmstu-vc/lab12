import { generateOpenApiDocument } from "trpc-to-openapi";
import { eventsRouter } from "./router";

export const openapiDocument = generateOpenApiDocument(eventsRouter, {
  title: "Events Service",
  description: "API для работы с событиями и бронированием билетов",
  version: "1.0.0",
  baseUrl: "http://localhost:8080/events-api/openapi",
});
