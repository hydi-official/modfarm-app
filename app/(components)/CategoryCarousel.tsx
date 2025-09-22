// src/components/CategoryCarousel.tsx
import React from 'react';
import { ScrollView, Text, View, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import CategoryCard from './CategoryCard';
import { Category } from '../../assets/data/categoriesData';

interface CategoryCarouselProps {
  categories: Category[];
  onCategoryPress: (category: Category) => void;
  onViewAll?: () => void;
  title?: string;
}

const CategoryCarousel: React.FC<CategoryCarouselProps> = ({ 
  categories, 
  onCategoryPress, 
  onViewAll,
  title = "Categories"
}) => {
  return (
    <View className="mb-6">
      {/* Section Header */}
      <View className="flex-row justify-between items-center px-4 mb-4">
        <Text className="text-xl font-bold text-gray-800">{title}</Text>
        {onViewAll && (
          <TouchableOpacity 
            onPress={onViewAll}
            className="flex-row items-center"
            activeOpacity={0.7}
          >
            <Text className="text-orange-500 font-semibold mr-1">View All</Text>
            <Feather name="chevron-right" size={16} color="#f97316" />
          </TouchableOpacity>
        )}
      </View>

      {/* Categories Horizontal Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        className="flex-row"
      >
        {categories.map((category, index) => (
          <View key={category.id} className="mr-3 w-48">
            <CategoryCard
              category={category}
              onPress={onCategoryPress}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export default CategoryCarousel;