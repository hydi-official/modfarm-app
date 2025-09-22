// src/components/SearchFilterBar.tsx
import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  Modal,
  ScrollView,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SubCategory } from '../../assets/data/categoriesData'; // Adjust the import path as needed

export interface FilterOptions {
  priceRange: {
    min: number;
    max: number;
  };
  hasDiscount: boolean | null;
  rating: number | null;
  selectedSubCategories: string[];
  sortBy: 'price_low' | 'price_high' | 'rating' | 'name' | null;
}

interface SearchFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  subCategories: SubCategory[];
}

const SearchFilterBar: React.FC<SearchFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  filters,
  onFiltersChange,
  subCategories,
}) => {
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempFilters, setTempFilters] = useState<FilterOptions>(filters);

  const applyFilters = () => {
    onFiltersChange(tempFilters);
    setShowFilterModal(false);
  };

  const resetFilters = () => {
    const defaultFilters: FilterOptions = {
      priceRange: { min: 0, max: 1000 },
      hasDiscount: null,
      rating: null,
      selectedSubCategories: [],
      sortBy: null,
    };
    setTempFilters(defaultFilters);
    onFiltersChange(defaultFilters);
    setShowFilterModal(false);
  };

  const toggleSubCategory = (subCategoryId: string) => {
    const updatedSubCategories = tempFilters.selectedSubCategories.includes(subCategoryId)
      ? tempFilters.selectedSubCategories.filter(id => id !== subCategoryId)
      : [...tempFilters.selectedSubCategories, subCategoryId];
    
    setTempFilters({
      ...tempFilters,
      selectedSubCategories: updatedSubCategories,
    });
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.hasDiscount !== null) count++;
    if (filters.rating !== null) count++;
    if (filters.selectedSubCategories.length > 0) count++;
    if (filters.sortBy !== null) count++;
    if (filters.priceRange.min > 0 || filters.priceRange.max < 1000) count++;
    return count;
  };

  return (
    <View className="bg-white px-4 py-3 border-b border-gray-100">
      {/* Search Bar */}
      <View className="flex-row items-center bg-gray-50 rounded-lg px-3 py-2 mb-3">
        <Ionicons name="search" size={20} color="#9CA3AF" />
        <TextInput
          className="flex-1 ml-3 text-gray-800"
          placeholder="Search products..."
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholderTextColor="#9CA3AF"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => onSearchChange('')}>
            <Ionicons name="close-circle" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter and Sort Buttons */}
      <View className="flex-row justify-between items-center">
        <TouchableOpacity
          className="flex-row items-center bg-blue-50 px-4 py-2 rounded-lg"
          onPress={() => setShowFilterModal(true)}
        >
          <Ionicons name="filter" size={16} color="#3B82F6" />
          <Text className="ml-2 text-blue-600 font-medium">Filters</Text>
          {getActiveFiltersCount() > 0 && (
            <View className="ml-2 bg-blue-600 rounded-full w-5 h-5 items-center justify-center">
              <Text className="text-white text-xs">{getActiveFiltersCount()}</Text>
            </View>
          )}
        </TouchableOpacity>

        <View className="flex-row space-x-2">
          <TouchableOpacity
            className={`px-3 py-2 rounded-lg ${
              filters.sortBy === 'price_low' ? 'bg-blue-600' : 'bg-gray-100'
            }`}
            onPress={() =>
              onFiltersChange({
                ...filters,
                sortBy: filters.sortBy === 'price_low' ? null : 'price_low',
              })
            }
          >
            <Text
              className={
                filters.sortBy === 'price_low' ? 'text-white' : 'text-gray-600'
              }
            >
              Price ↑
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`px-3 py-2 rounded-lg ${
              filters.sortBy === 'rating' ? 'bg-blue-600' : 'bg-gray-100'
            }`}
            onPress={() =>
              onFiltersChange({
                ...filters,
                sortBy: filters.sortBy === 'rating' ? null : 'rating',
              })
            }
          >
            <Text
              className={
                filters.sortBy === 'rating' ? 'text-white' : 'text-gray-600'
              }
            >
              Rating
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View className="flex-1 bg-white">
          {/* Modal Header */}
          <View className="flex-row justify-between items-center p-4 border-b border-gray-200">
            <Text className="text-lg font-bold">Filters</Text>
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Ionicons name="close" size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1 p-4">
            {/* Price Range */}
            <View className="mb-6">
              <Text className="text-base font-semibold mb-3">Price Range</Text>
              <View className="flex-row items-center space-x-4">
                <View className="flex-1">
                  <Text className="text-sm text-gray-600 mb-1">Min</Text>
                  <TextInput
                    className="border border-gray-300 rounded-lg px-3 py-2"
                    value={tempFilters.priceRange.min.toString()}
                    onChangeText={(text) =>
                      setTempFilters({
                        ...tempFilters,
                        priceRange: {
                          ...tempFilters.priceRange,
                          min: parseInt(text) || 0,
                        },
                      })
                    }
                    keyboardType="numeric"
                    placeholder="0"
                  />
                </View>
                <Text className="text-gray-500">-</Text>
                <View className="flex-1">
                  <Text className="text-sm text-gray-600 mb-1">Max</Text>
                  <TextInput
                    className="border border-gray-300 rounded-lg px-3 py-2"
                    value={tempFilters.priceRange.max.toString()}
                    onChangeText={(text) =>
                      setTempFilters({
                        ...tempFilters,
                        priceRange: {
                          ...tempFilters.priceRange,
                          max: parseInt(text) || 1000,
                        },
                      })
                    }
                    keyboardType="numeric"
                    placeholder="1000"
                  />
                </View>
              </View>
            </View>

            {/* Discount Filter */}
            <View className="mb-6">
              <Text className="text-base font-semibold mb-3">Discount</Text>
              <TouchableOpacity
                className={`flex-row items-center p-3 rounded-lg ${
                  tempFilters.hasDiscount === true ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'
                } border`}
                onPress={() =>
                  setTempFilters({
                    ...tempFilters,
                    hasDiscount: tempFilters.hasDiscount === true ? null : true,
                  })
                }
              >
                <View
                  className={`w-5 h-5 rounded border-2 mr-3 items-center justify-center ${
                    tempFilters.hasDiscount === true
                      ? 'bg-blue-600 border-blue-600'
                      : 'border-gray-300'
                  }`}
                >
                  {tempFilters.hasDiscount === true && (
                    <Ionicons name="checkmark" size={12} color="white" />
                  )}
                </View>
                <Text className="text-gray-800">Only show discounted items</Text>
              </TouchableOpacity>
            </View>

            {/* Rating Filter */}
            <View className="mb-6">
              <Text className="text-base font-semibold mb-3">Minimum Rating</Text>
              <View className="flex-row space-x-2">
                {[4, 4.5, 5].map((rating) => (
                  <TouchableOpacity
                    key={`rating-${rating}`}
                    className={`px-4 py-2 rounded-lg border ${
                      tempFilters.rating === rating
                        ? 'bg-blue-600 border-blue-600'
                        : 'bg-gray-50 border-gray-300'
                    }`}
                    onPress={() =>
                      setTempFilters({
                        ...tempFilters,
                        rating: tempFilters.rating === rating ? null : rating,
                      })
                    }
                  >
                    <Text
                      className={
                        tempFilters.rating === rating ? 'text-white' : 'text-gray-800'
                      }
                    >
                      {rating}+ ⭐
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* SubCategories */}
            <View className="mb-6">
              <Text className="text-base font-semibold mb-3">Categories</Text>
              <View className="flex-row flex-wrap gap-2">
                {subCategories.map((subCategory) => (
                  <TouchableOpacity
                    key={subCategory.id || subCategory._id}
                    className={`px-3 py-2 rounded-lg border ${
                      tempFilters.selectedSubCategories.includes(subCategory.id || subCategory._id)
                        ? 'bg-blue-600 border-blue-600'
                        : 'bg-gray-50 border-gray-300'
                    }`}
                    onPress={() => toggleSubCategory(subCategory.id || subCategory._id)}
                  >
                    <Text
                      className={
                        tempFilters.selectedSubCategories.includes(subCategory.id || subCategory._id)
                          ? 'text-white'
                          : 'text-gray-800'
                      }
                    >
                      {subCategory.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          {/* Modal Footer */}
          <View className="flex-row p-4 border-t border-gray-200 space-x-3">
            <TouchableOpacity
              className="flex-1 bg-gray-100 py-3 rounded-lg items-center"
              onPress={resetFilters}
            >
              <Text className="text-gray-800 font-medium">Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-blue-600 py-3 rounded-lg items-center"
              onPress={applyFilters}
            >
              <Text className="text-white font-medium">Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default SearchFilterBar;