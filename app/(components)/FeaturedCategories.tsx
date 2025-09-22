import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  Alert,
  ActivityIndicator 
} from 'react-native';
import { Feather, MaterialIcons, FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

// Token storage key (matching your login screen)
const TOKEN_STORAGE = {
  ACCESS_TOKEN: 'ACCESS_TOKEN',
};

// Navigation types
type RootStackParamList = {
  CategoryDetails: { categoryId: string }; // ✅ Fixed: This should match your RootStackParamList
  Home: undefined;
  // Add other routes as needed
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

interface SubCategory {
  _id: string;
  name: string;
  description: string;
}

interface Category {
  _id: string;
  name: string;
  description: string;
  quantityType: string;
  isFeatured: boolean;
  subCategories: SubCategory[];
  createdAt: string;
  __v: number;
}

interface FeaturedCategoriesProps {
  onCategoryPress?: (category: Category) => void;
}

const FeaturedCategories: React.FC<FeaturedCategoriesProps> = ({ onCategoryPress }) => {
  const navigation = useNavigation<NavigationProp>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Get category icon based on category name
const getCategoryIcon = (categoryName: string) => {
  const name = categoryName.toLowerCase();
  switch (name) {
    case "fruits":
      return <FontAwesome5 name="apple-alt" size={22} color="#FF6B6B" />; // 🍎
    case "vegetables":
      return <MaterialCommunityIcons name="carrot" size={22} color="#4CAF50" />; // 🥕
    case "grains":
      return <FontAwesome5 name="bread-slice" size={22} color="#FFC107" />; // 🍞 as grains
    case "poultry":
      return <MaterialCommunityIcons name="egg" size={22} color="#FF9800" />; // 🥚 instead of chicken
    case "spices & herbs":
    case "spices":
    case "herbs":
      return <MaterialCommunityIcons name="leaf" size={22} color="#9C27B0" />; // 🌿
    default:
      return <Feather name="package" size={22} color="#607D8B" />; // 📦
  }
};
  // Fetch featured categories from API
  const fetchFeaturedCategories = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get token from AsyncStorage
      const token = await AsyncStorage.getItem(TOKEN_STORAGE.ACCESS_TOKEN);
      
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      const myHeaders = new Headers();
      myHeaders.append("Cookie", `token=${token}`);

      const requestOptions = {
        method: "GET",
        headers: myHeaders,
        redirect: "follow" as RequestRedirect,
      };

      const response = await fetch(
        "https://modfarm-backend.onrender.com/api/categories/featured", 
        requestOptions
      );

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication expired. Please log in again.');
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch categories');
      }

      // Filter only featured categories (though the endpoint should already return only featured ones)
      const featuredCategories = result.data.filter((category: Category) => category.isFeatured);
      setCategories(featuredCategories);

    } catch (error) {
      console.error('Error fetching categories:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load categories';
      setError(errorMessage);
      
      // Show alert for authentication errors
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

  // Fetch categories on component mount
  useEffect(() => {
    fetchFeaturedCategories();
  }, []);

  // Retry function for failed requests
  const handleRetry = () => {
    fetchFeaturedCategories();
  };

  // Handle category press - ✅ FIXED: Now passing categoryId instead of full category
  const handleCategoryPress = (category: Category) => {
    try {
      console.log('Navigating to category:', category.name, 'with ID:', category._id);
      
      // ✅ FIXED: Pass categoryId as a string instead of the full category object
      navigation.navigate('CategoryDetails', { categoryId: category._id });
      
      // Also call the optional onCategoryPress prop if provided
      if (onCategoryPress) {
        onCategoryPress(category);
      }
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Navigation Error', 'Unable to navigate to category details. Please try again.');
    }
  };

  // Loading state
  if (loading) {
    return (
      <View className="mb-6 px-4">
        <Text className="text-xl font-bold text-gray-800 mb-4">
          Featured Categories
        </Text>
        <View className="flex-row items-center justify-center py-8">
          <ActivityIndicator size="large" color="#0DC30D" />
          <Text className="ml-2 text-gray-600">Loading categories...</Text>
        </View>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View className="mb-6 px-4">
        <Text className="text-xl font-bold text-gray-800 mb-4">
          Featured Categories
        </Text>
        <View className="bg-red-50 border border-red-200 rounded-lg p-4">
          <Text className="text-red-600 text-center mb-2">{error}</Text>
          <TouchableOpacity
            onPress={handleRetry}
            className="bg-red-500 py-2 px-4 rounded-lg self-center"
          >
            <Text className="text-white font-medium">Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Empty state
  if (categories.length === 0) {
    return (
      <View className="mb-6 px-4">
        <Text className="text-xl font-bold text-gray-800 mb-4">
          Featured Categories
        </Text>
        <View className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <Text className="text-gray-600 text-center">
            No featured categories available at the moment.
          </Text>
        </View>
      </View>
    );
  }

  // Success state - render categories
  return (
    <View className="mb-6">
      <Text className="text-xl font-bold text-gray-800 mb-4 px-4">
        Featured Categories
      </Text>
      
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="px-4"
        contentContainerStyle={{ paddingRight: 16 }}
      >
        {categories.map((category, index) => (
          <TouchableOpacity
            key={category._id}
            className={`flex-row items-center px-4 py-3 rounded-full mr-3 min-w-[120px] ${
              index === 0 ? 'bg-green-500' : 'bg-gray-100'
            }`}
            onPress={() => handleCategoryPress(category)}
            activeOpacity={0.7}
          >
            <View className={`mr-2 ${index === 0 ? 'text-white' : 'text-gray-700'}`}>
              {getCategoryIcon(category.name)}
            </View>
            <Text
              className={`font-medium flex-1 ${
                index === 0 ? 'text-white' : 'text-gray-700'
              }`}
              numberOfLines={1}
            >
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      {/* Optional: Show category count */}
      <Text className="text-sm text-gray-500 mt-2 px-4">
        {categories.length} featured {categories.length === 1 ? 'category' : 'categories'}
      </Text>
    </View>
  );
};

export default FeaturedCategories;