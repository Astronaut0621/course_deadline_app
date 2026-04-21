import { persistAuthSession } from "../storage/auth-storage";
import { isValidUser } from "../features/auth/auth.validators";
import type { User } from "../types/auth";

export type AuthServiceResult =
  | { success: true; user: User }
  | { success: false; message: string };

function buildAuthenticatedUser(email: string): User {
  const now = new Date().toISOString();
  const localPart = email.split("@")[0] ?? "student";
  const safeName = localPart.trim() || "Student";

  return {
    id: `auth-${Date.now()}`,
    name: safeName,
    email,
    mode: "AUTHENTICATED",
    createdAt: now,
    updatedAt: now,
  };
}

function buildGuestUser(): User {
  const now = new Date().toISOString();
  return {
    id: `guest-${Date.now()}`,
    name: "体验用户",
    email: "guest@example.com",
    mode: "GUEST",
    createdAt: now,
    updatedAt: now,
  };
}

async function persistUserSession(user: User): Promise<AuthServiceResult> {
  if (!isValidUser(user)) {
    return { success: false, message: "登录用户数据无效，请重试" };
  }

  try {
    await persistAuthSession({
      user,
      isLoggedIn: true,
    });
    return { success: true, user };
  } catch {
    return { success: false, message: "本地登录状态写入失败，请稍后重试" };
  }
}

export async function loginWithPassword(email: string, password: string): Promise<AuthServiceResult> {
  if (!email || !password) {
    return { success: false, message: "登录信息不完整，请检查后重试" };
  }

  const user = buildAuthenticatedUser(email);
  return persistUserSession(user);
}

export async function loginAsGuest(): Promise<AuthServiceResult> {
  const user = buildGuestUser();
  return persistUserSession(user);
}
