import { InstagramLoader } from "@/shared/ui/InstagramLoader";
import { View } from "react-native";

export default function Index() {
  return (
    <View className="flex-1 items-center justify-center bg-black">
      <InstagramLoader size={44} />
    </View>
  );
}
