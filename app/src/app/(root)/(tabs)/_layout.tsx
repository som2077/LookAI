import { CustomTabBar } from "@/widgets/navigation/ui/CustomTabBar";
import { MaterialTopTabs } from "@/shared/ui/navigation/MaterialTopTabs";
import { AppErrorBoundary } from "@/shared/ui/ErrorStateView";

const renderTabBar = (props: any) => <CustomTabBar {...props} />;

export default function TabLayout() {
  return (
    <AppErrorBoundary screen="tabs">
      <MaterialTopTabs
        tabBarPosition="bottom"
        tabBar={renderTabBar}
        screenOptions={{
          lazy: true,
          swipeEnabled: true,
          sceneStyle: { backgroundColor: "#000000" },
        }}
      >
        <MaterialTopTabs.Screen name="index" options={{ title: "Home" }} />
        <MaterialTopTabs.Screen name="explore" options={{ title: "Explore" }} />
        <MaterialTopTabs.Screen name="style-chat" options={{ title: "Style Chat" }} />
        <MaterialTopTabs.Screen name="shop" options={{ title: "Shop" }} />
        <MaterialTopTabs.Screen name="profile" options={{ title: "Profile" }} />
      </MaterialTopTabs>
    </AppErrorBoundary>
  );
}
