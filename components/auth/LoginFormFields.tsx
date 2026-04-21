import React from "react";
import { KeyboardTypeOptions, StyleSheet, Text, TextInput, View } from "react-native";

type LoginFieldProps = {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: KeyboardTypeOptions;
  editable: boolean;
  errorText?: string;
};

function LoginField({
  label,
  value,
  placeholder,
  onChangeText,
  secureTextEntry,
  autoCapitalize = "none",
  keyboardType = "default",
  editable,
  errorText,
}: LoginFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        placeholder={placeholder}
        onChangeText={onChangeText}
        style={[styles.input, errorText ? styles.inputError : null]}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        autoCorrect={false}
        editable={editable}
      />
      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
    </View>
  );
}

type LoginFormFieldsProps = {
  email: string;
  password: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  emailError?: string;
  passwordError?: string;
  editable: boolean;
};

export function LoginFormFields({
  email,
  password,
  onEmailChange,
  onPasswordChange,
  emailError,
  passwordError,
  editable,
}: LoginFormFieldsProps) {
  return (
    <View style={styles.container}>
      <LoginField
        label="邮箱"
        value={email}
        placeholder="请输入邮箱"
        onChangeText={onEmailChange}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={editable}
        errorText={emailError}
      />
      <LoginField
        label="密码"
        value={password}
        placeholder="请输入密码"
        onChangeText={onPasswordChange}
        secureTextEntry
        editable={editable}
        errorText={passwordError}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    fontSize: 16,
    color: "#111827",
  },
  inputError: {
    borderColor: "#DC2626",
  },
  errorText: {
    fontSize: 12,
    color: "#B91C1C",
  },
});
