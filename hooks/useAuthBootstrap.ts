import { useEffect, useRef, useState } from "react";
import { clearAuthStorage, readAuthSession } from "../storage/auth-storage";
import { useStore as useAuthStore } from "../store/auth-store";
import { isValidUser } from "../features/auth/auth.validators";

export type StartupPhase =
  | "INITIALIZING"
  | "READING_STORAGE"
  | "VALIDATING_SESSION"
  | "NAVIGATING_HOME"
  | "NAVIGATING_LOGIN"
  | "FAILED_RECOVERY";

type StartupTarget = "HOME" | "LOGIN";

type UseAuthBootstrapResult = {
  phase: StartupPhase;
  target: StartupTarget | null;
  errorMessage: string | null;
};

const MIN_SPLASH_MS = 500;
const MAX_BOOTSTRAP_MS = 3000;

export function useAuthBootstrap(): UseAuthBootstrapResult {
  const { setSession, clearSession } = useAuthStore();
  const [phase, setPhase] = useState<StartupPhase>("INITIALIZING");
  const [target, setTarget] = useState<StartupTarget | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasFinishedRef = useRef(false);
  const hasResolvedTargetRef = useRef(false);

  useEffect(() => {
    if (hasFinishedRef.current) {
      return;
    }
    hasFinishedRef.current = true;

    let isActive = true;
    const bootStartedAt = Date.now();

    const ensureMinimumDisplayTime = async () => {
      const elapsed = Date.now() - bootStartedAt;
      if (elapsed < MIN_SPLASH_MS) {
        await new Promise((resolve) => setTimeout(resolve, MIN_SPLASH_MS - elapsed));
      }
    };

    const navigateOnce = async (nextTarget: StartupTarget, nextPhase: StartupPhase) => {
      await ensureMinimumDisplayTime();
      if (!isActive || hasResolvedTargetRef.current) {
        return;
      }
      hasResolvedTargetRef.current = true;
      setPhase(nextPhase);
      setTarget(nextTarget);
    };

    const run = async () => {
      try {
        setPhase("READING_STORAGE");
        const session = await readAuthSession();

        setPhase("VALIDATING_SESSION");
        if (!session.isLoggedIn || !session.user) {
          clearSession();
          await navigateOnce("LOGIN", "NAVIGATING_LOGIN");
          return;
        }

        if (!isValidUser(session.user)) {
          await clearAuthStorage();
          clearSession();
          setPhase("FAILED_RECOVERY");
          setErrorMessage("本地会话异常，正在重置并进入登录页...");
          await navigateOnce("LOGIN", "NAVIGATING_LOGIN");
          return;
        }

        setSession(session.user);
        await navigateOnce("HOME", "NAVIGATING_HOME");
      } catch {
        await clearAuthStorage();
        clearSession();
        setPhase("FAILED_RECOVERY");
        setErrorMessage("启动恢复失败，正在回退到登录页...");
        await navigateOnce("LOGIN", "NAVIGATING_LOGIN");
      }
    };

    const timeoutId = setTimeout(() => {
      if (!isActive || hasResolvedTargetRef.current) {
        return;
      }
      clearSession();
      setPhase("FAILED_RECOVERY");
      setErrorMessage("启动超时，正在进入登录页...");
      void navigateOnce("LOGIN", "NAVIGATING_LOGIN");
    }, MAX_BOOTSTRAP_MS);

    void run().finally(() => {
      clearTimeout(timeoutId);
    });

    return () => {
      isActive = false;
      clearTimeout(timeoutId);
    };
  }, [clearSession, setSession]);

  return {
    phase,
    target,
    errorMessage,
  };
}
