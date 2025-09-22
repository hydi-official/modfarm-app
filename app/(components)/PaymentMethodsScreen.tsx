import { View, Text, TouchableOpacity, FlatList, Image } from 'react-native';
import React from 'react';
import { MaterialIcons, Feather } from '@expo/vector-icons';

const paymentMethods = [
  {
    id: '1',
    type: 'Visa',
    last4: '4242',
    expiry: '12/25',
    isDefault: true,
    icon: require('../../assets/images/cars.jpg')
  },
  {
    id: '2',
    type: 'Mastercard',
    last4: '5555',
    expiry: '08/24',
    isDefault: false,
    icon: require('../../assets/images/cars.jpg')
  },
];

const PaymentMethodsScreen = () => {
  return (
    <View className="flex-1 bg-gray-50 p-4">
      <View className="flex-row justify-between items-center mb-6">
        <Text className="text-xl font-bold text-gray-800">Payment Methods</Text>
        <TouchableOpacity className="bg-green-600 px-4 py-2 rounded-full flex-row items-center">
          <Feather name="plus" size={16} color="white" />
          <Text className="text-white ml-1">Add New</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={paymentMethods}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-lg shadow-sm mb-4">
            <View className="flex-row items-center mb-3">
              <Image source={item.icon} className="w-10 h-6 mr-3" />
              <Text className="font-medium text-gray-800">•••• •••• •••• {item.last4}</Text>
            </View>
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-500">Expires {item.expiry}</Text>
              {item.isDefault ? (
                <View className="bg-green-100 px-2 py-1 rounded-full">
                  <Text className="text-green-800 text-xs">Default</Text>
                </View>
              ) : (
                <TouchableOpacity>
                  <Text className="text-green-600">Set as default</Text>
                </TouchableOpacity>
              )}
            </View>
            <View className="flex-row justify-end space-x-4 mt-3">
              <TouchableOpacity className="flex-row items-center">
                <MaterialIcons name="edit" size={18} color="#4B5563" />
                <Text className="text-gray-600 ml-1">Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity className="flex-row items-center">
                <MaterialIcons name="delete-outline" size={18} color="#EF4444" />
                <Text className="text-red-500 ml-1">Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
};

export default PaymentMethodsScreen;