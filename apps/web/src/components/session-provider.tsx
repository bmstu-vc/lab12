import { useQuery } from "@tanstack/react-query";
import { createContext, startTransition, useContext, useEffect, type PropsWithChildren } from "react";
import type { SessionUser } from "../lib/contracts";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { clearSessionState, sessionStorageKey, setSessionToken as setSessionTokenAction, setSessionUser } from "../store/session-slice";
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

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.session.token);
  const user = useAppSelector((state) => state.session.user);

  const meQuery = useQuery(
    usersTrpc.me.queryOptions(undefined, {
      enabled: Boolean(token),
      retry: false,
      staleTime: 30_000,
    }),
  );

  const clearSession = () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(sessionStorageKey);
    }

    startTransition(() => {
      dispatch(clearSessionState());
    });
    queryClient.removeQueries({ queryKey: usersTrpc.me.queryKey() });
    void queryClient.invalidateQueries();
  };

  const setSessionToken = async (nextToken: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(sessionStorageKey, nextToken);
    }

    startTransition(() => {
      dispatch(setSessionTokenAction(nextToken));
      dispatch(setSessionUser(null));
    });

    await queryClient.invalidateQueries();
  };

  useEffect(() => {
    if (!meQuery.error) {
      return;
    }

    clearSession();
  }, [meQuery.error]);

  useEffect(() => {
    if (!token) {
      dispatch(setSessionUser(null));
      return;
    }

    if (meQuery.data) {
      dispatch(setSessionUser(meQuery.data as SessionUser));
    }
  }, [dispatch, meQuery.data, token]);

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
