import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet,
  TextInput,
  Modal,
  ScrollView,
  Dimensions,
  RefreshControl,
  ActivityIndicator,
  Alert
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

import React, { useState, useMemo, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const statusColors = {
  Processing: { bg: '#FEF3C7', text: '#92400E', icon: 'clock-outline' },
  Shipped: { bg: '#DBEAFE', text: '#1E40AF', icon: 'truck-delivery-outline' },
  Delivered: { bg: '#ECFDF5', text: '#065F46', icon: 'check-circle-outline' },
  Cancelled: { bg: '#FEE2E2', text: '#991B1B', icon: 'close-circle-outline' },
};

const VendorOrdersScreen = () => {
    const navigation = useNavigation<VendorProductsScreenNavigationProp>();
  
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [dateRange, setDateRange] = useState('All');
  const [sortBy, setSortBy] = useState('Date (Newest)');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const statusOptions = ['All', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  const dateOptions = ['All', 'Today', 'This Week', 'This Month'];
  const sortOptions = ['Date (Newest)', 'Date (Oldest)', 'Amount (High to Low)', 'Amount (Low to High)'];

  // Get auth token
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('ACCESS_TOKEN');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  // Fetch vendor orders from API
  const fetchVendorOrders = async () => {
    try {
      const token = await getAuthToken();
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        return;
      }

      const response = await fetch('https://modfarm-backend.onrender.com/api/orders/vendor/myorders', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch orders`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        // Transform API data to match component structure
        const transformedOrders = result.data.map(order => ({
          id: order._id,
          customer: order.user.name,
          customerEmail: order.user.email,
          date: order.createdAt.split('T')[0], // Extract date part
          time: new Date(order.createdAt).toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          status: order.orderStatus,
          total: order.totalPrice,
          items: order.orderItems.map(item => ({
            id: item._id,
            name: item.product.name,
            price: item.price,
            quantity: item.quantity,
            size: '', // Not provided in API
            color: '', // Not provided in API
            image: item.product.images && item.product.images.length > 0 
              ? item.product.images[0].url 
              : null
          })),
          shippingAddress: `${order.shippingInfo.address}, ${order.shippingInfo.city}`,
          phoneNumber: order.shippingInfo.phoneNo,
          paymentMethod: order.shippingInfo.paymentMethod === 'paystack' 
            ? `Paystack (${order.paymentInfo?.paystackReference || 'N/A'})` 
            : 'Pickup',
          itemsPrice: order.itemsPrice,
          shippingPrice: order.shippingPrice,
          taxPrice: order.taxPrice
        }));

        setOrders(transformedOrders);
      } else {
        throw new Error(result.message || 'Failed to load orders');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      Alert.alert('Error', 'Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Update order status
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      setUpdatingStatus(true);
      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        return;
      }

      let endpoint = '';
      let body = {};

      // Choose endpoint based on status
      if (newStatus === 'Shipped') {
        endpoint = `https://modfarm-backend.onrender.com/api/orders/${orderId}/status`;
        body = { status: 'Shipped' };
      } else if (newStatus === 'Delivered') {
        endpoint = `https://modfarm-backend.onrender.com/api/orders/${orderId}/deliver`;
        body = { status: 'Delivered' };
      } else if (newStatus === 'Cancelled') {
        endpoint = `https://modfarm-backend.onrender.com/api/orders/${orderId}/deliver`;
        body = { status: 'Cancelled' };
      }

      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to update order status`);
      }

      const result = await response.json();
      
      if (result.success) {
        // Update local state
        setOrders(prevOrders =>
          prevOrders.map(order =>
            order.id === orderId
              ? { ...order, status: newStatus }
              : order
          )
        );

        // Update selected order if it's currently displayed
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(prev => ({ ...prev, status: newStatus }));
        }

        Alert.alert('Success', `Order status updated to ${newStatus}`);
      } else {
        throw new Error(result.message || 'Failed to update order status');
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      Alert.alert('Error', 'Failed to update order status. Please try again.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Handle status update with confirmation
  const handleStatusUpdate = (orderId, newStatus) => {
    Alert.alert(
      'Confirm Status Update',
      `Are you sure you want to mark this order as ${newStatus}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Confirm',
          onPress: () => updateOrderStatus(orderId, newStatus),
        },
      ]
    );
  };

  // Initial load and refresh
  useEffect(() => {
    fetchVendorOrders();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchVendorOrders();
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const filteredAndSortedOrders = useMemo(() => {
    let filtered = orders.filter(order => {
      // Search filter
      const matchesSearch = order.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           order.id.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Status filter
      const matchesStatus = selectedStatus === 'All' || order.status === selectedStatus;
      
      // Date range filter
      let matchesDate = true;
      if (dateRange !== 'All') {
        const orderDate = new Date(order.date);
        const today = new Date();
        
        switch (dateRange) {
          case 'Today':
            matchesDate = orderDate.toDateString() === today.toDateString();
            break;
          case 'This Week':
            const weekAgo = new Date(today);
            weekAgo.setDate(today.getDate() - 7);
            matchesDate = orderDate >= weekAgo;
            break;
          case 'This Month':
            const monthAgo = new Date(today);
            monthAgo.setMonth(today.getMonth() - 1);
            matchesDate = orderDate >= monthAgo;
            break;
        }
      }
      
      return matchesSearch && matchesStatus && matchesDate;
    });

    // Sort orders
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'Date (Newest)':
          return new Date(b.date) - new Date(a.date);
        case 'Date (Oldest)':
          return new Date(a.date) - new Date(b.date);
        case 'Amount (High to Low)':
          return b.total - a.total;
        case 'Amount (Low to High)':
          return a.total - b.total;
        default:
          return 0;
      }
    });

    return filtered;
  }, [orders, searchQuery, selectedStatus, dateRange, sortBy]);

  const getOrderStats = () => {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
    const processingOrders = orders.filter(order => order.status === 'Processing').length;
    
    return { totalOrders, totalRevenue, processingOrders };
  };

  const stats = getOrderStats();

  const handleViewDetails = (order) => {
    setSelectedOrder(order);
    setShowOrderModal(true);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedStatus('All');
    setDateRange('All');
    setSortBy('Date (Newest)');
    setShowFilterModal(false);
  };

  const renderOrderItem = ({ item }) => {
    const statusConfig = statusColors[item.status];
    
    return (
      <TouchableOpacity 
        style={styles.orderCard}
        onPress={() => handleViewDetails(item)}
      >
        <View style={styles.orderHeader}>
          <View style={styles.orderInfo}>
            <Text style={styles.orderId}>Order #{item.id.slice(-8)}</Text>
            <Text style={styles.orderDate}>
              {formatDate(item.date)}, {item.time}
            </Text>
          </View>
          <Text style={styles.orderTotal}>GH₵{item.total.toFixed(2)}</Text>
        </View>

        <View style={styles.customerInfo}>
          <MaterialCommunityIcons name="account" size={16} color="#6B7280" />
          <Text style={styles.customerName}>{item.customer}</Text>
        </View>

        <View style={styles.orderDetails}>
          <View style={styles.itemsInfo}>
            <MaterialCommunityIcons name="package-variant" size={16} color="#6B7280" />
            <Text style={styles.itemsText}>{item.items.length} items</Text>
          </View>
          
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
            <MaterialCommunityIcons 
              name={statusConfig.icon} 
              size={14} 
              color={statusConfig.text} 
            />
            <Text style={[styles.statusText, { color: statusConfig.text }]}>
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.viewDetailsButton}>
          <Text style={styles.viewDetailsText}>View Details</Text>
          <Feather name="chevron-right" size={16} color="#10B981" />
        </View>
      </TouchableOpacity>
    );
  };

  const FilterModal = () => (
    <Modal
      visible={showFilterModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowFilterModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Filter Orders</Text>
          <TouchableOpacity onPress={() => setShowFilterModal(false)}>
            <MaterialIcons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Status Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterTitle}>Order Status</Text>
            <View style={styles.filterOptions}>
              {statusOptions.map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.filterOption,
                    selectedStatus === status && styles.selectedFilterOption
                  ]}
                  onPress={() => setSelectedStatus(status)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    selectedStatus === status && styles.selectedFilterText
                  ]}>
                    {status}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Date Range Filter */}
          <View style={styles.filterSection}>
            <Text style={styles.filterTitle}>Date Range</Text>
            <View style={styles.filterOptions}>
              {dateOptions.map((date) => (
                <TouchableOpacity
                  key={date}
                  style={[
                    styles.filterOption,
                    dateRange === date && styles.selectedFilterOption
                  ]}
                  onPress={() => setDateRange(date)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    dateRange === date && styles.selectedFilterText
                  ]}>
                    {date}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Sort Options */}
          <View style={styles.filterSection}>
            <Text style={styles.filterTitle}>Sort By</Text>
            <View style={styles.filterOptions}>
              {sortOptions.map((sort) => (
                <TouchableOpacity
                  key={sort}
                  style={[
                    styles.filterOption,
                    sortBy === sort && styles.selectedFilterOption
                  ]}
                  onPress={() => setSortBy(sort)}
                >
                  <Text style={[
                    styles.filterOptionText,
                    sortBy === sort && styles.selectedFilterText
                  ]}>
                    {sort}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
              <Text style={styles.clearButtonText}>Clear All</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.applyButton} 
              onPress={() => setShowFilterModal(false)}
            >
              <Text style={styles.applyButtonText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  const OrderDetailsModal = () => (
    <Modal
      visible={showOrderModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowOrderModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Order #{selectedOrder?.id.slice(-8)}</Text>
          <TouchableOpacity onPress={() => setShowOrderModal(false)}>
            <MaterialIcons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {selectedOrder && (
            <>
              <View style={styles.orderInfoSection}>
                <View style={styles.orderInfoRow}>
                  <Text style={styles.orderInfoLabel}>Customer:</Text>
                  <Text style={styles.orderInfoValue}>{selectedOrder.customer}</Text>
                </View>
                <View style={styles.orderInfoRow}>
                  <Text style={styles.orderInfoLabel}>Email:</Text>
                  <Text style={styles.orderInfoValue}>{selectedOrder.customerEmail}</Text>
                </View>
                <View style={styles.orderInfoRow}>
                  <Text style={styles.orderInfoLabel}>Date:</Text>
                  <Text style={styles.orderInfoValue}>{formatDate(selectedOrder.date)}, {selectedOrder.time}</Text>
                </View>
                <View style={styles.orderInfoRow}>
                  <Text style={styles.orderInfoLabel}>Status:</Text>
                  <View style={[styles.statusBadge, { 
                    backgroundColor: statusColors[selectedOrder.status].bg,
                    alignSelf: 'flex-start',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                  }]}>
                    <Text style={[styles.statusText, { 
                      color: statusColors[selectedOrder.status].text 
                    }]}>
                      {selectedOrder.status}
                    </Text>
                  </View>
                </View>
                <View style={styles.orderInfoRow}>
                  <Text style={styles.orderInfoLabel}>Total:</Text>
                  <Text style={[styles.orderInfoValue, { fontWeight: 'bold', color: '#10B981' }]}>
                    GH₵{selectedOrder.total.toFixed(2)}
                  </Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Order Items</Text>
                {selectedOrder.items.map((item, index) => (
                  <View key={item.id} style={styles.orderItem}>
                    <View style={styles.orderItemHeader}>
                      <Text style={styles.orderItemName}>{item.name}</Text>
                      <Text style={styles.orderItemPrice}>GH₵{item.price.toFixed(2)}</Text>
                    </View>
                    <View style={styles.orderItemDetails}>
                      <Text style={styles.orderItemDetail}>Qty: {item.quantity}</Text>
                      {item.size && <Text style={styles.orderItemDetail}>Size: {item.size}</Text>}
                      {item.color && <Text style={styles.orderItemDetail}>Color: {item.color}</Text>}
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Shipping Information</Text>
                <View style={styles.infoBox}>
                  <MaterialCommunityIcons name="truck-delivery" size={20} color="#6B7280" />
                  <Text style={styles.infoText}>{selectedOrder.shippingAddress}</Text>
                </View>
                <View style={[styles.infoBox, { marginTop: 8 }]}>
                  <MaterialCommunityIcons name="phone" size={20} color="#6B7280" />
                  <Text style={styles.infoText}>{selectedOrder.phoneNumber}</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Payment Information</Text>
                <View style={styles.infoBox}>
                  <MaterialCommunityIcons name="credit-card" size={20} color="#6B7280" />
                  <Text style={styles.infoText}>{selectedOrder.paymentMethod}</Text>
                </View>
              </View>

              {/* Order Actions */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Order Actions</Text>
                {selectedOrder.status === 'Processing' && (
                  <View style={styles.actionButtonsRow}>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.shippedButton]}
                      onPress={() => handleStatusUpdate(selectedOrder.id, 'Shipped')}
                      disabled={updatingStatus}
                    >
                      {updatingStatus ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <>
                          <MaterialCommunityIcons name="truck-delivery" size={16} color="white" />
                          <Text style={styles.actionButtonText}>Mark as Shipped</Text>
                        </>
                      )}
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={() => handleStatusUpdate(selectedOrder.id, 'Cancelled')}
                      disabled={updatingStatus}
                    >
                      <MaterialCommunityIcons name="close-circle" size={16} color="white" />
                      <Text style={styles.actionButtonText}>Cancel Order</Text>
                    </TouchableOpacity>
                  </View>
                )}
                
                {selectedOrder.status === 'Shipped' && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.deliveredButton]}
                    onPress={() => handleStatusUpdate(selectedOrder.id, 'Delivered')}
                    disabled={updatingStatus}
                  >
                    {updatingStatus ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <>
                        <MaterialCommunityIcons name="check-circle" size={16} color="white" />
                        <Text style={styles.actionButtonText}>Mark as Delivered</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.secondaryButton]}
                  onPress={() => setShowOrderModal(false)}
                >
                  <Text style={styles.secondaryButtonText}>Close</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#10B981', '#059669']}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerContent}>
            <MaterialCommunityIcons name="clipboard-list" size={24} color="white" />
            <Text style={styles.headerTitle}>Vendor Orders</Text>
          </View>
        </LinearGradient>
        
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
          <MaterialCommunityIcons name="clipboard-list" size={24} color="white" />
          <Text style={styles.headerTitle}>Vendor Orders</Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="clipboard-text" size={24} color="#10B981" />
            <Text style={styles.statNumber}>{stats.totalOrders}</Text>
            <Text style={styles.statLabel}>Total Orders</Text>
          </View>
          
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="currency-usd" size={24} color="#059669" />
            <Text style={styles.statNumber}>GH₵{stats.totalRevenue.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Revenue</Text>
          </View>
          
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="clock-outline" size={24} color="#F59E0B" />
            <Text style={styles.statNumber}>{stats.processingOrders}</Text>
            <Text style={styles.statLabel}>Processing</Text>
          </View>
        </View>

        {/* Search and Filter */}
        <View style={styles.searchFilterContainer}>
          <View style={styles.searchContainer}>
            <MaterialIcons name="search" size={20} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search orders or customers..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9CA3AF"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <MaterialIcons name="clear" size={20} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
          
          <TouchableOpacity 
            style={styles.filterButton}
            onPress={() => setShowFilterModal(true)}
          >
            <MaterialIcons name="filter-list" size={20} color="#10B981" />
          </TouchableOpacity>
        </View>

        {/* Active Filters Display */}
        {(selectedStatus !== 'All' || dateRange !== 'All' || sortBy !== 'Date (Newest)') && (
          <View style={styles.activeFiltersContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {selectedStatus !== 'All' && (
                <View style={styles.activeFilter}>
                  <Text style={styles.activeFilterText}>Status: {selectedStatus}</Text>
                  <TouchableOpacity onPress={() => setSelectedStatus('All')}>
                    <MaterialIcons name="close" size={16} color="#10B981" />
                  </TouchableOpacity>
                </View>
              )}
              {dateRange !== 'All' && (
                <View style={styles.activeFilter}>
                  <Text style={styles.activeFilterText}>{dateRange}</Text>
                  <TouchableOpacity onPress={() => setDateRange('All')}>
                    <MaterialIcons name="close" size={16} color="#10B981" />
                  </TouchableOpacity>
                </View>
              )}
              {sortBy !== 'Date (Newest)' && (
                <View style={styles.activeFilter}>
                  <Text style={styles.activeFilterText}>{sortBy}</Text>
                  <TouchableOpacity onPress={() => setSortBy('Date (Newest)')}>
                    <MaterialIcons name="close" size={16} color="#10B981" />
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        )}

        {/* Orders List */}
        <View style={styles.listContainer}>
          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>
              Orders ({filteredAndSortedOrders.length})
            </Text>
          </View>
          
          <FlatList
            data={filteredAndSortedOrders}
            keyExtractor={(item) => item.id}
            renderItem={renderOrderItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#10B981']}
                tintColor="#10B981"
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="clipboard-list" size={64} color="#D1D5DB" />
                <Text style={styles.emptyText}>No orders found</Text>
                <Text style={styles.emptySubtext}>
                  {searchQuery || selectedStatus !== 'All' || dateRange !== 'All' 
                    ? 'Try adjusting your filters' 
                    : 'Orders will appear here when customers place them'}
                </Text>
              </View>
            }
          />
        </View>
      </View>

      <FilterModal />
      <OrderDetailsModal />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginLeft: 12,
  },
  backButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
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
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  searchFilterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 8,
    fontSize: 16,
    color: '#374151',
  },
  filterButton: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activeFiltersContainer: {
    marginBottom: 16,
  },
  activeFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  activeFilterText: {
    fontSize: 12,
    color: '#065F46',
    marginRight: 6,
  },
  listContainer: {
    flex: 1,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
  },
  listContent: {
    paddingBottom: 20,
  },
  orderCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  orderTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  customerName: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 6,
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemsText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  viewDetailsText: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '500',
    marginRight: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: 'white',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  filterSection: {
    marginBottom: 32,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectedFilterOption: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  filterOptionText: {
    fontSize: 14,
    color: '#374151',
  },
  selectedFilterText: {
    color: 'white',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 24,
    gap: 12,
  },
  clearButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  clearButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#10B981',
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Order Details Modal Styles
  orderInfoSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  orderInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderInfoLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  orderInfoValue: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  section: {
    marginBottom: 24,
  },
  orderItem: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  orderItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  orderItemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    flex: 1,
  },
  orderItemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  orderItemDetails: {
    flexDirection: 'row',
    gap: 12,
  },
  orderItemDetail: {
    fontSize: 12,
    color: '#6B7280',
  },
  infoBox: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  shippedButton: {
    backgroundColor: '#2563EB',
    flex: 1,
  },
  deliveredButton: {
    backgroundColor: '#10B981',
  },
  cancelButton: {
    backgroundColor: '#DC2626',
    flex: 1,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  secondaryButton: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flex: 1,
  },
  secondaryButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  }
  });

export default VendorOrdersScreen;