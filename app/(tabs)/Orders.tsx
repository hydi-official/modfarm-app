import { View, Text, TouchableOpacity, Image, StyleSheet, ScrollView, Alert, ActivityIndicator, Modal, RefreshControl } from 'react-native';
import React, { useState, useEffect, useCallback } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MaterialIcons, FontAwesome5, Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Types
interface OrderItem {
  product: {
    _id: string;
    name: string;
    price: number;
    images: Array<{
      public_id: string;
      url: string;
      _id: string;
    }>;
  } | null; // Allow product to be null
  quantity: number;
  price: number;
  _id: string;
}

interface Order {
  _id: string;
  shippingInfo: {
    address: string;
    city: string;
    phoneNo: string;
    paymentMethod: string;
  };
  paymentInfo?: {
    paystackReference?: string;
  };
  orderItems: OrderItem[];
  user: string;
  itemsPrice: number;
  taxPrice: number;
  shippingPrice: number;
  totalPrice: number;
  orderStatus: string;
  createdAt: string;
  __v: number;
}

const Orders = () => {
  const navigation = useNavigation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Function to get stored auth token
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('ACCESS_TOKEN');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  // Function to fetch orders
  const fetchOrders = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      const response = await fetch('https://modfarm-backend.onrender.com/api/orders/myorders', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success && result.data) {
        setOrders(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch orders');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      Alert.alert(
        'Error', 
        'Failed to load orders. Please check your connection and try again.',
        [
          {
            text: 'Retry',
            onPress: () => fetchOrders(showLoading)
          },
          {
            text: 'Cancel',
            style: 'cancel'
          }
        ]
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Load orders on component mount
  useEffect(() => {
    fetchOrders();
  }, []);

  // Refresh data when screen is focused
  useFocusEffect(
    useCallback(() => {
      fetchOrders(false);
    }, [])
  );

  // Handle order press - show modal
  const handleOrderPress = (order: Order) => {
    setSelectedOrder(order);
    setModalVisible(true);
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'processing':
        return '#F59E0B';
      case 'shipped':
        return '#3B82F6';
      case 'delivered':
        return '#10B981';
      case 'cancelled':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  // Get status background color
  const getStatusBackgroundColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'processing':
        return '#FEF3C7';
      case 'shipped':
        return '#DBEAFE';
      case 'delivered':
        return '#D1FAE5';
      case 'cancelled':
        return '#FEE2E2';
      default:
        return '#F3F4F6';
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Handle refresh
  const onRefresh = useCallback(() => {
    fetchOrders(false);
  }, []);

  // Get placeholder image
  const getPlaceholderImage = () => {
    return 'https://via.placeholder.com/150x150/E5E7EB/6B7280?text=Product';
  };

  // Order Item Component
  const OrderCard = ({ order }: { order: Order }) => (
    <TouchableOpacity
      style={styles.orderCard}
      onPress={() => handleOrderPress(order)}
      activeOpacity={0.7}
    >
      <View style={styles.orderHeader}>
        <View style={styles.orderIdContainer}>
          <Text style={styles.orderIdLabel}>Order</Text>
          <Text style={styles.orderId}>#{order._id.slice(-8).toUpperCase()}</Text>
        </View>
        <View style={[
          styles.statusBadge,
          { backgroundColor: getStatusBackgroundColor(order.orderStatus) }
        ]}>
          <Text style={[
            styles.statusText,
            { color: getStatusColor(order.orderStatus) }
          ]}>
            {order.orderStatus}
          </Text>
        </View>
      </View>

      <View style={styles.orderInfo}>
        <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
        <Text style={styles.itemCount}>
          {order.orderItems.length} item{order.orderItems.length > 1 ? 's' : ''}
        </Text>
      </View>

      <View style={styles.orderItems}>
        {order.orderItems.slice(0, 3).map((item, index) => (
          <View key={item._id} style={styles.orderItemPreview}>
            <Image
              source={{ 
                uri: item.product?.images?.[0]?.url || getPlaceholderImage() 
              }}
              style={styles.itemImage}
              resizeMode="cover"
            />
            <View style={styles.itemDetails}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.product?.name || 'Product Unavailable'}
              </Text>
              <Text style={styles.itemQuantity}>Qty: {item.quantity}</Text>
            </View>
            <Text style={styles.itemPrice}>₵{item.price}</Text>
          </View>
        ))}
        {order.orderItems.length > 3 && (
          <Text style={styles.moreItemsText}>
            +{order.orderItems.length - 3} more items
          </Text>
        )}
      </View>

      <View style={styles.orderFooter}>
        <View style={styles.paymentMethod}>
          <MaterialCommunityIcons
            name={order.shippingInfo.paymentMethod === 'paystack' ? 'credit-card' : 'cash'}
            size={16}
            color="#6B7280"
          />
          <Text style={styles.paymentMethodText}>
            {order.shippingInfo.paymentMethod === 'paystack' ? 'Card Payment' : 'Cash on Pickup'}
          </Text>
        </View>
        <Text style={styles.totalPrice}>₵{order.totalPrice}</Text>
      </View>

      <View style={styles.viewDetailsIndicator}>
        <Text style={styles.viewDetailsText}>Tap to view details</Text>
        <Feather name="chevron-right" size={16} color="#10B981" />
      </View>
    </TouchableOpacity>
  );

  // Order Details Modal
  const OrderDetailsModal = () => {
    if (!selectedOrder) return null;

    return (
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setModalVisible(false)}
              style={styles.closeButton}
            >
              <MaterialIcons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Order Details</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Order Status Section */}
            <View style={styles.modalSection}>
              <View style={styles.orderStatusHeader}>
                <View style={styles.orderIdSection}>
                  <Text style={styles.modalOrderId}>
                    Order #{selectedOrder._id.slice(-8).toUpperCase()}
                  </Text>
                  <Text style={styles.modalOrderDate}>
                    {formatDate(selectedOrder.createdAt)}
                  </Text>
                </View>
                <View style={[
                  styles.modalStatusBadge,
                  { backgroundColor: getStatusBackgroundColor(selectedOrder.orderStatus) }
                ]}>
                  <Text style={[
                    styles.modalStatusText,
                    { color: getStatusColor(selectedOrder.orderStatus) }
                  ]}>
                    {selectedOrder.orderStatus}
                  </Text>
                </View>
              </View>
            </View>

            {/* Order Items Section */}
            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Order Items</Text>
              {selectedOrder.orderItems.map((item) => (
                <View key={item._id} style={styles.modalOrderItem}>
                  <Image
                    source={{ 
                      uri: item.product?.images?.[0]?.url || getPlaceholderImage() 
                    }}
                    style={styles.modalItemImage}
                    resizeMode="cover"
                  />
                  <View style={styles.modalItemDetails}>
                    <Text style={styles.modalItemName}>
                      {item.product?.name || 'Product Unavailable'}
                    </Text>
                    <Text style={styles.modalItemQuantity}>
                      Quantity: {item.quantity}
                    </Text>
                    <Text style={styles.modalItemPrice}>
                      ₵{item.product?.price || 'N/A'} each
                    </Text>
                  </View>
                  <Text style={styles.modalItemTotal}>₵{item.price}</Text>
                </View>
              ))}
            </View>

            {/* Shipping Information */}
            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Shipping Information</Text>
              <View style={styles.infoContainer}>
                <View style={styles.infoRow}>
                  <MaterialCommunityIcons name="map-marker" size={20} color="#10B981" />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Delivery Address</Text>
                    <Text style={styles.infoValue}>
                      {selectedOrder.shippingInfo.address}, {selectedOrder.shippingInfo.city}
                    </Text>
                  </View>
                </View>
                <View style={styles.infoRow}>
                  <MaterialCommunityIcons name="phone" size={20} color="#10B981" />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Phone Number</Text>
                    <Text style={styles.infoValue}>{selectedOrder.shippingInfo.phoneNo}</Text>
                  </View>
                </View>
                <View style={styles.infoRow}>
                  <MaterialCommunityIcons
                    name={selectedOrder.shippingInfo.paymentMethod === 'paystack' ? 'credit-card' : 'cash'}
                    size={20}
                    color="#10B981"
                  />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Payment Method</Text>
                    <Text style={styles.infoValue}>
                      {selectedOrder.shippingInfo.paymentMethod === 'paystack' ? 'Card Payment' : 'Cash on Pickup'}
                    </Text>
                  </View>
                </View>
                {selectedOrder.paymentInfo?.paystackReference && (
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="receipt" size={20} color="#10B981" />
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Payment Reference</Text>
                      <Text style={styles.infoValue}>
                        {selectedOrder.paymentInfo.paystackReference}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </View>

            {/* Order Summary */}
            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Order Summary</Text>
              <View style={styles.summaryContainer}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Items Price</Text>
                  <Text style={styles.summaryValue}>₵{selectedOrder.itemsPrice}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Tax</Text>
                  <Text style={styles.summaryValue}>₵{selectedOrder.taxPrice}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Shipping</Text>
                  <Text style={styles.summaryValue}>₵{selectedOrder.shippingPrice}</Text>
                </View>
                <View style={[styles.summaryRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>₵{selectedOrder.totalPrice}</Text>
                </View>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              {selectedOrder.orderStatus.toLowerCase() === 'processing' && (
                <TouchableOpacity style={styles.cancelButton}>
                  <Text style={styles.cancelButtonText}>Cancel Order</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.trackButton}>
                <Text style={styles.trackButtonText}>Track Order</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#10B981', '#059669']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Orders</Text>
          <View style={{ width: 24 }} />
        </View>
      </LinearGradient>

      {orders.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.emptyContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <MaterialCommunityIcons name="package-variant" size={64} color="#D1D5DB" />
          <Text style={styles.emptyTitle}>No Orders Yet</Text>
          <Text style={styles.emptyText}>
            You haven't placed any orders yet. Start shopping to see your orders here.
          </Text>
          <TouchableOpacity 
            style={styles.startShoppingButton}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.startShoppingButtonText}>Start Shopping</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <View style={styles.ordersContainer}>
            <Text style={styles.ordersCount}>
              {orders.length} Order{orders.length !== 1 ? 's' : ''}
            </Text>
            {orders.map((order) => (
              <OrderCard key={order._id} order={order} />
            ))}
          </View>
        </ScrollView>
      )}

      <OrderDetailsModal />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    paddingVertical: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  content: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  startShoppingButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  startShoppingButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  ordersContainer: {
    padding: 16,
  },
  ordersCount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  orderCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderIdContainer: {
    flex: 1,
  },
  orderIdLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  orderInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  orderDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  itemCount: {
    fontSize: 14,
    color: '#6B7280',
  },
  orderItems: {
    marginBottom: 16,
  },
  orderItemPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  itemQuantity: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  moreItemsText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
    marginLeft: 52,
    marginTop: 4,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    marginBottom: 8,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentMethodText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 6,
  },
  totalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  viewDetailsIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
  },
  viewDetailsText: {
    fontSize: 12,
    color: '#10B981',
    marginRight: 4,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalContent: {
    flex: 1,
  },
  modalSection: {
    backgroundColor: 'white',
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  orderStatusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderIdSection: {
    flex: 1,
  },
  modalOrderId: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  modalOrderDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  modalStatusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  modalStatusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  modalOrderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalItemImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
    marginRight: 16,
  },
  modalItemDetails: {
    flex: 1,
  },
  modalItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  modalItemQuantity: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  modalItemPrice: {
    fontSize: 14,
    color: '#6B7280',
  },
  modalItemTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  infoContainer: {
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
  summaryContainer: {
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 16,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
  totalRow: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  actionButtons: {
    padding: 20,
    gap: 12,
  },
  cancelButton: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '600',
  },
  trackButton: {
    backgroundColor: '#10B981',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  trackButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default Orders;