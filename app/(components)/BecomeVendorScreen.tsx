import { View, Text, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import React, { useState } from 'react';
import { MaterialIcons } from '@expo/vector-icons';

const BecomeVendorScreen = () => {
  const [farmName, setFarmName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [yearsOperating, setYearsOperating] = useState('');

  return (
    <ScrollView className="flex-1 bg-gray-50 p-4">
      <Text className="text-2xl font-bold text-gray-800 mb-2">Become a Vendor</Text>
      <Text className="text-gray-500 mb-6">Sell your farm products directly to customers</Text>
      
      <View className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <Text className="text-lg font-medium text-gray-700 mb-4">Farm Information</Text>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Farm Name*</Text>
          <TextInput
            className="bg-gray-100 p-3 rounded-lg"
            placeholder="Green Valley Organic Farm"
            value={farmName}
            onChangeText={setFarmName}
          />
        </View>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Description*</Text>
          <TextInput
            className="bg-gray-100 p-3 rounded-lg h-24"
            placeholder="Tell customers about your farm and products..."
            multiline
            value={description}
            onChangeText={setDescription}
          />
        </View>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Location*</Text>
          <TextInput
            className="bg-gray-100 p-3 rounded-lg"
            placeholder="City, State"
            value={location}
            onChangeText={setLocation}
          />
        </View>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Years Operating</Text>
          <TextInput
            className="bg-gray-100 p-3 rounded-lg"
            placeholder="5"
            keyboardType="numeric"
            value={yearsOperating}
            onChangeText={setYearsOperating}
          />
        </View>
      </View>

      <View className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <Text className="text-lg font-medium text-gray-700 mb-4">Business Information</Text>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Business Type*</Text>
          <TouchableOpacity className="bg-gray-100 p-3 rounded-lg flex-row justify-between items-center">
            <Text className="text-gray-400">Select business type</Text>
            <MaterialIcons name="keyboard-arrow-down" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Tax ID (EIN)*</Text>
          <TextInput
            className="bg-gray-100 p-3 rounded-lg"
            placeholder="XX-XXXXXXX"
          />
        </View>
      </View>

      <View className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <Text className="text-lg font-medium text-gray-700 mb-4">Bank Information</Text>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Account Holder Name*</Text>
          <TextInput
            className="bg-gray-100 p-3 rounded-lg"
            placeholder="John Doe"
          />
        </View>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Account Number*</Text>
          <TextInput
            className="bg-gray-100 p-3 rounded-lg"
            placeholder="0000000000"
            keyboardType="numeric"
          />
        </View>
        
        <View className="mb-4">
          <Text className="text-gray-500 mb-1">Routing Number*</Text>
          <TextInput
            className="bg-gray-100 p-3 rounded-lg"
            placeholder="000000000"
            keyboardType="numeric"
          />
        </View>
      </View>

      <TouchableOpacity className="bg-green-600 p-4 rounded-full items-center mb-4">
        <Text className="text-white font-medium text-lg">Submit Application</Text>
      </TouchableOpacity>
      
      <Text className="text-gray-500 text-center text-sm">
        By submitting, you agree to our Vendor Terms and Conditions
      </Text>
    </ScrollView>
  );
};

export default BecomeVendorScreen;