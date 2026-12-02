import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          display: "none",
          height: Platform.OS === "web" ? 0 : Math.max(insets.bottom, 0),
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Mo7dy" }} />
    </Tabs>
  );
}
