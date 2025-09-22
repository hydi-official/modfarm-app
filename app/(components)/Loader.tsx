import { View, ActivityIndicator, Text } from "react-native";

export default function Loader({ label }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <ActivityIndicator size="large" color="#3B82F6" />
      {label && <Text className="mt-3 text-blue-600 font-medium">{label}</Text>}
    </View>
  );
}
