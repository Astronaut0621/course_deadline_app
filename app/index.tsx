import React, { useEffect, useRef } from "react";
import { useRouter } from "expo-router";
import { StartupSplash } from "../components/startup/StartupSplash";
import { useAuthBootstrap } from "../hooks/useAuthBootstrap";

export default function StartupScreen() {
  const router = useRouter();
  const { phase, target, errorMessage } = useAuthBootstrap();
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    if (!target || hasNavigatedRef.current) {
      return;
    }
    hasNavigatedRef.current = true;

    if (target === "HOME") {
      router.replace("/tabs");
      return;
    }
    router.replace("/login");
  }, [router, target]);

  return <StartupSplash phase={phase} errorMessage={errorMessage} />;
}
