import React, { useMemo, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { LoginActions } from "../components/auth/LoginActions";
import { LoginFormFields } from "../components/auth/LoginFormFields";
import { LoginHeader } from "../components/auth/LoginHeader";
import { InlineNotice } from "../components/common/InlineNotice";
import { useAuthActions } from "../features/auth/useAuthActions";

type LoginUiState = "IDLE" | "EDITING" | "VALIDATION_ERROR" | "SUBMITTING" | "SUBMIT_FAILED" | "SUCCESS";

type FieldErrors = {
  email?: string;
  password?: string;
};

export default function LoginScreen() {
  const router = useRouter();
  const { submitLogin, submitGuestLogin } = useAuthActions();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [uiState, setUiState] = useState<LoginUiState>("IDLE");

  const isSubmitting = uiState === "SUBMITTING" || uiState === "SUCCESS";

  const footerText = useMemo(() => {
    if (uiState === "SUBMITTING") {
      return "登录处理中，请稍候...";
    }
    return "仅用于当前设备本地会话，不会上传课程和任务数据。";
  }, [uiState]);

  const clearFieldError = (field: keyof FieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      return {
        ...prev,
        [field]: undefined,
      };
    });
  };

  const onChangeEmail = (value: string) => {
    setEmail(value);
    setUiState("EDITING");
    clearFieldError("email");
    setGlobalError(null);
  };

  const onChangePassword = (value: string) => {
    setPassword(value);
    setUiState("EDITING");
    clearFieldError("password");
    setGlobalError(null);
  };

  const handleLogin = async () => {
    if (isSubmitting) {
      return;
    }

    Keyboard.dismiss();
    setGlobalError(null);
    setFieldErrors({});
    setUiState("SUBMITTING");

    const result = await submitLogin({ email, password });
    if (!result.success) {
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
        setUiState("VALIDATION_ERROR");
      } else {
        setGlobalError(result.message ?? "登录失败，请稍后重试");
        setUiState("SUBMIT_FAILED");
      }
      return;
    }

    setUiState("SUCCESS");
    router.replace("/tabs");
  };

  const handleGuest = async () => {
    if (isSubmitting) {
      return;
    }

    Keyboard.dismiss();
    setGlobalError(null);
    setFieldErrors({});
    setUiState("SUBMITTING");

    const result = await submitGuestLogin();
    if (!result.success) {
      setGlobalError(result.message ?? "体验模式进入失败，请稍后重试");
      setUiState("SUBMIT_FAILED");
      return;
    }

    setUiState("SUCCESS");
    router.replace("/tabs");
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topSpace} />
          <LoginHeader />
          <View style={styles.formBlock}>
            <LoginFormFields
              email={email}
              password={password}
              onEmailChange={onChangeEmail}
              onPasswordChange={onChangePassword}
              emailError={fieldErrors.email}
              passwordError={fieldErrors.password}
              editable={!isSubmitting}
            />
          </View>
          <View style={styles.actionsBlock}>
            <LoginActions submitting={isSubmitting} onLoginPress={handleLogin} onGuestPress={handleGuest} />
          </View>
          {isSubmitting ? <InlineNotice message="正在验证登录信息..." type="info" /> : null}
          <View style={styles.errorArea}>
            {globalError ? <InlineNotice message={globalError} type="error" /> : null}
          </View>
          <View style={styles.bottomHint}>
            <Text style={styles.bottomHintText}>{footerText}</Text>
          </View>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 16,
    backgroundColor: "#F3F4F6",
  },
  topSpace: {
    height: 56,
  },
  formBlock: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  actionsBlock: {
    marginTop: 4,
  },
  errorArea: {
    minHeight: 28,
    justifyContent: "center",
  },
  bottomHint: {
    marginTop: "auto",
    paddingTop: 12,
  },
  bottomHintText: {
    fontSize: 12,
    color: "#6B7280",
    lineHeight: 18,
  },
});
