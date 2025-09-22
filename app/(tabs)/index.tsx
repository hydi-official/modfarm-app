// src/screens/Index.tsx
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import React from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import CategoryCarousel from "../(components)/CategoryCarousel";
import FeaturedCategories from "../(components)/FeaturedCategories";
import Header from "../(components)/Header";
import ProductContent from "../(components)/ProductContent";
import { categories, Category } from "../../assets/data/categoriesData";
import { Product } from "../../assets/data/productsData";
import "../../global.css";
import { RootStackParamList } from "../_layout";

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

const Index = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();

  const handleLogoPress = () => {
    console.log("Logo pressed");
    // Navigate to home or refresh
  };

  const handleNotificationPress = () => {
    console.log("Notification pressed");
    // Add your notification logic here
  };

  const handleSearchChange = (text: string) => {
    console.log("Search:", text);
    // Add your search logic here
  };

  const handleProductPress = (product: Product) => {
    navigation.navigate('ProductDetails', { product });
  };

  const handleAddToCart = (product: Product, quantity?: number) => {
    console.log(`Added ${quantity || 1} ${product.name} to cart`);
    // Add your cart logic here
  };

  const handleCategoryPress = (category: Category) => {
    console.log(`Category pressed: ${category.name}`);
    navigation.navigate('CategoryDetails', { category });
  };

  const handleViewMore = (categoryId: string) => {
    console.log(`🚀 Index handleViewMore called with categoryId: ${categoryId}`);
    try {
      console.log('📱 Navigation object available:', !!navigation);
      console.log('🎯 About to navigate to ViewAllScreen from Index');
      
      navigation.navigate('ViewAllScreen', { categoryId });
      
      console.log('✅ Navigation to ViewAllScreen completed from Index');
    } catch (error) {
      console.error('❌ Navigation error in Index:', error);
      console.error('❌ Error details:', error.message);
    }
  };

  const handleViewAllCategories = () => {
    console.log("View all categories pressed");
    // Navigate to all categories screen
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <Header 
        onLogoPress={handleLogoPress}
        onNotificationPress={handleNotificationPress}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Search for products, categories..."
      />
            
      <ScrollView className="flex-1">
       

        {/* Featured Categories */}
        <FeaturedCategories onCategoryPress={handleCategoryPress} />

        {/* Category Carousel */}
        {/* <CategoryCarousel
          categories={categories.slice(0, 8)} // Show first 8 categories
          onCategoryPress={handleCategoryPress}
          onViewAll={handleViewAllCategories}
          title="Shop by Category"
        /> */}

        {/* Product Sections */}
        <ProductContent 
          onProductPress={handleProductPress}
          onAddToCart={handleAddToCart}
          onViewMore={handleViewMore}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

export default Index;