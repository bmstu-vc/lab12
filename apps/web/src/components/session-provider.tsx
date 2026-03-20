import { createContext, useContext, type PropsWithChildren } from "react";
import { sessionStore, type SessionStore } from "../stores/session-store";

const SessionContext = createContext<SessionStore | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  return <SessionContext.Provider value={sessionStore}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);

  if (!value) {
    throw new Error("useSession must be used inside SessionProvider");
  }

  return value;
}
