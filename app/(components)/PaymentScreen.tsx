// src/screens/PaymentScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
  Image
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import useCartStore from '../../_store/cartStore'; 

interface PaymentScreenProps {
  navigation: any;
  route: any;
}

const PaymentScreen: React.FC<PaymentScreenProps> = ({ navigation, route }) => {
  const { cartItems, subtotal, deliveryFee, total, deliveryType, location } = route.params;
  const clearCart = useCartStore(state => state.clearCart);
  
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('momo');
  const [isProcessing, setIsProcessing] = useState(false);

  const paymentMethods = [
    {
      id: 'momo',
      name: 'Mobile Money',
      icon: 'smartphone',
      description: 'Pay with MTN/Vodafone/AirtelTigo'
    },
    {
      id: 'card',
      name: 'Credit/Debit Card',
      icon: 'credit-card',
      description: 'Visa, Mastercard, Verve'
    },
    {
      id: 'bank',
      name: 'Bank Transfer',
      icon: 'briefcase',
      description: 'Direct bank transfer'
    },
    {
      id: 'cash',
      name: 'Cash on Delivery',
      icon: 'dollar-sign',
      description: 'Pay when you receive'
    }
  ];

  const handlePayment = async () => {
    setIsProcessing(true);
    
    // Simulate payment processing
    setTimeout(() => {
      setIsProcessing(false);
      clearCart();
      Alert.alert(
        'Payment Successful!',
        'Your order has been placed successfully. You will receive a confirmation shortly.',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('OrderConfirmation', {
              orderId: `FD${Date.now()}`,
              total,
              paymentMethod: selectedPaymentMethod
            })
          }
        ]
      );
    }, 2000);
  };

  const renderOrderSummary = () => (
    <View className="bg-white mx-4 rounded-lg p-4 mb-4">
      <Text className="text-lg font-bold text-gray-800 mb-3">Order Summary</Text>
      
      {cartItems.slice(0, 2).map((item: any, index: number) => {
        const itemPrice = item.product.hasDiscount
          ? item.product.price - (item.product.price * (item.product.discountPercentage || 0) / 100)
          : item.product.price;
        
        return (
          <View key={item.id} className="flex-row items-center mb-2">
            <Image
              source={item.product.images[0]}
              className="w-12 h-12 rounded-lg mr-3"
              resizeMode="cover"
            />
            <View className="flex-1">
              <Text className="text-gray-800 font-medium" numberOfLines={1}>
                {item.product.name}
              </Text>
              <Text className="text-gray-600 text-sm">
                {item.quantity}pcs × GH₵{itemPrice.toFixed(2)}
              </Text>
            </View>
            <Text className="text-gray-800 font-semibold">
              GH₵{(itemPrice * item.quantity).toFixed(2)}
            </Text>
          </View>
        );
      })}
      
      {cartItems.length > 2 && (
        <Text className="text-gray-600 text-sm mb-3">
          +{cartItems.length - 2} more items
        </Text>
      )}
      
      <View className="border-t border-gray-200 pt-3">
        <View className="flex-row justify-between mb-1">
          <Text className="text-gray-600">Subtotal</Text>
          <Text className="text-gray-800">GH₵{subtotal.toFixed(2)}</Text>
        </View>
        <View className="flex-row justify-between mb-1">
          <Text className="text-gray-600">Delivery Fee</Text>
          <Text className="text-gray-800">GH₵{deliveryFee.toFixed(2)}</Text>
        </View>
        <View className="flex-row justify-between pt-2 border-t border-gray-200">
          <Text className="text-lg font-bold text-gray-800">Total</Text>
          <Text className="text-lg font-bold text-green-600">GH₵{total.toFixed(2)}</Text>
        </View>
      </View>
    </View>
  );

  const renderDeliveryInfo = () => (
    <View className="bg-white mx-4 rounded-lg p-4 mb-4">
      <Text className="text-lg font-bold text-gray-800 mb-3">Delivery Information</Text>
      <View className="flex-row items-center mb-2">
        <Feather name="truck" size={16} color="#6B7280" />
        <Text className="text-gray-600 ml-2 flex-1">{deliveryType}</Text>
      </View>
      <View className="flex-row items-start">
        <Feather name="map-pin" size={16} color="#6B7280" />
        <Text className="text-gray-600 ml-2 flex-1">{location}</Text>
      </View>
    </View>
  );

  const renderPaymentMethods = () => (
    <View className="bg-white mx-4 rounded-lg p-4 mb-4">
      <Text className="text-lg font-bold text-gray-800 mb-3">Payment Method</Text>
      
      {paymentMethods.map((method) => (
        <TouchableOpacity
          key={method.id}
          className={`flex-row items-center p-3 rounded-lg mb-2 ${
            selectedPaymentMethod === method.id ? 'bg-green-50 border border-green-200' : 'bg-gray-50'
          }`}
          onPress={() => setSelectedPaymentMethod(method.id)}
        >
          <View className={`w-5 h-5 rounded-full border-2 mr-3 ${
            selectedPaymentMethod === method.id ? 'border-green-500 bg-green-500' : 'border-gray-300'
          }`}>
            {selectedPaymentMethod === method.id && (
              <View className="w-full h-full rounded-full bg-green-500 flex items-center justify-center">
                <Feather name="check" size={12} color="white" />
              </View>
            )}
          </View>
          
          <View className={`w-10 h-10 rounded-lg mr-3 flex items-center justify-center ${
            selectedPaymentMethod === method.id ? 'bg-green-100' : 'bg-gray-200'
          }`}>
            <Feather 
              name={method.icon as any} 
              size={20} 
              color={selectedPaymentMethod === method.id ? '#10B981' : '#6B7280'} 
            />
          </View>
          
          <View className="flex-1">
            <Text className={`font-semibold ${
              selectedPaymentMethod === method.id ? 'text-green-700' : 'text-gray-800'
            }`}>
              {method.name}
            </Text>
            <Text className="text-gray-600 text-sm">{method.description}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-100">
      <StatusBar barStyle="dark-content" backgroundColor="#F3F4F6" />
      
      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center border-b border-gray-200">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color="#374151" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-gray-800 ml-4">Payment</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {renderOrderSummary()}
        {renderDeliveryInfo()}
        {renderPaymentMethods()}
      </ScrollView>

      {/* Payment Button */}
      <View className="bg-white px-4 py-3 border-t border-gray-200">
        <TouchableOpacity
          className={`py-4 rounded-lg flex-row items-center justify-center ${
            isProcessing ? 'bg-gray-400' : 'bg-green-600'
          }`}
          onPress={handlePayment}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <>
              <Feather name="loader" size={20} color="white" />
              <Text className="text-white font-bold text-lg ml-2">Processing...</Text>
            </>
          ) : (
            <>
              <Feather name="credit-card" size={20} color="white" />
              <Text className="text-white font-bold text-lg ml-2">
                Pay GH₵{total.toFixed(2)}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default PaymentScreen;