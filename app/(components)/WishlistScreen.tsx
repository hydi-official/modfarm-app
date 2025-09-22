import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MaterialIcons, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';

import { RootStackParamList } from '../_layout';
import Header from './Header';
import ProductCard from './ProductCard';
import SearchFilterBar, { FilterOptions } from './SearchFilterBar';

type WishlistScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Wishlist'>;

// Token storage key
const TOKEN_STORAGE = {
  ACCESS_TOKEN: 'ACCESS_TOKEN',
};

// API Response interfaces
interface ProductImage {
  public_id: string;
  url: string;
  _id: string;
}

interface Vendor {
  _id: string;
  name: string;
  email: string;
  phone: string;
}

interface WishlistProduct {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountPercentage: number;
  category: string;
  subCategory: string | null;
  stock: number;
  sold: number;
  images: ProductImage[];
  ratings: number;
  numOfReviews: number;
  reviews: any[];
  vendor: string | Vendor;
  isFeatured: boolean;
  createdAt: string;
  __v: number;
}

interface WishlistApiResponse {
  success: boolean;
  message: string;
  data: WishlistProduct[];
}

const WishlistScreen = () => {
  const navigation = useNavigation<WishlistScreenNavigationProp>();
  
  // State management
  const [wishlistProducts, setWishlistProducts] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterOptions>({
    priceRange: { min: 0, max: 1000 },
    hasDiscount: null,
    rating: null,
    selectedSubCategories: [],
    sortBy: null,
  });

  // Get stored auth token
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_STORAGE.ACCESS_TOKEN);
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  // Fetch wishlist data
  const fetchWishlistData = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      
      setError(null);

      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      const myHeaders = new Headers();
      myHeaders.append("Authorization", `Bearer ${token}`);
      myHeaders.append("Cookie", `token=${token}`);
      myHeaders.append("Content-Type", "application/json");

      const requestOptions = {
        method: "GET",
        headers: myHeaders,
        redirect: "follow" as RequestRedirect,
      };

      const response = await fetch('https://modfarm-backend.onrender.com/api/users/wishlist', requestOptions);

      if (!response.ok) {
        if (response.status === 401) {
          Alert.alert('Session Expired', 'Please login again.');
          navigation.navigate('Login');
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: WishlistApiResponse = await response.json();

      if (result.success) {
        setWishlistProducts(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch wishlist data');
      }

    } catch (error) {
      console.error('Error fetching wishlist:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load wishlist';
      setError(errorMessage);
      
      Alert.alert(
        'Error', 
        'Failed to load wishlist. Please check your connection and try again.',
        [
          {
            text: 'Retry',
            onPress: () => fetchWishlistData(showLoading)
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

  // Remove item from wishlist
  const removeFromWishlist = async (productId: string) => {
    try {
      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        return;
      }

      const myHeaders = new Headers();
      myHeaders.append("Authorization", `Bearer ${token}`);
      myHeaders.append("Cookie", `token=${token}`);
      myHeaders.append("Content-Type", "application/json");

      const requestOptions = {
        method: "DELETE",
        headers: myHeaders,
        redirect: "follow" as RequestRedirect,
      };

      const response = await fetch(`https://modfarm-backend.onrender.com/api/users/wishlist/${productId}`, requestOptions);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        // Remove the product from local state
        setWishlistProducts(prev => prev.filter(product => product._id !== productId));
        Alert.alert('Success', 'Product removed from wishlist');
      } else {
        throw new Error(result.message || 'Failed to remove product from wishlist');
      }

    } catch (error) {
      console.error('Error removing from wishlist:', error);
      Alert.alert('Error', 'Failed to remove product from wishlist');
    }
  };

  // Handle remove with confirmation
  const handleRemoveFromWishlist = (productId: string, productName: string) => {
    Alert.alert(
      'Remove from Wishlist',
      `Are you sure you want to remove "${productName}" from your wishlist?`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeFromWishlist(productId)
        }
      ]
    );
  };

  // Load wishlist data on component mount
  useEffect(() => {
    fetchWishlistData();
  }, []);

  // Refresh data when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      fetchWishlistData(false);
    }, [])
  );

  // Handle refresh
  const handleRefresh = () => {
    fetchWishlistData(false);
  };

  // Handle product press
  const handleProductPress = (product: WishlistProduct) => {
    navigation.navigate('ProductDetails', { product });
  };

  // Handle header actions
  const handleLogoPress = () => {
    navigation.navigate('Home');
  };

  const handleNotificationPress = () => {
    navigation.navigate('NotificationsScreen');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  // Filter and search products
  const filteredProducts = useMemo(() => {
    let filtered = wishlistProducts;

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Discount filter
    if (filters.hasDiscount !== null) {
      filtered = filtered.filter(product => 
        filters.hasDiscount ? product.discountPercentage > 0 : product.discountPercentage === 0
      );
    }

    // Rating filter
    if (filters.rating !== null) {
      filtered = filtered.filter(product => product.ratings >= filters.rating!);
    }

    // Price range filter
    filtered = filtered.filter(product => {
      const price = product.discountPercentage > 0
        ? product.price * (1 - product.discountPercentage / 100)
        : product.price;
      return price >= filters.priceRange.min && price <= filters.priceRange.max;
    });

    // Sorting
    if (filters.sortBy) {
      switch (filters.sortBy) {
        case 'price_low':
          filtered.sort((a, b) => {
            const priceA = a.discountPercentage > 0
              ? a.price * (1 - a.discountPercentage / 100)
              : a.price;
            const priceB = b.discountPercentage > 0
              ? b.price * (1 - b.discountPercentage / 100)
              : b.price;
            return priceA - priceB;
          });
          break;
        case 'price_high':
          filtered.sort((a, b) => {
            const priceA = a.discountPercentage > 0
              ? a.price * (1 - a.discountPercentage / 100)
              : a.price;
            const priceB = b.discountPercentage > 0
              ? b.price * (1 - b.discountPercentage / 100)
              : b.price;
            return priceB - priceA;
          });
          break;
        case 'rating':
          filtered.sort((a, b) => b.ratings - a.ratings);
          break;
        case 'name':
          filtered.sort((a, b) => a.name.localeCompare(b.name));
          break;
      }
    }

    return filtered;
  }, [wishlistProducts, searchQuery, filters]);

  // Render individual wishlist product
  const renderWishlistProduct = ({ item }: { item: WishlistProduct }) => {
    return (
      <View className="flex-1 px-2 mb-4 max-w-[50%]">
        <View className="bg-white rounded-lg shadow-sm overflow-hidden relative">
          {/* Remove Button */}
          <TouchableOpacity
            className="absolute top-2 right-2 z-10 bg-white rounded-full p-2 shadow-md"
            onPress={() => handleRemoveFromWishlist(item._id, item.name)}
          >
            <MaterialIcons name="favorite" size={16} color="#EF4444" />
          </TouchableOpacity>
          
          <ProductCard product={item} onPress={handleProductPress} />
        </View>
      </View>
    );
  };

  // Empty state component
  const renderEmptyState = () => (
    <View className="flex-1 justify-center items-center px-6">
      <LinearGradient
        colors={['#FEF7ED', '#FED7AA']}
        className="w-32 h-32 rounded-full items-center justify-center mb-6"
      >
        <MaterialCommunityIcons name="heart-outline" size={64} color="#EA580C" />
      </LinearGradient>
      
      <Text className="text-2xl font-bold text-gray-800 mb-2">Empty Wishlist</Text>
      <Text className="text-gray-500 text-center mb-8 leading-6">
        You haven't added any products to your wishlist yet. Start browsing and save your favorite items!
      </Text>
      
      <TouchableOpacity
        className="bg-green-600 px-8 py-4 rounded-full flex-row items-center"
        onPress={() => navigation.navigate('Home')}
      >
        <MaterialCommunityIcons name="shopping" size={20} color="white" />
        <Text className="text-white font-semibold text-lg ml-2">Start Shopping</Text>
      </TouchableOpacity>
    </View>
  );

  // No results found component
  const renderNoResults = () => (
    <View className="flex-1 justify-center items-center px-6">
      <MaterialCommunityIcons name="magnify" size={64} color="#9CA3AF" />
      <Text className="text-xl font-bold text-gray-800 mb-2 mt-4">No Results Found</Text>
      <Text className="text-gray-500 text-center mb-6">
        No products in your wishlist match your search criteria. Try adjusting your filters.
      </Text>
      <TouchableOpacity
        className="bg-gray-600 px-6 py-3 rounded-lg"
        onPress={() => {
          setSearchQuery('');
          setFilters({
            priceRange: { min: 0, max: 1000 },
            hasDiscount: null,
            rating: null,
            selectedSubCategories: [],
            sortBy: null,
          });
        }}
      >
        <Text className="text-white font-semibold">Clear Filters</Text>
      </TouchableOpacity>
    </View>
  );

  // Loading state
  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <Header 
          onLogoPress={handleLogoPress}
          onNotificationPress={handleNotificationPress}
          hideSearchBar={true}
        />
        
        <View className="bg-white px-4 py-4 border-b border-gray-100">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={handleBack} className="mr-3">
              <Ionicons name="arrow-back" size={24} color="#374151" />
            </TouchableOpacity>
            <Text className="text-xl font-bold text-gray-800">My Wishlist</Text>
          </View>
        </View>
        
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#10B981" />
          <Text className="ml-2 text-gray-600 mt-4">Loading wishlist...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (error) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <Header 
          onLogoPress={handleLogoPress}
          onNotificationPress={handleNotificationPress}
          hideSearchBar={true}
        />
        
        <View className="bg-white px-4 py-4 border-b border-gray-100">
          <View className="flex-row items-center">
            <TouchableOpacity onPress={handleBack} className="mr-3">
              <Ionicons name="arrow-back" size={24} color="#374151" />
            </TouchableOpacity>
            <Text className="text-xl font-bold text-gray-800">My Wishlist</Text>
          </View>
        </View>
        
        <View className="flex-1 justify-center items-center px-4">
          <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
          <Text className="text-gray-800 text-lg mt-4 text-center">{error}</Text>
          <TouchableOpacity
            onPress={() => fetchWishlistData()}
            className="mt-4 bg-green-600 px-6 py-3 rounded-lg"
          >
            <Text className="text-white font-semibold">Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <Header 
        onLogoPress={handleLogoPress}
        onNotificationPress={handleNotificationPress}
        hideSearchBar={true}
      />

      {/* Header with back button and title */}
      <View className="bg-white px-4 py-4 border-b border-gray-100">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            className="flex-row items-center"
            onPress={handleBack}
          >
            <Ionicons name="arrow-back" size={24} color="#374151" />
            <Text className="text-xl font-bold text-gray-800 ml-3">My Wishlist</Text>
          </TouchableOpacity>
          <View className="flex-row items-center">
            <MaterialCommunityIcons name="heart" size={20} color="#EF4444" />
            <Text className="text-sm text-gray-500 ml-1">
              {wishlistProducts.length} items
            </Text>
          </View>
        </View>
      </View>

      {wishlistProducts.length === 0 ? (
        renderEmptyState()
      ) : (
        <>
          {/* Search and Filter Bar */}
          <SearchFilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filters={filters}
            onFiltersChange={setFilters}
            subCategories={[]} // Wishlist doesn't need subcategories
          />

          {/* Wishlist Stats */}
          <View className="bg-white mx-4 mt-4 rounded-lg p-4 shadow-sm">
            <View className="flex-row justify-between items-center">
              <View>
                <Text className="text-lg font-bold text-gray-800">
                  {filteredProducts.length} Products
                </Text>
                <Text className="text-gray-500 text-sm">
                  {searchQuery ? `Filtered from ${wishlistProducts.length} total` : 'In your wishlist'}
                </Text>
              </View>
              <TouchableOpacity
                className="bg-red-50 px-4 py-2 rounded-lg border border-red-200"
                onPress={() => {
                  Alert.alert(
                    'Clear Wishlist',
                    'Are you sure you want to remove all items from your wishlist?',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Clear All',
                        style: 'destructive',
                        onPress: () => {
                          // You can implement clear all functionality here
                          Alert.alert('Feature Coming Soon', 'Clear all functionality will be available soon.');
                        }
                      }
                    ]
                  );
                }}
              >
                <Text className="text-red-600 font-semibold text-sm">Clear All</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Products List */}
          <View className="flex-1 px-2 mt-4">
            {filteredProducts.length === 0 ? (
              renderNoResults()
            ) : (
              <FlatList
                data={filteredProducts}
                renderItem={renderWishlistProduct}
                keyExtractor={(item) => item._id}
                numColumns={2}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
                columnWrapperStyle={{ justifyContent: 'space-between' }}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                    colors={['#10B981']}
                    tintColor="#10B981"
                  />
                }
              />
            )}
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

export default WishlistScreen;