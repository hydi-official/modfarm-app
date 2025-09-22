// src/components/Header.tsx
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Image, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import useCartStore from "../../_store/cartStore";
import useNotificationStore from "../../_store/notificationStore";
import { RootStackParamList } from '../RootLayout';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define the navigation type
type NavigationProp = StackNavigationProp<RootStackParamList>;

interface HeaderProps {
  navigation?: any;
  onLogoPress?: () => void;
  onNotificationPress?: () => void;
  onCartPress?: () => void;
  onSearchChange?: (text: string) => void;
  searchPlaceholder?: string;
  hideSearchBar?: boolean;
}

interface UserData {
  name: string;
  email: string;
  id: string;
  role: string;
}

const Header: React.FC<HeaderProps> = ({
  navigation: propNavigation,
  onLogoPress,
  onNotificationPress,
  onCartPress,
  onSearchChange,
  searchPlaceholder = "What are you looking for?",
  hideSearchBar = false
}) => {
  const totalItems = useCartStore(state => state.totalItems);
  const unreadCount = useNotificationStore(state => state.unreadCount);
  const hookNavigation = useNavigation<NavigationProp>();
  const [userName, setUserName] = useState<string>("");
  const logoSource = require("../../assets/images/logo.png");

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const userDataString = await AsyncStorage.getItem('USER_DATA');
        if (userDataString) {
          const userData: UserData = JSON.parse(userDataString);
          setUserName(userData.name.split(' ')[0]); // Use first name only
        }
      } catch (error) {
        console.error('Failed to load user data:', error);
      }
    };

    loadUserData();
  }, []);

  const handleCartPress = () => {
    if (onCartPress) {
      onCartPress();
    } else {
      try {
        hookNavigation.navigate('CartScreen');
      } catch (error) {
        if (propNavigation) {
          propNavigation.navigate('CartScreen');
        } else {
          console.warn('Unable to navigate to CartScreen');
        }
      }
    }
  };

  const handleNotificationPress = () => {
    try {
      hookNavigation.navigate('NotificationsScreen');
    } catch (error) {
      if (propNavigation) {
        try {
          propNavigation.navigate('NotificationsScreen');
        } catch (propError) {
          console.warn('Both navigation methods failed:', error, propError);
          if (onNotificationPress) {
            onNotificationPress();
          }
        }
      } else {
        if (onNotificationPress) {
          onNotificationPress();
        }
      }
    }
  };
  
  return (
    <View className="bg-white px-2 py-2">
      {/* Top Row - Logo, Greeting, Notification */}
      <View className={`flex-row items-center justify-between ${hideSearchBar ? '' : 'mb-2'}`}>
        <TouchableOpacity 
          onPress={onLogoPress}
          className="p-2"
        >
          <Image 
            source={logoSource}
            className="w-32 h-32"
            resizeMode="contain"
          />
        </TouchableOpacity>
        
        <View className="flex-1 ml-4">
          <Text className="text-2xl font-bold text-gray-800">
            Hi {userName || "there"}!
          </Text>
          <Text className="text-gray-600 text-base">
            Start some farming deal
          </Text>
        </View>
        
        <View className="flex-row items-center space-x-3">
          {/* Cart Icon with dynamic badge */}
          <TouchableOpacity 
            onPress={handleCartPress}
            className="relative"
          >
            <View className="bg-gray-100 p-3 rounded-full">
              <Feather name="shopping-cart" size={20} color="#374151" />
            </View>
            {totalItems > 0 && (
              <View className="absolute -top-2 -right-2 min-w-7 h-7 bg-red-500 rounded-full items-center justify-center px-2">
                <Text className="text-white text-xs font-bold">
                  {totalItems > 99 ? '99+' : totalItems}
                </Text>
              </View>
            )}
          </TouchableOpacity>
                   
          {/* Notification Icon with dynamic badge */}
          <TouchableOpacity 
            onPress={handleNotificationPress}
            className="relative"
          >
            <View className="bg-green-500 p-3 rounded-full">
              <Feather name="bell" size={20} color="white" />
            </View>
            {unreadCount > 0 && (
              <View className="absolute -top-2 -right-2 min-w-7 h-7 bg-red-500 rounded-full items-center justify-center px-2">
                <Text className="text-white text-xs font-bold">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Search Bar - Conditionally rendered */}
      {!hideSearchBar && (
        <View className="relative">
          <View className="absolute left-4 top-1/2 -translate-y-1/2 z-10">
            <Feather name="search" size={20} color="#9CA3AF" />
          </View>
          <TextInput
            placeholder={searchPlaceholder}
            placeholderTextColor="#9CA3AF"
            onChangeText={onSearchChange}
            className="bg-gray-100 rounded-full py-4 pl-12 pr-4 text-gray-700 text-base border-2 border-green-200 focus:border-green-400"
          />
        </View>
      )}
    </View>
  );
};

export default Header;