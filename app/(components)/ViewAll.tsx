// src/components/ViewAll.tsx
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

import Header from './Header';
import SearchFilterBar, { FilterOptions } from './SearchFilterBar';
import ProductCard from './ProductCard';
import { RootStackParamList } from '../_layout';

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

interface ViewAllProps {
  categoryId?: string;
  onProductPress: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBack?: () => void;
}

const ViewAll: React.FC<ViewAllProps> = ({
  categoryId,
  onProductPress,
  onAddToCart,
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();

  // State management
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterOptions>({
    priceRange: { min: 0, max: 1000 },
    hasDiscount: null,
    rating: null,
    selectedSubCategories: [],
    sortBy: null,
  });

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

  // Get category information - memoized to prevent re-renders
  const category = useMemo(() => 
    categories.find(cat => cat._id === categoryId), 
    [categories, categoryId]
  );
  
  const categoryName = category ? category.name : 'All Products';

  // Get subcategories for the current category with safety check
  const categorySubCategories = useMemo(() => {
    if (!category || !category.subCategories) return [];
    
    return category.subCategories;
  }, [category]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    if (!products) return [];
    
    let filtered = categoryId 
      ? products.filter(product => product.category && product.category._id === categoryId)
      : products;

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply price range filter
    filtered = filtered.filter(product =>
      product.price >= filters.priceRange.min &&
      product.price <= filters.priceRange.max
    );

    // Apply discount filter
    if (filters.hasDiscount === true) {
      filtered = filtered.filter(product => 
        product.discountPercentage && product.discountPercentage > 0
      );
    }

    // Apply rating filter
    if (filters.rating !== null) {
      filtered = filtered.filter(product => product.ratings >= filters.rating!);
    }

    // Apply subcategory filter
    if (filters.selectedSubCategories.length > 0) {
      filtered = filtered.filter(product =>
        product.subCategory && filters.selectedSubCategories.includes(product.subCategory._id || '')
      );
    }

    // Apply sorting
    if (filters.sortBy) {
      switch (filters.sortBy) {
        case 'price_low':
          filtered.sort((a, b) => a.price - b.price);
          break;
        case 'price_high':
          filtered.sort((a, b) => b.price - a.price);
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
  }, [products, categoryId, searchQuery, filters]);

  // Memoized callbacks to prevent re-renders
  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
    } else {
      navigation.goBack();
    }
  }, [onBack, navigation]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery('');
    setFilters({
      priceRange: { min: 0, max: 1000 },
      hasDiscount: null,
      rating: null,
      selectedSubCategories: [],
      sortBy: null,
    });
  }, []);

  const handleRetry = useCallback(() => {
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
  }, []);

  // Memoized search change handler
  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  // Memoized filters change handler
  const handleFiltersChange = useCallback((newFilters: FilterOptions) => {
    setFilters(newFilters);
  }, []);

  // Memoized render functions
  const renderProductItem = useCallback(({ item, index }: { item: Product; index: number }) => (
    <View className={`w-1/2 ${index % 2 === 0 ? 'pr-2' : 'pl-2'} mb-4`}>
      <ProductCard
        product={item}
        onPress={onProductPress}
        categories={categories} // Pass categories for quantity type
      />
    </View>
  ), [onProductPress, categories]);

  // Memoized loading component
  const LoadingComponent = useMemo(() => (
    <View className="flex-1 justify-center items-center p-8">
      <ActivityIndicator size="large" color="#16a34a" />
      <Text className="text-gray-600 mt-4 text-center">
        Loading products...
      </Text>
    </View>
  ), []);

  // Memoized error component
  const ErrorComponent = useMemo(() => (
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
  ), [error, handleRetry]);

  // Memoized header component
  const HeaderComponent = useMemo(() => (
    <View>
      {/* Custom Header */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white">
        <TouchableOpacity
          onPress={handleBack}
          className="bg-gray-100 p-2 rounded-full"
        >
          <Feather name="arrow-left" size={20} color="#374151" />
        </TouchableOpacity>
        
        <Text className="text-lg font-bold text-gray-800 flex-1 text-center">
          {categoryName}
        </Text>
        
        <View className="w-9" />
      </View>

      {/* Search Filter Bar */}
      <SearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        subCategories={categorySubCategories}
      />

      {/* Results Info */}
      <View className="px-4 py-3 bg-gray-50">
        <Text className="text-gray-600">
          {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''} found
          {searchQuery ? ` for "${searchQuery}"` : ''}
        </Text>
      </View>
    </View>
  ), [searchQuery, handleSearchChange, filters, handleFiltersChange, categorySubCategories, filteredProducts.length, categoryName, handleBack]);

  // Memoized empty state component
  const EmptyComponent = useMemo(() => (
    <View className="flex-1 items-center justify-center px-4 py-8">
      <Feather name="search" size={64} color="#D1D5DB" />
      <Text className="text-xl font-semibold text-gray-800 mt-4 mb-2">
        No products found
      </Text>
      <Text className="text-gray-600 text-center">
        {searchQuery
          ? `No products match "${searchQuery}". Try adjusting your search or filters.`
          : 'No products available in this category at the moment.'}
      </Text>
      {(searchQuery || filters.hasDiscount !== null || filters.rating !== null || 
        filters.selectedSubCategories.length > 0 || filters.sortBy !== null) && (
        <TouchableOpacity
          className="mt-4 bg-blue-600 px-6 py-3 rounded-lg"
          onPress={handleClearFilters}
        >
          <Text className="text-white font-medium">Clear Filters</Text>
        </TouchableOpacity>
      )}
    </View>
  ), [searchQuery, filters, handleClearFilters]);

  // Memoized key extractor
  const keyExtractor = useCallback((item: Product) => item._id, []);

  // Render content based on state
  const renderContent = () => {
    if (loading) {
      return (
        <View>
          <View className="flex-row items-center justify-between px-4 py-3 bg-white">
            <TouchableOpacity
              onPress={handleBack}
              className="bg-gray-100 p-2 rounded-full"
            >
              <Feather name="arrow-left" size={20} color="#374151" />
            </TouchableOpacity>
            
            <Text className="text-lg font-bold text-gray-800 flex-1 text-center">
              {categoryName}
            </Text>
            
            <View className="w-9" />
          </View>
          {LoadingComponent}
        </View>
      );
    }

    if (error) {
      return (
        <View>
          <View className="flex-row items-center justify-between px-4 py-3 bg-white">
            <TouchableOpacity
              onPress={handleBack}
              className="bg-gray-100 p-2 rounded-full"
            >
              <Feather name="arrow-left" size={20} color="#374151" />
            </TouchableOpacity>
            
            <Text className="text-lg font-bold text-gray-800 flex-1 text-center">
              {categoryName}
            </Text>
            
            <View className="w-9" />
          </View>
          {ErrorComponent}
        </View>
      );
    }

    return (
      <FlatList
        data={filteredProducts}
        renderItem={renderProductItem}
        keyExtractor={keyExtractor}
        numColumns={2}
        ListHeaderComponent={HeaderComponent}
        ListEmptyComponent={EmptyComponent}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 20,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={false}
      />
    );
  };

  return (
    <SafeAreaView 
      style={{ paddingTop: insets.top }}
      className="flex-1 bg-white"
    >
      {renderContent()}
    </SafeAreaView>
  );
};

export default ViewAll;