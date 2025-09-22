// src/screens/CartScreen.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  Linking,
  Modal,
  AppState
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import useCartStore, { CartItem } from '../../_store/cartStore';
import Header from '../(components)/Header';

interface CartScreenProps {
  navigation: any; // Replace with proper navigation type
}

interface OrderItem {
  product: string;
  quantity: number;
  price: number;
}

interface ShippingInfo {
  address: string;
  city: string;
  phoneNo: string;
  paymentMethod: 'pickup' | 'paystack';
}

interface OrderResponse {
  success: boolean;
  message: string;
  data: {
    order?: any;
    paymentUrl?: string;
    orderItems?: any[];
    shippingInfo?: any;
    user?: string;
    paymentInfo?: {
      paystackReference?: string;
    };
    itemsPrice?: number;
    taxPrice?: number;
    shippingPrice?: number;
    totalPrice?: number;
    orderStatus?: string;
    _id?: string;
    createdAt?: string;
  };
}

const CartScreen: React.FC<CartScreenProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  
  const {
    items,
    totalItems,
    subtotal,
    total,
    updateQuantity,
    removeItem,
    clearCart
  } = useCartStore();

  const [promoCode, setPromoCode] = useState('');
  const [selectedDeliveryType, setSelectedDeliveryType] = useState<'pickup' | 'paystack'>('pickup');
  const [selectedLocation, setSelectedLocation] = useState('Madina, Accra');
  const [isProcessingOrder, setIsProcessingOrder] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState<{
    paymentUrl: string;
    reference: string;
    orderId: string;
  } | null>(null);

  const appState = useRef(AppState.currentState);
  const paymentInitiated = useRef(false);

  const finalTotal = subtotal; // Remove delivery fee calculation

  // Enhanced app state listener for payment return detection
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      console.log('App state changed:', appState.current, '->', nextAppState);
      
      // Detect when app becomes active after being in background
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        console.log('App came to foreground');
        
        // If payment modal is open and payment was initiated, assume payment is complete
        if (showPaymentModal && paymentInitiated.current) {
          console.log('Payment return detected, navigating to orders...');
          
          // Add a small delay to ensure smooth transition
          setTimeout(() => {
            handlePaymentReturn();
          }, 500);
        }
      }
      
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => subscription?.remove();
  }, [showPaymentModal]);

  // Reset payment initiated flag when modal closes
  useEffect(() => {
    if (!showPaymentModal) {
      paymentInitiated.current = false;
    }
  }, [showPaymentModal]);

  // Function to get stored auth token
  const getAuthToken = async (): Promise<string | null> => {
    try {
      const token = await AsyncStorage.getItem('ACCESS_TOKEN');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  const handleQuantityChange = (id: string, change: number) => {
    const item = items.find(item => item.id === id);
    if (item) {
      const newQuantity = item.quantity + change;
      if (newQuantity > 0) {
        updateQuantity(id, newQuantity);
      } else {
        Alert.alert(
          'Remove Item',
          'Do you want to remove this item from your cart?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Remove', onPress: () => removeItem(id), style: 'destructive' }
          ]
        );
      }
    }
  };

  const handleDeliveryTypeChange = () => {
    Alert.alert(
      'Select Payment Method',
      'Choose your preferred payment and delivery option',
      [
        {
          text: 'Pickup (Free)',
          onPress: () => setSelectedDeliveryType('pickup')
        },
        {
          text: 'Delivery + Paystack',
          onPress: () => setSelectedDeliveryType('paystack')
        },
        {
          text: 'Cancel',
          style: 'cancel'
        }
      ]
    );
  };

  const createOrder = async (): Promise<OrderResponse | null> => {
    try {
      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return null;
      }

      // Prepare order items
      const orderItems: OrderItem[] = items.map(item => {
        const itemPrice = item.product.hasDiscount
          ? item.product.price - (item.product.price * (item.product.discountPercentage || 0) / 100)
          : item.product.price;
        
        return {
          product: item.product.id,
          quantity: item.quantity,
          price: itemPrice
        };
      });

      // Prepare shipping info
      const shippingInfo: ShippingInfo = {
        address: selectedLocation,
        city: 'Accra',
        phoneNo: '+233123456789', // You should get this from user profile or input
        paymentMethod: selectedDeliveryType
      };

      const requestBody = {
        orderItems,
        shippingInfo
      };

      // Choose the correct endpoint based on payment method
      const endpoint = selectedDeliveryType === 'pickup' 
        ? 'https://modfarm-backend.onrender.com/api/orders'
        : 'https://modfarm-backend.onrender.com/api/orders';

      console.log('Creating order with:', requestBody);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      const result: OrderResponse = await response.json();

      console.log('Order creation response:', result);

      if (result.success) {
        return result;
      } else {
        throw new Error(result.message || 'Failed to create order');
      }
    } catch (error) {
      console.error('Error creating order:', error);
      
      let errorMessage = 'Failed to create order. Please try again.';
      
      if (error.message.includes('Network request failed')) {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      } else if (error.message.includes('401')) {
        errorMessage = 'Session expired. Please login again.';
        navigation.navigate('Login');
        return null;
      }
      
      Alert.alert('Error', errorMessage);
      return null;
    }
  };

  const handlePaystackPayment = async (paymentUrl: string, reference: string, orderId: string) => {
    try {
      // Store payment data and show modal
      setPaymentData({
        paymentUrl,
        reference,
        orderId
      });
      setShowPaymentModal(true);
    } catch (error) {
      console.error('Error handling payment:', error);
      Alert.alert('Error', 'Failed to initiate payment');
    }
  };

  const openPaymentUrl = async () => {
    if (!paymentData) return;

    try {
      const supported = await Linking.canOpenURL(paymentData.paymentUrl);
      
      if (supported) {
        // Mark that payment has been initiated
        paymentInitiated.current = true;
        console.log('Payment initiated, opening URL...');
        
        await Linking.openURL(paymentData.paymentUrl);
      } else {
        Alert.alert('Error', 'Cannot open payment URL');
      }
    } catch (error) {
      console.error('Error opening payment URL:', error);
      Alert.alert('Error', 'Failed to open payment page');
    }
  };

  const handlePaymentReturn = () => {
    console.log('Handling payment return...');
    
    // Clear cart and navigate to orders
    clearCart();
    setShowPaymentModal(false);
    setPaymentData(null);
    paymentInitiated.current = false;
    
    // Show success message and navigate
    Alert.alert(
      'Payment Completed!',
      'Your order has been placed successfully.',
      [
        {
          text: 'View Orders',
          onPress: () => navigation.navigate('Orders')
        }
      ],
      { cancelable: false }
    );
  };

  // Manual navigation option for users
  const handleManualNavigation = () => {
    Alert.alert(
      'Payment Status',
      'Have you completed your payment?',
      [
        {
          text: 'Not Yet',
          style: 'cancel'
        },
        {
          text: 'Yes, Payment Complete',
          onPress: handlePaymentReturn
        }
      ]
    );
  };

  const handleContinue = async () => {
    if (items.length === 0) {
      Alert.alert('Empty Cart', 'Please add items to your cart before continuing.');
      return;
    }

    setIsProcessingOrder(true);

    try {
      const orderResult = await createOrder();
      
      if (!orderResult) {
        setIsProcessingOrder(false);
        return;
      }

      if (selectedDeliveryType === 'pickup') {
        // For pickup orders, show success and navigate to Orders
        Alert.alert(
          'Order Placed Successfully!',
          'Your order has been placed. You can contact the vendor for pick up',
          [
            {
              text: 'View Orders',
              onPress: () => {
                clearCart();
                navigation.navigate('Orders'); // Navigate to Orders screen
              }
            }
          ]
        );
      } else {
        // For Paystack orders, show payment modal
        if (orderResult.data.paymentUrl && orderResult.data.order?.paymentInfo?.paystackReference) {
          await handlePaystackPayment(
            orderResult.data.paymentUrl,
            orderResult.data.order.paymentInfo.paystackReference,
            orderResult.data.order._id
          );
        } else {
          Alert.alert('Error', 'Payment URL not received. Please try again.');
        }
      }
    } catch (error) {
      console.error('Error in handleContinue:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsProcessingOrder(false);
    }
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleNotificationPress = () => {
    console.log('Notification pressed');
  };

  // In CartScreen.tsx - Fix the renderCartItem function

const renderCartItem = ({ item }: { item: CartItem }) => {
  const itemPrice = item.product.hasDiscount
    ? item.product.price - (item.product.price * (item.product.discountPercentage || 0) / 100)
    : item.product.price;

  return (
    <View className="bg-white rounded-lg p-4 mb-3 mx-4 shadow-sm border border-gray-100">
      <View className="flex-row">
        {/* Product Image - FIXED */}
        <Image
          source={{ 
            uri: item.product.images && item.product.images[0] && item.product.images[0].url 
              ? item.product.images[0].url 
              : 'https://via.placeholder.com/150' // fallback image
          }}
          className="w-16 h-16 rounded-lg"
          resizeMode="cover"
        />
        
        {/* Product Details */}
        <View className="flex-1 ml-3">
          <View className="flex-row items-center mb-1">
          
            <Text className="text-lg font-semibold text-gray-800 flex-1">
              {item.product.name}
            </Text>
          </View>
          
          <Text className="text-sm text-gray-600 mb-2">
            {item.selectedSize ? `${item.selectedSize} Basket` : '5 Basket'}
          </Text>
          
          <Text className="text-lg font-bold text-gray-800">
            GH₵{itemPrice.toFixed(2)}
          </Text>
        </View>
        
        {/* Quantity Controls */}
        <View className="items-center">
          <View className="flex-row items-center bg-gray-100 rounded-full">
            <TouchableOpacity
              onPress={() => handleQuantityChange(item.id, -1)}
              className="w-8 h-8 bg-green-500 rounded-full items-center justify-center"
              disabled={isProcessingOrder}
            >
              <Feather name="minus" size={14} color="white" />
            </TouchableOpacity>
            
            <Text className="mx-4 text-base font-semibold">
              {item.quantity}pcs
            </Text>
            
            <TouchableOpacity
              onPress={() => handleQuantityChange(item.id, 1)}
              className="w-8 h-8 bg-green-500 rounded-full items-center justify-center"
              disabled={isProcessingOrder}
            >
              <Feather name="plus" size={14} color="white" />
            </TouchableOpacity>
          </View>
          
          <Text className="text-lg font-bold text-gray-800 mt-2">
            GH₵{(itemPrice * item.quantity).toFixed(2)}
          </Text>
        </View>
      </View>
    </View>
  );
};

  const EmptyCart = () => (
    <View className="flex-1 items-center justify-center px-4">
      <Feather name="shopping-cart" size={80} color="#E5E7EB" />
      <Text className="text-2xl font-bold text-gray-400 mt-4 mb-2">
        Your cart is empty
      </Text>
      <Text className="text-gray-500 text-center mb-6">
        Add some delicious items to get started
      </Text>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        className="bg-green-500 px-8 py-3 rounded-full"
      >
        <Text className="text-white font-semibold text-lg">
          Start Shopping
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View className="flex-1 bg-gray-50">
      <StatusBar barStyle="dark-content" />
      
      {/* Header with manual safe area padding */}
      <View 
        className="bg-white" 
        style={{ paddingTop: insets.top }}
      >
        <Header
          navigation={navigation}
          onLogoPress={handleGoBack}
          onNotificationPress={handleNotificationPress}
          hideSearchBar={true}
        />
      </View>

      {/* Cart Content */}
      {items.length === 0 ? (
        <EmptyCart />
      ) : (
        <>
          {/* Cart Title */}
          <View className="px-4 py-2 bg-white border-b border-gray-100">
            <Text className="text-xl font-bold text-gray-800">
              My Cart ({totalItems} {totalItems === 1 ? 'item' : 'items'})
            </Text>
          </View>

          {/* Cart Items */}
          <FlatList
            data={items}
            renderItem={renderCartItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            className="flex-1"
            contentContainerStyle={{ paddingVertical: 16 }}
          />

          {/* Bottom Section */}
          <View className="bg-white border-t border-gray-100">
            {/* Promo Code Section */}
            <View className="px-4 py-3 bg-green-50">
              <View className="flex-row items-center justify-between">
                <TextInput
                  placeholder="Enter Promocode"
                  value={promoCode}
                  onChangeText={setPromoCode}
                  className="flex-1 text-gray-700 text-base"
                  editable={!isProcessingOrder}
                />
                <TouchableOpacity disabled={isProcessingOrder}>
                  <Text className="text-green-600 font-semibold">
                    View offers
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Order Summary */}
            <View className="px-4 py-3">
              <View className="flex-row justify-between mb-3">
                <Text className="text-gray-600">Sub Total</Text>
                <Text className="text-gray-800 font-semibold">
                  GH₵{subtotal.toFixed(2)}
                </Text>
              </View>
              <View className="border-t border-gray-200 pt-2">
                <View className="flex-row justify-between items-center">
                  <Text className="text-green-600 font-bold text-lg">
                    Total Amount
                  </Text>
                  <Text className="text-green-600 font-bold text-lg">
                    GH₵{finalTotal.toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Location Input */}
            <View className="px-4 pb-3">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-gray-700 font-medium">Payment & Delivery</Text>
                <TouchableOpacity 
                  className="flex-row items-center bg-gray-100 px-3 py-2 rounded-lg"
                  onPress={handleDeliveryTypeChange}
                  disabled={isProcessingOrder}
                >
                  <Text className="text-gray-700 mr-2 capitalize">
                    {selectedDeliveryType === 'pickup' ? 'Pickup' : 'Paystack Payment'}
                  </Text>
                  <Feather name="chevron-down" size={16} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {/* Editable Location Input */}
              <View className="mb-4">
                <Text className="text-gray-700 font-medium mb-2">Delivery Location</Text>
                <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-lg px-3 py-3">
                  <Feather name="map-pin" size={16} color="#6B7280" />
                  <TextInput
                    value={selectedLocation}
                    onChangeText={setSelectedLocation}
                    placeholder="Enter your delivery location"
                    className="flex-1 ml-2 text-gray-700"
                    editable={!isProcessingOrder}
                  />
                </View>
              </View>
            </View>

            {/* Payment Method Info */}
            <View className="px-4 py-3 bg-gray-50 border-t border-gray-100">
              <View className="flex-row items-center">
                <Feather 
                  name={selectedDeliveryType === 'pickup' ? 'package' : 'credit-card'} 
                  size={16} 
                  color="#6B7280" 
                />
                <Text className="text-sm text-gray-600 ml-2">
                  {selectedDeliveryType === 'pickup' 
                    ? 'Pay on pickup - No delivery charge' 
                    : 'Online payment via Paystack + Home delivery'
                  }
                </Text>
              </View>
            </View>

            {/* Continue Button */}
            <View className="px-4 pb-4 pt-2">
              <TouchableOpacity
                onPress={handleContinue}
                className={`py-4 rounded-lg items-center flex-row justify-center ${
                  isProcessingOrder ? 'bg-gray-400' : 'bg-green-500'
                }`}
                disabled={isProcessingOrder}
              >
                {isProcessingOrder && (
                  <ActivityIndicator size="small" color="white" style={{ marginRight: 8 }} />
                )}
                <Text className="text-white font-bold text-lg">
                  {isProcessingOrder 
                    ? 'Processing...' 
                    : selectedDeliveryType === 'pickup' 
                      ? 'Place Order' 
                      : 'Place Order & Pay'
                  }
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {/* Payment Modal */}
      <Modal
        visible={showPaymentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          Alert.alert(
            'Cancel Payment',
            'Are you sure you want to cancel the payment? Your order will remain unpaid.',
            [
              { text: 'Continue Payment', style: 'cancel' },
              { 
                text: 'Cancel', 
                style: 'destructive',
                onPress: () => {
                  setShowPaymentModal(false);
                  setPaymentData(null);
                  paymentInitiated.current = false;
                }
              }
            ]
          );
        }}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
          {/* Modal Header */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingVertical: 16,
            backgroundColor: 'white',
            borderBottomWidth: 1,
            borderBottomColor: '#E5E7EB'
          }}>
            <TouchableOpacity 
              onPress={() => {
                Alert.alert(
                  'Cancel Payment',
                  'Are you sure you want to cancel the payment? Your order will remain unpaid.',
                  [
                    { text: 'Continue Payment', style: 'cancel' },
                    { 
                      text: 'Cancel', 
                      style: 'destructive',
                      onPress: () => {
                        setShowPaymentModal(false);
                        setPaymentData(null);
                        paymentInitiated.current = false;
                      }
                    }
                  ]
                );
              }}
              style={{ padding: 4 }}
            >
              <Feather name="x" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={{
              fontSize: 20,
              fontWeight: 'bold',
              color: '#1F2937'
            }}>
              Complete Payment
            </Text>
            <TouchableOpacity 
              onPress={handleManualNavigation}
              style={{ padding: 4 }}
            >
              <Feather name="check-circle" size={24} color="#10B981" />
            </TouchableOpacity>
          </View>

          {/* Modal Content */}
          <View style={{ flex: 1, padding: 20 }}>
            {/* Order Success Info */}
            <View style={{
              backgroundColor: 'white',
              borderRadius: 16,
              padding: 24,
              alignItems: 'center',
              marginBottom: 20,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 8,
              elevation: 2
            }}>
              <View style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: '#DCFCE7',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16
              }}>
                <Feather name="check-circle" size={32} color="#10B981" />
              </View>
              
              <Text style={{
                fontSize: 24,
                fontWeight: 'bold',
                color: '#1F2937',
                marginBottom: 8,
                textAlign: 'center'
              }}>
                Order Placed Successfully!
              </Text>
              
              <Text style={{
                fontSize: 16,
                color: '#6B7280',
                textAlign: 'center',
                marginBottom: 20,
                lineHeight: 24
              }}>
                Your order has been created. Please complete the payment to finalize your purchase.
              </Text>

              {/* Order Details */}
              <View style={{
                backgroundColor: '#F9FAFB',
                borderRadius: 12,
                padding: 16,
                width: '100%'
              }}>
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginBottom: 8
                }}>
                  <Text style={{ color: '#6B7280' }}>Order ID:</Text>
                  <Text style={{ color: '#1F2937', fontWeight: '600' }}>
                    {paymentData?.orderId?.slice(-8).toUpperCase()}
                  </Text>
                </View>
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginBottom: 8
                }}>
                  <Text style={{ color: '#6B7280' }}>Amount:</Text>
                  <Text style={{ color: '#1F2937', fontWeight: '600' }}>
                    GH₵{finalTotal.toFixed(2)}
                  </Text>
                </View>
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between'
                }}>
                  <Text style={{ color: '#6B7280' }}>Payment Method:</Text>
                  <Text style={{ color: '#1F2937', fontWeight: '600' }}>
                    Paystack
                  </Text>
                </View>
              </View>
            </View>

            {/* Payment Instructions */}
            <View style={{
              backgroundColor: '#EFF6FF',
              borderRadius: 12,
              padding: 16,
              marginBottom: 24,
              borderWidth: 1,
              borderColor: '#DBEAFE'
            }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 12
              }}>
                <Feather name="info" size={20} color="#3B82F6" />
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: '#1E40AF',
                  marginLeft: 8
                }}>
                  Payment Instructions
                </Text>
              </View>
              <Text style={{
                fontSize: 14,
                color: '#1E40AF',
                lineHeight: 20
              }}>
                1. Tap "Pay Now" to open Paystack payment page{'\n'}
                2. Complete your payment using your preferred method{'\n'}
                3. Return to this app - we'll automatically navigate you to your orders
              </Text>
            </View>

            <View style={{ flex: 1 }} />

            {/* Payment Button */}
            <TouchableOpacity
              onPress={openPaymentUrl}
              style={{
                backgroundColor: '#10B981',
                paddingVertical: 16,
                borderRadius: 12,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                marginBottom: 12
              }}
            >
              <Feather name="credit-card" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={{
                color: 'white',
                fontSize: 18,
                fontWeight: 'bold'
              }}>
                Pay Now
              </Text>
            </TouchableOpacity>

            {/* Manual Navigation Button */}
            <TouchableOpacity
              onPress={handleManualNavigation}
              style={{
                backgroundColor: '#F3F4F6',
                paddingVertical: 12,
                borderRadius: 8,
                alignItems: 'center',
                marginBottom: 16
              }}
            >
              <Text style={{
                color: '#374151',
                fontSize: 14,
                fontWeight: '600'
              }}>
                Already Paid? Tap here to continue
              </Text>
            </TouchableOpacity>

            {/* Return Instructions */}
            <View style={{
              padding: 12,
              backgroundColor: '#F3F4F6',
              borderRadius: 8
            }}>
              <Text style={{
                fontSize: 12,
                color: '#6B7280',
                textAlign: 'center'
              }}>
                The app will automatically detect when you return from payment and navigate you to your orders
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

export default CartScreen;