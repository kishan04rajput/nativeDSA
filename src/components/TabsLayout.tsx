import { NativeTabs } from "expo-router/native-tabs";
import { COLORS, FONTS } from "@/theme";

export function TabsLayout() {
  return (
    <NativeTabs
      backgroundColor={COLORS.fieldDeep}
      tintColor={COLORS.gold}
      iconColor={{ default: COLORS.inkMuted, selected: COLORS.gold }}
      labelStyle={{
        default: { fontFamily: FONTS.text, color: COLORS.inkMuted },
        selected: { fontFamily: FONTS.textStrong, color: COLORS.gold },
      }}
      indicatorColor={COLORS.fieldRaised}
      rippleColor={COLORS.fieldRaised}
      disableTransparentOnScrollEdge
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Lessons</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require("../../assets/tabs/lessons.png")}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="challenges">
        <NativeTabs.Trigger.Label>Challenges</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require("../../assets/tabs/challenges.png")}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="sandbox">
        <NativeTabs.Trigger.Label>Sandbox</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require("../../assets/tabs/sandbox.png")}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
