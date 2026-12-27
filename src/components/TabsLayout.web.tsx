import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import { Pressable, StyleSheet, View } from "react-native";
import { COLORS, SPACE, TOUCH_SIZE } from "@/theme";
import { AppText } from "./AppText";

/** On the website the tabs are a menu at the top of the page. */
export function TabsLayout() {
  return (
    <Tabs style={styles.page}>
      <TabList style={styles.menu}>
        <TabTrigger name="index" href="/" asChild>
          <MenuLink title="Lessons" />
        </TabTrigger>
        <TabTrigger name="challenges" href="/challenges" asChild>
          <MenuLink title="Challenges" />
        </TabTrigger>
        <TabTrigger name="sandbox" href="/sandbox" asChild>
          <MenuLink title="Sandbox" />
        </TabTrigger>
      </TabList>
      <View style={styles.content}>
        <TabSlot />
      </View>
    </Tabs>
  );
}

function MenuLink({ title, isFocused, ...props }: Omit<TabTriggerSlotProps, "ref"> & { title: string }) {
  return (
    <Pressable {...props} style={[styles.link, isFocused && styles.linkCurrent]}>
      <AppText variant="strong" style={[styles.linkText, isFocused && styles.linkTextCurrent]}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.field },
  menu: {
    justifyContent: "flex-start",
    gap: SPACE.small,
    paddingHorizontal: SPACE.medium,
    backgroundColor: COLORS.fieldDeep,
  },
  link: {
    minHeight: TOUCH_SIZE + 4,
    justifyContent: "center",
    paddingHorizontal: SPACE.small,
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  linkCurrent: { borderBottomColor: COLORS.gold },
  linkText: { color: COLORS.inkMuted },
  linkTextCurrent: { color: COLORS.ink },
  content: { flex: 1 },
});
