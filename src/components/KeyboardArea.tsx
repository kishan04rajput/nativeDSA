import { useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, StyleSheet, View, type HostInstance } from "react-native";

/** Keeps its content above the keyboard, wherever on the screen it starts. */
export function KeyboardArea({ children }: { children: ReactNode }) {
  const [top, setTop] = useState(0);
  const areaRef = useRef<HostInstance>(null);
  return (
    <View
      ref={areaRef}
      collapsable={false}
      style={styles.area}
      onLayout={() => areaRef.current?.measureInWindow((_x, y) => setTop(Math.max(y, 0)))}
    >
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top} style={styles.area}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({ area: { flex: 1 } });
