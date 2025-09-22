// src/screens/OrderConfirmationScreen.tsx
import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Image
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import useNotificationStore from '../../_store/notificationStore';
import useOrdersStore, { OrderItem } from '../../_store/ordersStore';

interface OrderConfirmationScreenProps {
  navigation: any;
  route: any;
}

const OrderConfirmationScreen: React.FC<OrderConfirmationScreenProps> = ({ 
  navigation, 
  route 
}) => {
  const { orderId, total, paymentMethod, items = [] } = route.params;
  const addNotification = useNotificationStore(state => state.addNotification);
  const addOrder = useOrdersStore(state => state.addOrder);
  
  useEffect(() => {
    // Add notification for successful order
    addNotification({
      title: 'Order Confirmed!',
      message: `Your order #${orderId} has been confirmed and is being prepared.`,
      type: 'success',
      orderId: orderId
    });

    // Add order to orders store
    addOrder({
      id: `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      orderId: orderId,
      items: items as OrderItem[],
      total: total,
      paymentMethod: paymentMethod,
      status: 'preparing',
      estimatedDelivery: Date.now() + (30 * 60 * 1000), // 30 minutes from now
      deliveryAddress: 'Default delivery address', // You can pass this from route params
    });
  }, [orderId, total, paymentMethod, items, addNotification, addOrder]);

  const getPaymentMethodDisplay = (method: string) => {
    const methods: { [key: string]: string } = {
      'momo': 'Mobile Money',
      'card': 'Credit/Debit Card',
      'bank': 'Bank Transfer',
      'cash': 'Cash on Delivery'
    };
    return methods[method] || method;
  };

  const estimatedDeliveryTime = () => {
    const now = new Date();
    const deliveryTime = new Date(now.getTime() + (30 * 60 * 1000)); // 30 minutes from now
    return deliveryTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-100">
      <StatusBar barStyle="dark-content" backgroundColor="#F3F4F6" />
      
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* Success Animation/Icon */}
        <View className="items-center py-8">
          <View className="w-24 h-24 bg-green-100 rounded-full items-center justify-center mb-4">
            <Feather name="check-circle" size={48} color="#10B981" />
          </View>
          <Text className="text-2xl font-bold text-gray-800 mb-2">
            Order Confirmed!
          </Text>
          <Text className="text-gray-600 text-center px-6">
            Thank you for your order. We're preparing your items now.
          </Text>
        </View>

        {/* Order Details Card */}
        <View className="bg-white mx-4 rounded-lg p-6 mb-4">
          <Text className="text-lg font-bold text-gray-800 mb-4">Order Details</Text>
          
          <View className="space-y-3">
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-600">Order ID</Text>
              <Text className="text-gray-800 font-semibold">{orderId}</Text>
            </View>
            
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-600">Total Amount</Text>
              <Text className="text-green-600 font-bold text-lg">GH₵{total.toFixed(2)}</Text>
            </View>
            
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-600">Payment Method</Text>
              <Text className="text-gray-800 font-semibold">
                {getPaymentMethodDisplay(paymentMethod)}
              </Text>
            </View>
            
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-600">Order Status</Text>
              <View className="bg-yellow-100 px-3 py-1 rounded-full">
                <Text className="text-yellow-800 font-semibold text-sm">Preparing</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Order Items */}
        {items && items.length > 0 && (
          <View className="bg-white mx-4 rounded-lg p-6 mb-4">
            <Text className="text-lg font-bold text-gray-800 mb-4">Order Items</Text>
            
            {items.map((item: OrderItem, index: number) => (
              <View key={item.id || index} className="flex-row items-center py-3 border-b border-gray-100 last:border-b-0">
                {item.image && (
                  <Image source={{ uri: item.image }} className="w-12 h-12 rounded-lg mr-3" />
                )}
                <View className="flex-1">
                  <Text className="text-gray-800 font-semibold">{item.name}</Text>
                  <Text className="text-gray-600 text-sm">Qty: {item.quantity}</Text>
                </View>
                <Text className="text-gray-800 font-semibold">
                  GH₵{(item.price * item.quantity).toFixed(2)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Delivery Info Card */}
        <View className="bg-white mx-4 rounded-lg p-6 mb-4">
          <Text className="text-lg font-bold text-gray-800 mb-4">Delivery Information</Text>
          
          <View className="flex-row items-center mb-3">
            <View className="w-10 h-10 bg-green-100 rounded-full items-center justify-center mr-3">
              <Feather name="clock" size={20} color="#10B981" />
            </View>
            <View className="flex-1">
              <Text className="text-gray-800 font-semibold">Estimated Delivery</Text>
              <Text className="text-gray-600">{estimatedDeliveryTime()} (30-45 mins)</Text>
            </View>
          </View>
          
          <View className="flex-row items-center">
            <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center mr-3">
              <Feather name="truck" size={20} color="#3B82F6" />
            </View>
            <View className="flex-1">
              <Text className="text-gray-800 font-semibold">Delivery Status</Text>
              <Text className="text-gray-600">Your order is being prepared</Text>
            </View>
          </View>
        </View>

        {/* Order Timeline */}
        <View className="bg-white mx-4 rounded-lg p-6 mb-4">
          <Text className="text-lg font-bold text-gray-800 mb-4">Order Timeline</Text>
          
          <View className="space-y-4">
            {/* Order Placed */}
            <View className="flex-row items-center">
              <View className="w-6 h-6 bg-green-500 rounded-full items-center justify-center mr-4">
                <Feather name="check" size={12} color="white" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-800 font-semibold">Order Placed</Text>
                <Text className="text-gray-600 text-sm">Just now</Text>
              </View>
            </View>
            
            {/* Order Confirmed */}
            <View className="flex-row items-center">
              <View className="w-6 h-6 bg-green-500 rounded-full items-center justify-center mr-4">
                <Feather name="check" size={12} color="white" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-800 font-semibold">Order Confirmed</Text>
                <Text className="text-gray-600 text-sm">Just now</Text>
              </View>
            </View>
            
            {/* Preparing */}
            <View className="flex-row items-center">
              <View className="w-6 h-6 bg-yellow-500 rounded-full items-center justify-center mr-4">
                <Feather name="clock" size={12} color="white" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-800 font-semibold">Preparing Your Order</Text>
                <Text className="text-gray-600 text-sm">In progress</Text>
              </View>
            </View>
            
            {/* Out for Delivery */}
            <View className="flex-row items-center">
              <View className="w-6 h-6 bg-gray-300 rounded-full items-center justify-center mr-4">
                <Feather name="truck" size={12} color="white" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-600">Out for Delivery</Text>
                <Text className="text-gray-500 text-sm">Pending</Text>
              </View>
            </View>
            
            {/* Delivered */}
            <View className="flex-row items-center">
              <View className="w-6 h-6 bg-gray-300 rounded-full items-center justify-center mr-4">
                <Feather name="package" size={12} color="white" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-600">Delivered</Text>
                <Text className="text-gray-500 text-sm">Pending</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Contact Support */}
        <View className="bg-white mx-4 rounded-lg p-6 mb-4">
          <Text className="text-lg font-bold text-gray-800 mb-4">Need Help?</Text>
          
          <View className="flex-row space-x-4">
            <TouchableOpacity className="flex-1 bg-green-50 p-4 rounded-lg items-center">
              <Feather name="message-circle" size={24} color="#10B981" />
              <Text className="text-green-700 font-semibold mt-2">Chat Support</Text>
            </TouchableOpacity>
            
            <TouchableOpacity className="flex-1 bg-blue-50 p-4 rounded-lg items-center">
              <Feather name="phone" size={24} color="#3B82F6" />
              <Text className="text-blue-700 font-semibold mt-2">Call Us</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Actions */}
      <View className="bg-white px-4 py-3 border-t border-gray-200">
        <View className="flex-row space-x-3">
          <TouchableOpacity
            className="flex-1 bg-gray-100 py-4 rounded-lg items-center"
            onPress={() => navigation.navigate('OrderTracking', { orderId })}
          >
            <Text className="text-gray-700 font-semibold">Track Order</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            className="flex-1 bg-blue-100 py-4 rounded-lg items-center mr-2"
            onPress={() => navigation.navigate('Orders')}
          >
            <Text className="text-blue-700 font-semibold">View Orders</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            className="flex-1 bg-green-600 py-4 rounded-lg items-center"
            onPress={() => navigation.navigate('Home')}
          >
            <Text className="text-white font-semibold">Continue Shopping</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default OrderConfirmationScreen;