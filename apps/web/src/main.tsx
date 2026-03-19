import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider as ReduxProvider } from "react-redux";
import { AppProvider } from "./components/app-provider";
import { SessionProvider } from "./components/session-provider";
import { store } from "./store";
import "./styles.css";
import { queryClient } from "./trpc";
import { routeTree } from "./routeTree.gen";

const router = createRouter({
  routeTree,
})

declare module '@tanstack/react-router' {
  interface Register {
      router: typeof router
  }
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Missing #root element");
}

createRoot(rootElement).render(
  <StrictMode>
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          <SessionProvider>
            <RouterProvider router={router} />
          </SessionProvider>
        </AppProvider>
      </QueryClientProvider>
    </ReduxProvider>
  </StrictMode>
);
