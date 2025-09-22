// src/components/ProductContent.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

import ProductCard from './ProductCard';
import { RootStackParamList } from '../RootLayout';

type NavigationProp = StackNavigationProp<RootStackParamList>;

// Updated interfaces to match API response
interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountPercentage: number;
  category: {
    _id: string;
    name: string;
  } | null;
  subCategory: any;
  stock: number;
  sold: number;
  images: Array<{
    public_id: string;
    url: string;
    _id: string;
  }>;
  ratings: number;
  numOfReviews: number;
  reviews: any[];
  vendor: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  };
  isFeatured: boolean;
  createdAt: string;
  __v: number;
}

interface Category {
  _id: string;
  name: string;
  description: string;
  quantityType: string;
  isFeatured: boolean;
  subCategories: any[];
  totalProducts: number;
  createdAt: string;
  __v: number;
}

interface ProductContentProps {
  onProductPress: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onViewMore?: (categoryId: string) => void;
  navigation?: any;
}

const ProductContent: React.FC<ProductContentProps> = ({
  onProductPress,
  onAddToCart,
  onViewMore,
  navigation: propNavigation,
}) => {
  const hookNavigation = useNavigation<NavigationProp>();
  
  // State management
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authHeaders, setAuthHeaders] = useState<{[key: string]: string}>({});

  // API configuration
  const API_BASE_URL = 'https://modfarm-backend.onrender.com/api';

  // Get authentication headers from AsyncStorage
  const getAuthHeaders = async (): Promise<{[key: string]: string}> => {
    try {
      const token = await AsyncStorage.getItem('AUTH_TOKEN');
      const refreshToken = await AsyncStorage.getItem('REFRESH_TOKEN');
      
      const headers: {[key: string]: string} = {};
      
      if (token || refreshToken) {
        // Build cookie string with available tokens
        const cookieParts = [];
        if (refreshToken) {
          cookieParts.push(`refreshToken=${refreshToken}`);
        }
        if (token) {
          cookieParts.push(`token=${token}`);
        }
        
        if (cookieParts.length > 0) {
          headers['Cookie'] = cookieParts.join('; ');
        }
      }
      
      console.log('🔑 Auth headers prepared:', headers);
      return headers;
    } catch (error) {
      console.error('❌ Error getting auth headers:', error);
      return {};
    }
  };

  // Initialize auth headers
  useEffect(() => {
    const initAuthHeaders = async () => {
      const headers = await getAuthHeaders();
      setAuthHeaders(headers);
    };
    
    initAuthHeaders();
  }, []);

  // Fetch categories from API
  const fetchCategories = async () => {
    try {
      const headers = await getAuthHeaders();
      const requestOptions = {
        method: 'GET',
        headers: headers,
      };
      
      const response = await fetch(`${API_BASE_URL}/categories`, requestOptions);
      const result = await response.json();
      
      if (result.success && result.data) {
        setCategories(result.data);
        console.log('✅ Categories loaded:', result.data.length, 'categories');
        return result.data;
      } else {
        throw new Error(result.message || 'Failed to fetch categories');
      }
    } catch (error) {
      console.error('❌ Error fetching categories:', error);
      setError('Failed to load categories');
      return [];
    }
  };

  // Fetch products from API
  const fetchProducts = async () => {
    try {
      const headers = await getAuthHeaders();
      const requestOptions = {
        method: 'GET',
        headers: headers,
      };
      
      const response = await fetch(`${API_BASE_URL}/products`, requestOptions);
      const result = await response.json();
      
      if (result.success && result.data && result.data.products) {
        setProducts(result.data.products);
        console.log('✅ Products loaded:', result.data.products.length, 'products');
        return result.data.products;
      } else {
        throw new Error(result.message || 'Failed to fetch products');
      }
    } catch (error) {
      console.error('❌ Error fetching products:', error);
      setError('Failed to load products');
      return [];
    }
  };

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch both categories and products
        const [categoriesData, productsData] = await Promise.all([
          fetchCategories(),
          fetchProducts()
        ]);
        
        console.log('📊 Data loading complete');
        console.log('Categories:', categoriesData.length);
        console.log('Products:', productsData.length);
        
      } catch (error) {
        console.error('❌ Error loading data:', error);
        setError('Failed to load data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Get products by category ID
  const getProductsByCategory = (categoryId: string): Product[] => {
    return products.filter(product => 
      product.category && product.category._id === categoryId
    );
  };

  // Get category name by ID
  const getCategoryName = (categoryId: string): string => {
    const category = categories.find(cat => cat._id === categoryId);
    return category ? category.name : 'Unknown';
  };

  // Handle view more action
  const handleViewMore = (categoryId: string) => {
    console.log('🔥 View more pressed for category:', categoryId);
    
    if (onViewMore) {
      console.log('✅ Using custom onViewMore handler');
      try {
        onViewMore(categoryId);
        console.log('✅ Custom onViewMore handler completed successfully');
      } catch (error) {
        console.error('❌ Error in custom onViewMore handler:', error);
      }
    } else {
      console.log('🚀 Using default navigation');
      try {
        console.log('📱 Navigation state:', hookNavigation.getState());
        console.log('🎯 Navigating to ViewAllScreen with categoryId:', categoryId);
        
        hookNavigation.navigate('ViewAllScreen', { categoryId });
        console.log('✅ Navigation call completed successfully');
      } catch (error) {
        console.error('❌ Navigation error with hook:', error);
        console.error('❌ Error details:', error.message);
        
        // Fallback to prop navigation if available
        if (propNavigation) {
          try {
            console.log('🔄 Attempting fallback navigation with propNavigation');
            propNavigation.navigate('ViewAllScreen', { categoryId });
            console.log('✅ Fallback navigation completed');
          } catch (propError) {
            console.error('❌ Fallback navigation error:', propError);
          }
        } else {
          console.warn('⚠️ No fallback navigation available');
        }
      }
    }
  };

  // Handle retry when there's an error
  const handleRetry = () => {
    setError(null);
    setLoading(true);
    // Reload data
    const loadData = async () => {
      try {
        await Promise.all([fetchCategories(), fetchProducts()]);
      } catch (error) {
        console.error('❌ Error retrying data load:', error);
        setError('Failed to load data. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  };

  // Loading state
  if (loading) {
    return (
      <View className="flex-1 justify-center items-center p-8">
        <ActivityIndicator size="large" color="#16a34a" />
        <Text className="text-gray-600 mt-4 text-center">
          Loading fresh products...
        </Text>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View className="flex-1 justify-center items-center p-8">
        <View className="bg-red-50 p-4 rounded-lg mb-4">
          <Feather name="alert-circle" size={24} color="#dc2626" />
        </View>
        <Text className="text-red-600 font-medium text-center mb-4">
          {error}
        </Text>
        <TouchableOpacity
          className="bg-green-500 px-6 py-3 rounded-lg"
          onPress={handleRetry}
        >
          <Text className="text-white font-medium">Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Empty state
  if (categories.length === 0 && products.length === 0) {
    return (
      <View className="flex-1 justify-center items-center p-8">
        <View className="bg-gray-50 p-4 rounded-lg mb-4">
          <Feather name="package" size={24} color="#6b7280" />
        </View>
        <Text className="text-gray-600 font-medium text-center mb-4">
          No products available at the moment
        </Text>
        <TouchableOpacity
          className="bg-green-500 px-6 py-3 rounded-lg"
          onPress={handleRetry}
        >
          <Text className="text-white font-medium">Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1">
      {categories.map((category) => {
        const categoryProducts = getProductsByCategory(category._id);
        
        // Only show categories that have products
        if (categoryProducts.length === 0) return null;

        return (
          <View key={category._id} className="mb-6">
            <View className="flex-row justify-between items-center px-4 mb-4">
              <Text className="text-xl font-bold text-gray-800">
                Fresh {category.name}
              </Text>
              <TouchableOpacity
                className="flex-row items-center bg-green-50 px-3 py-2 rounded-lg"
                onPress={() => {
                  console.log(`🎯 "View more" button pressed for ${category.name} (${category._id})`);
                  handleViewMore(category._id);
                }}
              >
                <Text className="text-green-600 font-medium mr-1">
                  View more
                </Text>
                <Feather name="chevron-right" size={16} color="#16a34a" />
              </TouchableOpacity>
            </View>
            
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="pl-4"
            >
              {categoryProducts.slice(0, 10).map((product) => (
                <View key={product._id} className="w-48 mr-3">
                  <ProductCard
                    product={product}
                    onPress={onProductPress}
                    categories={categories} // Pass categories for quantity type
                  />
                </View>
              ))}
              
              {/* Show "View More" card if there are more products */}
              {categoryProducts.length > 10 && (
                <TouchableOpacity
                  className="w-48 mr-3 bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-4 items-center justify-center min-h-[200px]"
                  onPress={() => {
                    console.log(`🎯 "View all products" card pressed for ${category.name} (${category._id})`);
                    handleViewMore(category._id);
                  }}
                >
                  <View className="bg-green-100 p-3 rounded-full mb-3">
                    <Feather name="plus" size={24} color="#16a34a" />
                  </View>
                  <Text className="text-gray-600 font-medium text-center">
                    View all {categoryProducts.length} products
                  </Text>
                  <Text className="text-green-600 font-semibold mt-1">
                    See more →
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        );
      })}
    </View>
  );
};

export default ProductContent;