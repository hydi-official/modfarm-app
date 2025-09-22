// CategoryDetails.tsx - Fixed and cleaned
import { Ionicons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import React, { useMemo, useState, useEffect } from 'react';
import {
    FlatList,
    Image,
    SafeAreaView,
    Text,
    TouchableOpacity,
    View,
    ActivityIndicator,
    Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { RootStackParamList } from '../_layout';
import Header from './Header';
import ProductCard from './ProductCard';
import SearchFilterBar, { FilterOptions } from './SearchFilterBar';

// Token storage key
const TOKEN_STORAGE = {
  ACCESS_TOKEN: 'ACCESS_TOKEN',
};

type CategoryDetailsParams = {
  categoryId?: string;
  category?: {
    _id: string;
    name: string;
    description: string;
    quantityType: string;
    isFeatured: boolean;
    subCategories: any[];
    createdAt: string;
    __v: number;
  };
};

type CategoryDetailsNavigationProp = StackNavigationProp<
  RootStackParamList,
  'CategoryDetails'
>;

type CategoryDetailsRouteProp = RouteProp<RootStackParamList, 'CategoryDetails'>;

interface CategoryDetailsProps {
  navigation: CategoryDetailsNavigationProp;
  route: CategoryDetailsRouteProp;
}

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

interface Product {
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
  vendor: Vendor;
  isFeatured: boolean;
  createdAt: string;
  __v: number;
  // Extended properties for subcategory filtering
  subCategoryId?: string;
  subCategoryName?: string;
}

interface SubCategoryProducts {
  data: Product[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalProducts: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

interface SubCategory {
  name: string;
  description: string;
  _id: string;
  productsCount: number;
  products: SubCategoryProducts;
}

interface CategoryData {
  _id: string;
  name: string;
  description: string;
  quantityType: string;
  isFeatured: boolean;
  subCategories: SubCategory[];
  createdAt: string;
  __v: number;
  totalProducts: number;
  products: Product[];
}

interface ApiResponse {
  success: boolean;
  message: string;
  data: CategoryData;
}

const CategoryDetails: React.FC<CategoryDetailsProps> = ({
  navigation,
  route,
}) => {
  const insets = useSafeAreaInsets();
  
  // Extract categoryId from route params
  const routeParams = route.params as any;
  const categoryId = routeParams?.categoryId || routeParams?.category?._id;
  
  // State management
  const [categoryData, setCategoryData] = useState<CategoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterOptions>({
    priceRange: { min: 0, max: 1000 },
    hasDiscount: null,
    rating: null,
    selectedSubCategories: [],
    sortBy: null,
  });

  // Fetch category data
  const fetchCategoryData = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!categoryId) {
        throw new Error('No category ID provided. Cannot fetch category data.');
      }

      const token = await AsyncStorage.getItem(TOKEN_STORAGE.ACCESS_TOKEN);
      
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      const apiUrl = `https://modfarm-backend.onrender.com/api/categories/${categoryId}`;

      const myHeaders = new Headers();
      myHeaders.append("Cookie", `token=${token}`);
      myHeaders.append("Authorization", `Bearer ${token}`);
      myHeaders.append("Content-Type", "application/json");

      const requestOptions = {
        method: "GET",
        headers: myHeaders,
        redirect: "follow" as RequestRedirect,
      };
      
      const response = await fetch(apiUrl, requestOptions);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication expired. Please log in again.');
        }
        if (response.status === 404) {
          throw new Error(`Category with ID "${categoryId}" not found. Please check if the category exists.`);
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: ApiResponse = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch category data');
      }

      setCategoryData(result.data);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load category data';
      setError(errorMessage);
      
      if (errorMessage.includes('Authentication') || errorMessage.includes('log in')) {
        Alert.alert(
          'Authentication Error',
          errorMessage,
          [{ text: 'OK' }]
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (categoryId) {
      fetchCategoryData();
    } else {
      setError('No category ID provided');
      setLoading(false);
    }
  }, [categoryId]);

  // Handle back navigation
  const handleBack = () => {
    navigation.goBack();
  };

  // Handle product press
  const handleProductPress = (product: Product) => {
    navigation.navigate('ProductDetails', { product });
  };

  // Handle header actions
  const handleLogoPress = () => {
    navigation.navigate('Home');
  };

  const handleNotificationPress = () => {
    navigation.navigate('Notifications');
  };

  // Get banner image from first subcategory's first product
  const getBannerImage = () => {
    if (!categoryData) return null;
    
    const firstSubCategory = categoryData.subCategories[0];
    if (firstSubCategory && firstSubCategory.products.data.length > 0) {
      const firstProduct = firstSubCategory.products.data[0];
      if (firstProduct.images && firstProduct.images.length > 0) {
        return firstProduct.images[0].url;
      }
    }
    
    if (categoryData.products.length > 0) {
      const firstProduct = categoryData.products[0];
      if (firstProduct.images && firstProduct.images.length > 0) {
        return firstProduct.images[0].url;
      }
    }
    
    return null;
  };

  // Get all products from category and subcategories with proper subcategory mapping
  const getAllProducts = useMemo(() => {
    if (!categoryData) return [];
    
    let allProducts: Product[] = [];
    
    // Add products from main category (these don't belong to any subcategory)
    categoryData.products.forEach(product => {
      allProducts.push({
        ...product,
        subCategoryId: undefined, // These products don't belong to a subcategory
        subCategoryName: undefined
      });
    });
    
    // Add products from subcategories
    categoryData.subCategories.forEach(subCategory => {
      if (subCategory.products && subCategory.products.data) {
        subCategory.products.data.forEach(product => {
          // Check if this product is already in the main products array
          const existsInMainProducts = categoryData.products.some(mainProduct => mainProduct._id === product._id);
          
          if (!existsInMainProducts) {
            // Only add if it's not already in main products
            allProducts.push({
              ...product,
              subCategoryId: subCategory._id,
              subCategoryName: subCategory.name
            });
          } else {
            // If it exists in main products, update the existing one with subcategory info
            const existingProductIndex = allProducts.findIndex(p => p._id === product._id);
            if (existingProductIndex !== -1) {
              allProducts[existingProductIndex] = {
                ...allProducts[existingProductIndex],
                subCategoryId: subCategory._id,
                subCategoryName: subCategory.name
              };
            }
          }
        });
      }
    });
    
    // Remove duplicates based on product ID
    const uniqueProducts = allProducts.filter((product, index, self) => 
      index === self.findIndex(p => p._id === product._id)
    );
    
    return uniqueProducts;
  }, [categoryData]);

  // Filter and search products
  const filteredProducts = useMemo(() => {
    let filtered = getAllProducts;

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Subcategory filter - FIXED: Check if product belongs to selected subcategory
    if (selectedSubCategory && selectedSubCategory !== 'all') {
      filtered = filtered.filter(product => {
        // Check if the product's subCategoryId matches the selected subcategory
        return product.subCategoryId === selectedSubCategory;
      });
    }

    // Other filters
    if (filters.selectedSubCategories.length > 0) {
      filtered = filtered.filter(product =>
        filters.selectedSubCategories.includes(product.subCategoryId || '')
      );
    }

    if (filters.hasDiscount !== null) {
      filtered = filtered.filter(product => 
        filters.hasDiscount ? product.discountPercentage > 0 : product.discountPercentage === 0
      );
    }

    if (filters.rating !== null) {
      filtered = filtered.filter(product => product.ratings >= filters.rating!);
    }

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
  }, [getAllProducts, searchQuery, selectedSubCategory, filters]);

  // Create subcategory tabs with accurate product counts
  const subcategoriesWithProducts = useMemo(() => {
    if (!categoryData) return [];
    
    const subcategoriesWithCounts = categoryData.subCategories.map(subCategory => {
      // Count products that actually belong to this subcategory
      const productsInSubcategory = getAllProducts.filter(product => 
        product.subCategoryId === subCategory._id
      );
      
      return {
        ...subCategory,
        productsCount: productsInSubcategory.length
      };
    }).filter(subCategory => subCategory.productsCount > 0);
    
    return [
      { 
        _id: 'all', 
        name: 'All', 
        description: '', 
        productsCount: getAllProducts.length, 
        products: { data: [], pagination: {} } 
      },
      ...subcategoriesWithCounts
    ];
  }, [categoryData, getAllProducts]);

  const handleRetry = () => {
    fetchCategoryData();
  };

  // Loading state
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F9FAFB', paddingTop: insets.top }}>
        <Header 
          onLogoPress={handleLogoPress}
          onNotificationPress={handleNotificationPress}
          hideSearchBar={true}
        />
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#0DC30D" />
          <Text className="ml-2 text-gray-600 mt-4">Loading category...</Text>
        </View>
      </View>
    );
  }

  // Error state
  if (error || !categoryData) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F9FAFB', paddingTop: insets.top }}>
        <Header 
          onLogoPress={handleLogoPress}
          onNotificationPress={handleNotificationPress}
          hideSearchBar={true}
        />
        <View className="flex-1 justify-center items-center px-4">
          <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
          <Text className="text-gray-800 text-lg mt-4 text-center">
            {error || 'Category not found'}
          </Text>
          <TouchableOpacity
            onPress={handleRetry}
            className="mt-4 bg-green-600 px-6 py-3 rounded-lg"
          >
            <Text className="text-white font-semibold">Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="mt-2 bg-gray-600 px-6 py-3 rounded-lg"
            onPress={() => navigation.goBack()}
          >
            <Text className="text-white font-semibold">Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const renderSubCategoryTab = ({ item }: { item: SubCategory | { _id: string; name: string; description: string; productsCount: number; products: any } }) => {
    const isActive = selectedSubCategory === item._id || (selectedSubCategory === null && item._id === 'all');

    return (
      <TouchableOpacity
        className={`px-4 py-2 mr-3 rounded-full border ${
          isActive
            ? 'bg-green-600 border-green-600'
            : 'bg-white border-gray-300'
        }`}
        onPress={() =>
          setSelectedSubCategory(item._id === 'all' ? null : (selectedSubCategory === item._id ? null : item._id))
        }
      >
        <Text
          className={`text-sm font-medium ${
            isActive ? 'text-white' : 'text-gray-700'
          }`}
        >
          {item.name} ({item.productsCount})
        </Text>
      </TouchableOpacity>
    );
  };

  const renderProduct = ({ item }: { item: Product }) => {
    return (
      <View className="flex-1 px-2 mb-4 max-w-[50%]">
        <View className="bg-white rounded-lg shadow-sm overflow-hidden">
          <ProductCard product={item} onPress={handleProductPress} />
        </View>
      </View>
    );
  };

  const bannerImage = getBannerImage();

  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAFB', paddingTop: insets.top }}>
      <Header 
        onLogoPress={handleLogoPress}
        onNotificationPress={handleNotificationPress}
        hideSearchBar={true}
      />

      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            className="flex-row items-center"
            onPress={handleBack}
          >
            <Ionicons name="arrow-back" size={24} color="#374151" />
            <Text className="text-lg font-bold text-gray-800 ml-3">
              {categoryData.name}
            </Text>
          </TouchableOpacity>
          <View className="flex-row items-center">
            <Text className="text-sm text-gray-500">
              {filteredProducts.length} products
            </Text>
          </View>
        </View>
      </View>

      <View className="bg-white mx-4 mt-4 rounded-lg overflow-hidden shadow-sm">
        {bannerImage ? (
          <Image
            source={{ uri: bannerImage }}
            className="w-full h-32"
            resizeMode="cover"
          />
        ) : (
          <View className="w-full h-32 bg-gray-200 flex items-center justify-center">
            <Ionicons name="image-outline" size={32} color="#9CA3AF" />
            <Text className="text-gray-500 text-sm mt-1">No Image</Text>
          </View>
        )}
        <View className="p-4">
          <View className="flex-row justify-between items-center">
            <View className="flex-1">
              <Text className="text-lg font-bold text-gray-800">
                {categoryData.name}
              </Text>
              <Text className="text-gray-500 text-sm">
                Sold by {categoryData.quantityType}
              </Text>
              <Text className="text-gray-600 text-sm mt-1">
                {categoryData.description}
              </Text>
            </View>
            {categoryData.isFeatured && (
              <View className="bg-orange-500 px-3 py-1 rounded-full ml-2">
                <Text className="text-white text-sm font-semibold">Featured</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <SearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filters={filters}
        onFiltersChange={setFilters}
        subCategories={categoryData.subCategories.map(sub => ({
          id: sub._id,
          name: sub.name,
          image: null
        }))}
      />

      {subcategoriesWithProducts.length > 1 && (
        <View className="py-3">
          <FlatList
            data={subcategoriesWithProducts}
            renderItem={renderSubCategoryTab}
            keyExtractor={(item) => item._id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
          />
        </View>
      )}

      <View className="flex-1 px-2">
        {filteredProducts.length === 0 ? (
          <View className="flex-1 justify-center items-center">
            <Ionicons name="basket-outline" size={64} color="#9CA3AF" />
            <Text className="text-gray-500 text-lg mt-4">No products found</Text>
            <Text className="text-gray-400 text-sm text-center mt-2">
              Try adjusting your search or filters
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredProducts}
            renderItem={renderProduct}
            keyExtractor={(item) => item._id}
            numColumns={2}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
            columnWrapperStyle={{ justifyContent: 'space-between' }}
          />
        )}
      </View>
    </View>
  );
};

export default CategoryDetails;