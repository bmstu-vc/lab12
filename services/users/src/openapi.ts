import { generateOpenApiDocument } from "trpc-to-openapi";
import { usersRouter } from "./router";

export const openapiDocument = generateOpenApiDocument(usersRouter, {
    title: "Users Service",
    description: "API для работы с пользователями",
    version: "1.0.0",
    baseUrl: "http://localhost:8080/users-api/openapi",
});
