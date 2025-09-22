// src/components/ProductCard.tsx 
import { Feather } from '@expo/vector-icons'; 
import React from 'react'; 
import { Image, Text, TouchableOpacity, View } from 'react-native'; 
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import useCartStore from '../../_store/cartStore'; 
import { RootStackParamList } from '../_layout';

// Navigation type
type NavigationProp = StackNavigationProp<RootStackParamList>;

// Updated Product interface to match API response
interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountPercentage: number;
  category: {
    _id: string;
    name: string;
    quantityType?: string;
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
  totalProducts: number;
}

interface ProductCardProps {
  product: Product;
  categories?: Category[];
}

const ProductCard: React.FC<ProductCardProps> = ({ product, categories = [] }) => {
  const navigation = useNavigation<NavigationProp>();
  const addItem = useCartStore(state => state.addItem);
  const getItemQuantity = useCartStore(state => state.getItemQuantity);
  
  // Calculate discounted price
  const discountedPrice = product.discountPercentage > 0
    ? product.price - (product.price * product.discountPercentage / 100)
    : product.price;

  const itemQuantity = getItemQuantity(product._id);

  // Get quantity type from categories data or fallback
  const getQuantityType = (categoryId?: string, categoryName?: string): string => {
    if (categoryId && categories.length > 0) {
      const category = categories.find(cat => cat._id === categoryId);
      if (category && category.quantityType) {
        return category.quantityType;
      }
    }
    
    if (!categoryName) return 'unit';
    
    const quantityTypes: { [key: string]: string } = {
      'Fruits': 'piece',
      'Vegetables': 'kg',
      'Grains': 'kg',
      'Poultry': 'piece',
      'Spices & Herbs': 'pack'
    };
    return quantityTypes[categoryName] || 'unit';
  };

  const categoryId = product.category?._id;
  const categoryName = product.category?.name;
  const quantityType = getQuantityType(categoryId, categoryName);
  const hasDiscount = product.discountPercentage > 0;

  const handleProductPress = () => {
    // Navigate directly with the correct productId
    navigation.navigate('ProductDetails', { 
      productId: product._id 
    });
  };

  const handleAddToCart = () => {
    const cartProduct = {
      ...product,
      id: product._id,
      categoryId: product.category?._id || '',
      hasDiscount: hasDiscount,
      image: product.images[0]?.url
    };
    addItem(cartProduct);
  };

  if (!product || !product._id) {
    return null;
  }

  return (
    <TouchableOpacity 
      className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 mb-4 mx-2"
      onPress={handleProductPress}  // Use internal navigation handler
      activeOpacity={0.7}
      style={{ height: 280, width: 170 }}
    >
      <View className="relative">
        <Image 
          source={{ uri: product.images?.[0]?.url || '' }}
          className="w-full h-32 rounded-lg mb-3"
          resizeMode="cover"
        />
        {hasDiscount && (
          <View className="absolute top-2 left-2 bg-red-500 px-2 py-1 rounded">
            <Text className="text-white text-xs font-bold">
              -{product.discountPercentage}%
            </Text>
          </View>
        )}
      </View>
      
      <Text 
        className="text-lg font-semibold text-gray-800 mb-1"
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {product.name || 'Unknown Product'}
      </Text>
      
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-1">
          {hasDiscount ? (
            <View>
              <Text className="text-sm text-gray-400 line-through">
                GH₵ {product.price?.toFixed(2) || '0.00'}/{quantityType}
              </Text>
              <Text className="text-lg font-bold text-green-600">
                GH₵ {discountedPrice.toFixed(2)}/{quantityType}
              </Text>
            </View>
          ) : (
            <Text className="text-lg font-bold text-green-600">
              GH₵ {discountedPrice.toFixed(2)}/{quantityType}
            </Text>
          )}
        </View>
      </View>

      <View className="flex-row items-center justify-end">
        <TouchableOpacity 
          className="bg-green-500 rounded-full w-8 h-8 items-center justify-center relative"
          onPress={handleAddToCart}
        >
          <Feather name="plus" size={16} color="white" />
          {itemQuantity > 0 && (
            <View className="absolute -top-2 -right-2 min-w-5 h-5 bg-red-500 rounded-full items-center justify-center">
              <Text className="text-white text-xs font-bold">
                {itemQuantity}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

export default ProductCard;