import { useQuery } from "@tanstack/react-query";
import { createContext, startTransition, useContext, useEffect, useState, type PropsWithChildren } from "react";
import type { SessionUser } from "../lib/contracts";
import { queryClient, usersTrpc } from "../trpc";

type SessionContextValue = {
  token: string | null;
  user: SessionUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSessionPending: boolean;
  setSessionToken: (token: string) => Promise<void>;
  clearSession: () => void;
};

const STORAGE_KEY = "token";
const SessionContext = createContext<SessionContextValue | null>(null);

function readInitialToken() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(STORAGE_KEY);
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(readInitialToken);

  const meQuery = useQuery(
    usersTrpc.me.queryOptions(undefined, {
      enabled: Boolean(token),
      retry: false,
      staleTime: 30_000,
    }),
  );

  const clearSession = () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }

    startTransition(() => {
      setToken(null);
    });
    queryClient.removeQueries({ queryKey: usersTrpc.me.queryKey() });
  };

  const setSessionToken = async (nextToken: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, nextToken);
    }

    startTransition(() => {
      setToken(nextToken);
    });

    await queryClient.invalidateQueries({ queryKey: usersTrpc.me.queryKey() });
  };

  useEffect(() => {
    if (!meQuery.error) {
      return;
    }

    clearSession();
  }, [meQuery.error]);

  const user = (meQuery.data as SessionUser | undefined) ?? null;

  return (
    <SessionContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === "ADMIN",
        isSessionPending: Boolean(token) && meQuery.isPending,
        setSessionToken,
        clearSession,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);

  if (!value) {
    throw new Error("useSession must be used inside SessionProvider");
  }

  return value;
}
