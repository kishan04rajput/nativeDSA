import { defaultTabsSlotRender, TabList, Tabs, TabSlot, TabTrigger, type TabsSlotRenderOptions, type TabTriggerSlotProps } from "expo-router/ui";
import { cloneElement } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { COLORS, SPACE, TOUCH_SIZE } from "@/theme";
import { AppText } from "./AppText";

/** Overrides expo-router's flexShrink: 0 on the focused tab screen so inner ScrollViews can scroll. */
function renderTabScreen(
  descriptor: Parameters<typeof defaultTabsSlotRender>[0],
  options: TabsSlotRenderOptions,
) {
  const screen = defaultTabsSlotRender(descriptor, options);
  if (!screen || !options.isFocused) return screen;
  return cloneElement(screen, { style: [screen.props.style, styles.screenFocused] });
}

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
        <TabSlot style={styles.slot} renderFn={renderTabScreen} />
      </View>
    </Tabs>
  );
}

function MenuLink({ title, isFocused, ...props }: Omit<TabTriggerSlotProps, "ref"> & { title: string }) {
  return (
    <Pressable
      {...props}
      aria-current={isFocused ? "page" : undefined}
      style={[styles.link, isFocused && styles.linkCurrent]}
    >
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
  content: { flex: 1, minHeight: 0 },
  /** Overrides expo-router's ScreenContainer { flexGrow: 1, flexShrink: 0 } which breaks web scrolling. */
  slot: { flex: 1, minHeight: 0 },
  screenFocused: { flexShrink: 1, minHeight: 0 },
});
