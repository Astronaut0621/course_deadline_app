import type { User } from "../types/auth";

type AuthState = {
  currentUser: User | null;
  isLoggedIn: boolean;
  mode: User["mode"] | null;
  isLoading: boolean;
  setSession: (user: User) => void;
  clearSession: () => void;
};

const authState: AuthState = {
  currentUser: null,
  isLoggedIn: false,
  mode: null,
  isLoading: false,
  setSession: (user: User) => {
    authState.currentUser = user;
    authState.isLoggedIn = true;
    authState.mode = user.mode;
  },
  clearSession: () => {
    authState.currentUser = null;
    authState.isLoggedIn = false;
    authState.mode = null;
  },
};

export function useStore(): AuthState {
  return authState;
}
