import { useStore as useAuthStore } from "../../store/auth-store";
import { loginAsGuest, loginWithPassword } from "../../services/auth-service";
import { validateLoginForm, type LoginFormValues } from "./auth.validators";

type AuthActionResult =
  | {
      success: true;
    }
  | {
      success: false;
      fieldErrors?: {
        email?: string;
        password?: string;
      };
      message?: string;
    };

export function useAuthActions() {
  const { setSession } = useAuthStore();

  const submitLogin = async (values: LoginFormValues): Promise<AuthActionResult> => {
    const validation = validateLoginForm(values);
    if (!validation.isValid) {
      return {
        success: false,
        fieldErrors: validation.errors,
      };
    }

    const result = await loginWithPassword(validation.values.email, validation.values.password);
    if (!result.success) {
      return {
        success: false,
        message: result.message,
      };
    }

    setSession(result.user);
    return { success: true };
  };

  const submitGuestLogin = async (): Promise<AuthActionResult> => {
    const result = await loginAsGuest();
    if (!result.success) {
      return {
        success: false,
        message: result.message,
      };
    }

    setSession(result.user);
    return { success: true };
  };

  return {
    submitLogin,
    submitGuestLogin,
  };
}
