export type UserMode = "AUTHENTICATED" | "GUEST";

export type User = {
  id: string;
  name: string;
  email: string;
  mode: UserMode;
  createdAt: string;
  updatedAt: string;
};

export type AuthSession = {
  user: User | null;
  isLoggedIn: boolean;
};
