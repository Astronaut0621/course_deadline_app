import type { User, UserMode } from "../../types/auth";

function isValidUserMode(value: unknown): value is UserMode {
  return value === "AUTHENTICATED" || value === "GUEST";
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export type LoginFormValues = {
  email: string;
  password: string;
};

export type LoginFormErrors = {
  email?: string;
  password?: string;
};

export type LoginValidationResult = {
  isValid: boolean;
  values: LoginFormValues;
  errors: LoginFormErrors;
};

export function validateLoginForm(values: LoginFormValues): LoginValidationResult {
  const normalizedEmail = values.email.trim();
  const nextValues: LoginFormValues = {
    email: normalizedEmail,
    password: values.password,
  };
  const errors: LoginFormErrors = {};

  if (!normalizedEmail) {
    errors.email = "请输入邮箱";
  } else if (!isValidEmail(normalizedEmail)) {
    errors.email = "请输入有效的邮箱地址";
  }

  if (!values.password) {
    errors.password = "请输入密码";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    values: nextValues,
    errors,
  };
}

export function isValidUser(value: unknown): value is User {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isNonEmptyText(candidate.id) &&
    isNonEmptyText(candidate.name) &&
    typeof candidate.email === "string" &&
    isValidEmail(candidate.email) &&
    isValidUserMode(candidate.mode) &&
    isNonEmptyText(candidate.createdAt) &&
    isNonEmptyText(candidate.updatedAt)
  );
}
