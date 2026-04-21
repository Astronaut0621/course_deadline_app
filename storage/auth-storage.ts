import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../constants/storage-keys";
import type { AuthSession, User, UserMode } from "../types/auth";

type PersistedAuthPayload = {
  user: unknown;
  isLoggedIn: boolean;
};

function normalizeMode(rawMode: unknown): UserMode | null {
  if (rawMode === "AUTHENTICATED" || rawMode === "GUEST") {
    return rawMode;
  }
  return null;
}

export async function readAuthSession(): Promise<AuthSession> {
  const [rawUser, rawFlag, rawMode] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEYS.AUTH_USER),
    AsyncStorage.getItem(STORAGE_KEYS.AUTH_LOGIN_FLAG),
    AsyncStorage.getItem(STORAGE_KEYS.AUTH_MODE),
  ]);

  if (!rawUser || rawFlag !== "true") {
    return { user: null, isLoggedIn: false };
  }

  const parsed = JSON.parse(rawUser) as PersistedAuthPayload["user"];
  if (!parsed || typeof parsed !== "object") {
    return { user: null, isLoggedIn: false };
  }

  const candidate = parsed as Record<string, unknown>;
  const mode = normalizeMode(candidate.mode ?? rawMode);
  if (!mode) {
    return { user: null, isLoggedIn: false };
  }

  const sessionUser: User = {
    id: typeof candidate.id === "string" ? candidate.id : "",
    name: typeof candidate.name === "string" ? candidate.name : "",
    email: typeof candidate.email === "string" ? candidate.email : "",
    mode,
    createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : "",
    updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : "",
  };

  return { user: sessionUser, isLoggedIn: true };
}

export async function persistAuthSession(session: AuthSession): Promise<void> {
  if (!session.user || !session.isLoggedIn) {
    await clearAuthStorage();
    return;
  }

  await Promise.all([
    AsyncStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(session.user)),
    AsyncStorage.setItem(STORAGE_KEYS.AUTH_LOGIN_FLAG, "true"),
    AsyncStorage.setItem(STORAGE_KEYS.AUTH_MODE, session.user.mode),
  ]);
}

export async function clearAuthStorage(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.AUTH_USER,
    STORAGE_KEYS.AUTH_LOGIN_FLAG,
    STORAGE_KEYS.AUTH_MODE,
  ]);
}
