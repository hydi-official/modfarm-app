import { View, Text, TouchableOpacity, FlatList } from 'react-native';
import React from 'react';
import { MaterialIcons, Feather } from '@expo/vector-icons';

const addresses = [
  {
    id: '1',
    name: 'Home',
    address: '123 Farm Street, Green Valley, CA 90210',
    isDefault: true
  },
  {
    id: '2',
    name: 'Work',
    address: '456 Agriculture Blvd, Suite 200, Farmville, CA 90210',
    isDefault: false
  },
];

const AddressesScreen = () => {
  return (
    <View className="flex-1 bg-gray-50 p-4">
      <View className="flex-row justify-between items-center mb-6">
        <Text className="text-xl font-bold text-gray-800">Saved Addresses</Text>
        <TouchableOpacity className="bg-green-600 px-4 py-2 rounded-full flex-row items-center">
          <Feather name="plus" size={16} color="white" />
          <Text className="text-white ml-1">Add New</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={addresses}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View className="bg-white p-4 rounded-lg shadow-sm mb-4">
            <View className="flex-row justify-between items-start mb-2">
              <Text className="font-medium text-gray-800">{item.name}</Text>
              {item.isDefault && (
                <View className="bg-green-100 px-2 py-1 rounded-full">
                  <Text className="text-green-800 text-xs">Default</Text>
                </View>
              )}
            </View>
            <Text className="text-gray-600 mb-4">{item.address}</Text>
            <View className="flex-row justify-end space-x-4">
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

export default AddressesScreen;