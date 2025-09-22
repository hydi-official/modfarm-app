import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Dimensions, Platform } from "react-native";

import CartScreen from "./CartScreen"; // Cart screen
import HomeScreen from "./index"; // Home screen (your index.tsx)
import LearnScreen from "./Learn"; // Learn screen
import OrdersScreen from "./Orders"; // Orders screen
import ProfileScreen from "./Profile"; // Profile screen

const Tab = createBottomTabNavigator();
const { height } = Dimensions.get("window");

const getTabBarHeight = () => (height < 700 ? 55 : 65);
const getLabelMargin = () => (height < 700 ? 2 : 4);

export default function RiderTabsNavigator() {
  const isIOS = Platform.OS === "ios";

  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        let iconName: keyof typeof Ionicons.glyphMap = "home";

        if (route.name === "Home") {
          iconName = "home";
        } else if (route.name === "Cart") {
          iconName = "cart";
        } else if (route.name === "Orders") {
          iconName = "bag";
        } else if (route.name === "Learn") {
          iconName = "compass";
        } else if (route.name === "Profile") {
          iconName = "person";
        }

        return {
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? iconName : `${iconName}-outline` as any}
              size={size}
              color={color}
            />
          ),
          tabBarActiveTintColor: "#000000",
          tabBarInactiveTintColor: "gray",
          tabBarStyle: {
            backgroundColor: "#FFFFFF",
            borderTopWidth: 1,
            borderTopColor: "#E0E0E0",
            height: getTabBarHeight(),
            paddingTop: isIOS ? 10 : 5,
            paddingBottom: isIOS ? (Platform.isPad ? 20 : 25) : 10,
          },
          headerShown: false,
          tabBarShowLabel: true,
          tabBarLabelStyle: {
            fontSize: 12,
            marginBottom: getLabelMargin(),
            paddingBottom: isIOS ? 5 : 3,
          },
          tabBarItemStyle: { paddingVertical: 5 },
        };
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Learn" component={LearnScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}