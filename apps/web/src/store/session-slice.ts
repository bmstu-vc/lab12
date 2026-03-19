import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SessionUser } from "../lib/contracts";

const STORAGE_KEY = "token";

export type SessionState = {
  token: string | null;
  user: SessionUser | null;
};

function readStoredToken() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(STORAGE_KEY);
}

const initialState: SessionState = {
  token: readStoredToken(),
  user: null,
};

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    setSessionToken(state, action: PayloadAction<string | null>) {
      state.token = action.payload;
    },
    setSessionUser(state, action: PayloadAction<SessionUser | null>) {
      state.user = action.payload;
    },
    clearSessionState(state) {
      state.token = null;
      state.user = null;
    },
  },
});

export const sessionStorageKey = STORAGE_KEY;
export const { clearSessionState, setSessionToken, setSessionUser } = sessionSlice.actions;
export const sessionReducer = sessionSlice.reducer;
