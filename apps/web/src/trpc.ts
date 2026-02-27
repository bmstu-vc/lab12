import { QueryClient } from "@tanstack/react-query";
import type { TRPCLink } from "@trpc/client";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import type { EventsRouter } from "@services/events/router";
import type { UsersRouter } from "@services/users/router";

function authHeaders() {
  if (typeof window === "undefined") {
    return {};
  }

  const token = window.localStorage.getItem("token");
  return token ? { authorization: `Bearer ${token}` } : {};
}

function usersLink(): TRPCLink<UsersRouter> {
  return httpBatchLink({
    url: import.meta.env.VITE_USERS_TRPC_URL ?? "http://localhost:4001/trpc",
    headers: authHeaders
  });
}

function eventsLink(): TRPCLink<EventsRouter> {
  return httpBatchLink({
    url: import.meta.env.VITE_EVENTS_TRPC_URL ?? "http://localhost:4002/trpc",
    headers: authHeaders
  });
}

export const queryClient = new QueryClient();

export const usersTrpcClient = createTRPCClient<UsersRouter>({
  links: [usersLink()]
});

export const eventsTrpcClient = createTRPCClient<EventsRouter>({
  links: [eventsLink()]
});

export const usersTrpc = createTRPCOptionsProxy<UsersRouter>({
  client: usersTrpcClient,
  queryClient
});

export const eventsTrpc = createTRPCOptionsProxy<EventsRouter>({
  client: eventsTrpcClient,
  queryClient
});
