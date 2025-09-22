import { View, Text, Switch, TouchableOpacity } from 'react-native';
import React, { useState } from 'react';
import { MaterialIcons, Feather, Ionicons } from '@expo/vector-icons';

const VendorSettingsScreen = () => {
  const [isEnabled, setIsEnabled] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  return (
    <View className="flex-1 bg-gray-50 p-4">
      <Text className="text-xl font-bold text-gray-800 mb-6">Vendor Settings</Text>
      
      <View className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <Text className="text-lg font-medium text-gray-700 mb-4">Store Status</Text>
        
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-gray-600">Online Status</Text>
          <Switch
            trackColor={{ false: "#e5e7eb", true: "#d1fae5" }}
            thumbColor={isEnabled ? "#34d399" : "#f3f4f6"}
            onValueChange={() => setIsEnabled(!isEnabled)}
            value={isEnabled}
          />
        </View>
        
        <View className="flex-row justify-between items-center">
          <Text className="text-gray-600">Vacation Mode</Text>
          <Switch
            trackColor={{ false: "#e5e7eb", true: "#fee2e2" }}
            thumbColor={!isEnabled ? "#f3f4f6" : "#f87171"}
            onValueChange={() => setIsEnabled(!isEnabled)}
            value={!isEnabled}
          />
        </View>
      </View>

      <View className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <Text className="text-lg font-medium text-gray-700 mb-4">Notifications</Text>
        
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-gray-600">Order Notifications</Text>
          <Switch
            trackColor={{ false: "#e5e7eb", true: "#d1fae5" }}
            thumbColor={notificationsEnabled ? "#34d399" : "#f3f4f6"}
            onValueChange={() => setNotificationsEnabled(!notificationsEnabled)}
            value={notificationsEnabled}
          />
        </View>
        
        <View className="flex-row justify-between items-center">
          <Text className="text-gray-600">Promotional Notifications</Text>
          <Switch
            trackColor={{ false: "#e5e7eb", true: "#d1fae5" }}
            thumbColor={notificationsEnabled ? "#34d399" : "#f3f4f6"}
            onValueChange={() => setNotificationsEnabled(!notificationsEnabled)}
            value={notificationsEnabled}
          />
        </View>
      </View>

      <View className="bg-white rounded-lg shadow-sm p-4">
        <TouchableOpacity className="flex-row items-center py-3 border-b border-gray-100">
          <MaterialIcons name="payment" size={22} color="#4B5563" />
          <Text className="ml-3 text-gray-700 flex-1">Payment Settings</Text>
          <Feather name="chevron-right" size={20} color="#9CA3AF" />
        </TouchableOpacity>
        
        <TouchableOpacity className="flex-row items-center py-3 border-b border-gray-100">
          <Ionicons name="document-text-outline" size={22} color="#4B5563" />
          <Text className="ml-3 text-gray-700 flex-1">Tax Information</Text>
          <Feather name="chevron-right" size={20} color="#9CA3AF" />
        </TouchableOpacity>
        
        <TouchableOpacity className="flex-row items-center py-3">
          <Feather name="truck" size={22} color="#4B5563" />
          <Text className="ml-3 text-gray-700 flex-1">Shipping Settings</Text>
          <Feather name="chevron-right" size={20} color="#9CA3AF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default VendorSettingsScreen;