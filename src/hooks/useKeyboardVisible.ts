import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

/** Android only reports the keyboard once it has moved. */
const [SHOW_EVENT, HIDE_EVENT] =
  Platform.OS === "ios"
    ? (["keyboardWillShow", "keyboardWillHide"] as const)
    : (["keyboardDidShow", "keyboardDidHide"] as const);

export function useKeyboardVisible(): boolean {
  const [isVisible, setIsVisible] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener(SHOW_EVENT, () => setIsVisible(true)),
      Keyboard.addListener(HIDE_EVENT, () => setIsVisible(false)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);

  return isVisible;
}
