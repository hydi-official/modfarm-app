import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet,
  Alert,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  Image
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../RootLayout';
import { MaterialIcons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

type VendorProductsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'VendorProducts'>;

const { width } = Dimensions.get('window');

const VendorProductsScreen = () => {
  const navigation = useNavigation<VendorProductsScreenNavigationProp>();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalValue: 0,
    lowStockCount: 0
  });

  // Get auth token with improved error handling
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('ACCESS_TOKEN');
      console.log('Token retrieved:', token ? 'Token exists' : 'No token found');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      Alert.alert('Storage Error', 'Could not access stored credentials. Please login again.');
      return null;
    }
  };

  // Get user ID (vendor ID) from AsyncStorage
  const getUserId = async () => {
    try {
      // Try different possible keys where user ID might be stored
      let userId = await AsyncStorage.getItem('USER_ID');
      if (!userId) {
        userId = await AsyncStorage.getItem('VENDOR_ID');
      }
      if (!userId) {
        userId = await AsyncStorage.getItem('user_id');
      }
      
      console.log('User ID retrieved:', userId ? 'User ID exists' : 'No user ID found');
      return userId;
    } catch (error) {
      console.error('Error getting user ID:', error);
      return null;
    }
  };

  // Fetch vendor's products
  const fetchVendorProducts = async () => {
    try {
      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      // Get user ID (which should be the vendor ID for logged in user)
      const vendorId = await getUserId();
      
      if (!vendorId) {
        Alert.alert('Error', 'User ID not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      console.log('Fetching products for vendor ID:', vendorId);
      
      const baseURL = 'https://modfarm-backend.onrender.com/api';
      
      const response = await fetch(`${baseURL}/products/vendor/${vendorId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      console.log('Products response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Products response error:', errorText);
        
        if (response.status === 401) {
          Alert.alert('Session Expired', 'Please login again.');
          navigation.navigate('Login');
          return;
        }
        
        if (response.status === 404) {
          // If 404, it might mean no products found for this vendor
          console.log('No products found for this vendor');
          setProducts([]);
          setStats({
            totalProducts: 0,
            totalValue: 0,
            lowStockCount: 0
          });
          setLoading(false);
          setRefreshing(false);
          return;
        }
        
        throw new Error(`HTTP ${response.status}: Failed to fetch products`);
      }

      const result = await response.json();
      console.log('Products result:', result);
      
      if (result.success && result.data) {
        setProducts(result.data);
        
        // Calculate stats
        const totalProducts = result.data.length;
        const totalValue = result.data.reduce((sum, product) => sum + (product.price * product.stock), 0);
        const lowStockCount = result.data.filter(product => product.stock < 10).length;
        
        setStats({
          totalProducts,
          totalValue,
          lowStockCount
        });
        
        console.log('Products loaded:', totalProducts);
      } else {
        // Handle case where result.data is empty or null
        setProducts([]);
        setStats({
          totalProducts: 0,
          totalValue: 0,
          lowStockCount: 0
        });
        console.log('No products found in result data');
      }
        
    } catch (error) {
      console.error('Error fetching products:', error);
      
      let errorMessage = 'Failed to load products. Please try again.';
      
      if (error instanceof Error) {
        if (error.message.includes('Network request failed')) {
          errorMessage = 'Network error. Please check your internet connection and try again.';
        } else if (error.message.includes('HTTP 401') || error.message.includes('Unauthorized')) {
          errorMessage = 'Session expired. Please login again.';
          navigation.navigate('Login');
          return;
        } else if (error.message.includes('HTTP 404')) {
          // Don't show error for 404, just show empty state
          console.log('404 error handled - showing empty state');
          return;
        }
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Delete product
  const handleDeleteProduct = async (productId, productName) => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${productName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await getAuthToken();
              
              if (!token) {
                Alert.alert('Error', 'Authentication token not found. Please login again.');
                navigation.navigate('Login');
                return;
              }

              const response = await fetch(`https://modfarm-backend.onrender.com/api/products/${productId}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              });

              if (!response.ok) {
                const errorText = await response.text();
                console.error('Delete response error:', errorText);
                
                if (response.status === 401) {
                  Alert.alert('Session Expired', 'Please login again.');
                  navigation.navigate('Login');
                  return;
                }
                
                throw new Error(`HTTP ${response.status}: Failed to delete product`);
              }

              const result = await response.json();
              
              if (result.success) {
                // Remove product from local state
                setProducts(prev => prev.filter(product => product._id !== productId));
                
                // Update stats
                const updatedProducts = products.filter(product => product._id !== productId);
                const totalProducts = updatedProducts.length;
                const totalValue = updatedProducts.reduce((sum, product) => sum + (product.price * product.stock), 0);
                const lowStockCount = updatedProducts.filter(product => product.stock < 10).length;
                
                setStats({
                  totalProducts,
                  totalValue,
                  lowStockCount
                });
                
                Alert.alert('Success', 'Product deleted successfully');
              } else {
                throw new Error(result.message || 'Failed to delete product');
              }
            } catch (error) {
              console.error('Error deleting product:', error);
              Alert.alert('Error', 'Failed to delete product. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleEditProduct = (product) => {
    // Navigate to edit product screen with product data
    // You'll need to create this screen or modify AddProduct to handle editing
    Alert.alert('Edit Product', `Edit functionality for "${product.name}" will be implemented soon.`);
  };

  const handleAddProduct = () => {
    navigation.navigate('AddProduct');
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchVendorProducts();
  };

  // Fetch products when screen loads and when returning from AddProduct screen
  useEffect(() => {
    fetchVendorProducts();
  }, []);

  // Refetch when screen comes into focus (useful after adding a product)
  useFocusEffect(
    React.useCallback(() => {
      fetchVendorProducts();
    }, [])
  );

  const getStockStatus = (stock) => {
    if (stock === 0) return { text: 'Out of Stock', color: '#EF4444', bgColor: '#FEE2E2' };
    if (stock < 10) return { text: 'Low Stock', color: '#F59E0B', bgColor: '#FEF3C7' };
    return { text: 'In Stock', color: '#10B981', bgColor: '#ECFDF5' };
  };

  const renderProductItem = ({ item }) => {
    const stockStatus = getStockStatus(item.stock);
    const discountedPrice = item.discountPercentage > 0 
      ? item.price * (1 - item.discountPercentage / 100) 
      : item.price;
    
    return (
      <View style={styles.productCard}>
        {/* Product Image */}
        {item.images && item.images.length > 0 && (
          <Image 
            source={{ uri: item.images[0].url }} 
            style={styles.productImage} 
            resizeMode="cover"
          />
        )}
        
        <View style={styles.productContent}>
          <View style={styles.productHeader}>
            <View style={styles.productInfo}>
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.productDescription} numberOfLines={2}>
                {item.description}
              </Text>
              <Text style={styles.productCategory}>{item.category?.name || 'Uncategorized'}</Text>
            </View>
            <View style={styles.priceContainer}>
              {item.discountPercentage > 0 && (
                <>
                  <Text style={styles.originalPrice}>GH₵{item.price.toFixed(2)}</Text>
                  <Text style={styles.discountBadge}>-{item.discountPercentage}%</Text>
                </>
              )}
              <Text style={styles.productPrice}>GH₵{discountedPrice.toFixed(2)}</Text>
            </View>
          </View>

          <View style={styles.productDetails}>
            <View style={styles.stockContainer}>
              <MaterialCommunityIcons name="package-variant" size={16} color="#6B7280" />
              <Text style={styles.stockText}>Stock: {item.stock}</Text>
              <Text style={styles.soldText}>Sold: {item.sold || 0}</Text>
              <View style={[styles.stockBadge, { backgroundColor: stockStatus.bgColor }]}>
                <Text style={[styles.stockBadgeText, { color: stockStatus.color }]}>
                  {stockStatus.text}
                </Text>
              </View>
            </View>
            
            {/* Ratings */}
            {item.numOfReviews > 0 && (
              <View style={styles.ratingContainer}>
                <MaterialIcons name="star" size={16} color="#F59E0B" />
                <Text style={styles.ratingText}>
                  {item.ratings} ({item.numOfReviews} review{item.numOfReviews !== 1 ? 's' : ''})
                </Text>
              </View>
            )}
          </View>

          <View style={styles.actionContainer}>
            <TouchableOpacity 
              style={styles.editButton} 
              onPress={() => handleEditProduct(item)}
            >
              <Feather name="edit" size={16} color="#10B981" />
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.deleteButton}
              onPress={() => handleDeleteProduct(item._id, item.name)}
            >
              <Feather name="trash-2" size={16} color="#EF4444" />
              <Text style={styles.deleteButtonText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        {/* Header with Back Button */}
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
            <Text style={styles.headerTitle}>My Products</Text>
            <TouchableOpacity style={styles.addButton} onPress={handleAddProduct}>
              <MaterialIcons name="add" size={20} color="#10B981" />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading your products...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Back Button */}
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
          <Text style={styles.headerTitle}>My Products</Text>
          <TouchableOpacity style={styles.addButton} onPress={handleAddProduct}>
            <MaterialIcons name="add" size={20} color="#10B981" />
            <Text style={styles.addButtonText}>Add</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="package-variant" size={24} color="#10B981" />
            <Text style={styles.statNumber}>{stats.totalProducts}</Text>
            <Text style={styles.statLabel}>Total Products</Text>
          </View>
          
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="currency-usd" size={24} color="#059669" />
            <Text style={styles.statNumber}>GH₵{stats.totalValue.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Total Value</Text>
          </View>
          
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="alert-circle" size={24} color="#F59E0B" />
            <Text style={styles.statNumber}>{stats.lowStockCount}</Text>
            <Text style={styles.statLabel}>Low Stock</Text>
          </View>
        </View>

        {/* Products List */}
        <View style={styles.listContainer}>
          <Text style={styles.sectionTitle}>Product Inventory</Text>
          <FlatList
            data={products}
            keyExtractor={(item) => item._id}
            renderItem={renderProductItem}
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
                <MaterialCommunityIcons name="package-variant-closed" size={64} color="#D1D5DB" />
                <Text style={styles.emptyText}>No products found</Text>
                <Text style={styles.emptySubtext}>Add your first product to get started</Text>
                <TouchableOpacity style={styles.emptyButton} onPress={handleAddProduct}>
                  <MaterialIcons name="add" size={20} color="white" />
                  <Text style={styles.emptyButtonText}>Add Product</Text>
                </TouchableOpacity>
              </View>
            }
          />
        </View>
      </View>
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
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
    textAlign: 'center',
    marginLeft: -28, // Offset for the back button to center the title
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addButtonText: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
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
    fontSize: 20,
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
  listContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 16,
  },
  listContent: {
    paddingBottom: 20,
  },
  productCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#F3F4F6',
  },
  productContent: {
    padding: 16,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  productInfo: {
    flex: 1,
    marginRight: 12,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  productDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  productCategory: {
    fontSize: 12,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  originalPrice: {
    fontSize: 14,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
  },
  productPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
    marginTop: 4,
  },
  productDetails: {
    marginBottom: 16,
  },
  stockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  stockText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
    marginRight: 12,
  },
  soldText: {
    fontSize: 14,
    color: '#6B7280',
    marginRight: 12,
  },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  stockBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  editButtonText: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteButtonText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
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
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  emptyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default VendorProductsScreen;