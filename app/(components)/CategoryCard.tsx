// src/components/CategoryCard.tsx
import React from 'react';
import { TouchableOpacity, Text, Image, View } from 'react-native';
import { Category } from '../../assets/data/categoriesData'; // Adjust the import path as needed

interface CategoryCardProps {
  category: Category;
  onPress: (category: Category) => void;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ category, onPress }) => {
  return (
    <TouchableOpacity
      className="bg-white rounded-xl shadow-md mx-2 mb-4 overflow-hidden"
      onPress={() => onPress(category)}
      activeOpacity={0.8}
    >
      {/* Category Image */}
      <View className="relative">
        <Image
          source={category.image}
          className="w-full h-32 object-cover"
          resizeMode="cover"
        />
        {category.isFeatured && (
          <View className="absolute top-2 right-2 bg-orange-500 px-2 py-1 rounded-full">
            <Text className="text-white text-xs font-semibold">Featured</Text>
          </View>
        )}
      </View>

      {/* Category Info */}
      <View className="p-4">
        <Text className="text-lg font-bold text-gray-800 mb-1">
          {category.name}
        </Text>
        <Text className="text-gray-500 text-sm mb-2">
          Sold by {category.quantityType}
        </Text>
        <Text className="text-gray-600 text-xs">
          {category.subCategories.length} subcategories available
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default CategoryCard;