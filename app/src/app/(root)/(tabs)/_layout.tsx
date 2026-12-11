import { CustomTabBar } from "@/shared/ui/navigation/CustomTabBar";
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
          sceneStyle: { backgroundColor: "#030305" },
        }}
      >
        <MaterialTopTabs.Screen name="index" options={{ title: "Home" }} />
        <MaterialTopTabs.Screen name="wardrobe" options={{ title: "Wardrobe" }} />
        <MaterialTopTabs.Screen name="explore" options={{ title: "Explore" }} />
        <MaterialTopTabs.Screen name="profile" options={{ title: "Profile" }} />
      </MaterialTopTabs>
    </AppErrorBoundary>
  );
}
