import { useCallback, useEffect } from "react";
import { Alert, BackHandler } from "react-native";
import { useNavigation } from "expo-router";
import { usePreventRemove } from "@react-navigation/native";

type UseConfirmExitOptions = {
  enabled: boolean;
};

export function useConfirmExit(options: UseConfirmExitOptions): void {
  const navigation = useNavigation();

  const confirmExit = useCallback(
    (onLeave: () => void) => {
      Alert.alert("放弃未保存修改？", "当前修改尚未保存，确定要离开吗？", [
        { text: "继续编辑", style: "cancel" },
        { text: "放弃并离开", style: "destructive", onPress: onLeave },
      ]);
    },
    [],
  );

  usePreventRemove(options.enabled, (event) => {
    event.preventDefault();
    confirmExit(() => {
      navigation.dispatch(event.data.action);
    });
  });

  useEffect(() => {
    if (!options.enabled) {
      return;
    }

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      confirmExit(() => {
        navigation.goBack();
      });
      return true;
    });

    return () => {
      subscription.remove();
    };
  }, [confirmExit, navigation, options.enabled]);
}
