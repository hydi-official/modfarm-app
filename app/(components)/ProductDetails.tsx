// src/screens/ProductDetails.tsx
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions,
  Alert,
  Modal,
  TextInput,
  Linking,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '../_layout';
import Header from './Header';
import useCartStore from '../../_store/cartStore';

type ProductDetailsRouteProp = RouteProp<RootStackParamList, 'ProductDetails'>;
type ProductDetailsNavigationProp = StackNavigationProp<RootStackParamList, 'ProductDetails'>;

const { width } = Dimensions.get('window');

// Define interfaces for API response
interface APIProduct {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountPercentage: number;
  category: {
    _id: string;
    name: string;
  };
  subCategory?: any;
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
}

interface APIResponse {
  success: boolean;
  message: string;
  data: APIProduct;
}

interface ReviewData {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
  };
  product: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

interface ReviewsResponse {
  success: boolean;
  message: string;
  data: ReviewData[];
}

interface UserData {
  _id: string;
  name: string;
  email: string;
}

interface WishlistResponse {
  success: boolean;
  message: string;
  data?: any;
}

const ProductDetails: React.FC = () => {
  const route = useRoute<ProductDetailsRouteProp>();
  const navigation = useNavigation<ProductDetailsNavigationProp>();
  const { productId } = route.params;
  
  // Cart store hooks
  const { addItem, getItemQuantity, updateQuantity, items } = useCartStore();
  
  // State for API data
  const [product, setProduct] = useState<APIProduct | null>(null);
  const [reviews, setReviews] = useState<ReviewData[]>([]);
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Wishlist state
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [newReview, setNewReview] = useState({
    rating: 0,
    comment: '',
  });

  // Get auth token from AsyncStorage
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('ACCESS_TOKEN');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  // Get user data from AsyncStorage
  const getUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('USER_DATA');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
      }
    } catch (error) {
      console.error('Error getting user data:', error);
    }
  };

  // Check if product is in wishlist
  const checkWishlistStatus = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const myHeaders = new Headers();
      myHeaders.append("Authorization", `Bearer ${token}`);
      myHeaders.append("Content-Type", "application/json");

      const requestOptions = {
        method: "GET",
        headers: myHeaders,
      };

      // Assuming there's an endpoint to get user's wishlist
      const response = await fetch("https://modfarm-backend.onrender.com/api/users/wishlist", requestOptions);
      
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          // Check if current product is in wishlist
          const productInWishlist = result.data.some((item: any) => item._id === productId || item.product === productId);
          setIsInWishlist(productInWishlist);
        }
      }
    } catch (error) {
      console.error('Error checking wishlist status:', error);
    }
  };

  // Add to wishlist
  const handleAddToWishlist = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to add items to your wishlist.');
      return;
    }

    try {
      setWishlistLoading(true);
      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        return;
      }

      const myHeaders = new Headers();
      myHeaders.append("Authorization", `Bearer ${token}`);
      myHeaders.append("Content-Type", "application/json");

      const requestOptions = {
        method: "POST",
        headers: myHeaders,
      };

      const response = await fetch(`https://modfarm-backend.onrender.com/api/users/wishlist/${productId}`, requestOptions);
      
      if (!response.ok) {
        if (response.status === 401) {
          Alert.alert('Session Expired', 'Please login again to continue.');
          navigation.navigate('Login');
          return;
        }
        throw new Error(`HTTP ${response.status}: Failed to add to wishlist`);
      }

      const result: WishlistResponse = await response.json();

      if (result.success) {
        setIsInWishlist(true);
        Alert.alert('Added to Wishlist', `${product?.name} has been added to your wishlist!`);
      } else {
        throw new Error(result.message || 'Failed to add to wishlist');
      }
    } catch (error) {
      console.error('Error adding to wishlist:', error);
      let errorMessage = 'Failed to add to wishlist. Please try again.';
      
      if (error.message.includes('Network request failed')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else if (error.message.includes('already in wishlist')) {
        errorMessage = 'This item is already in your wishlist.';
        setIsInWishlist(true);
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setWishlistLoading(false);
    }
  };

  // Remove from wishlist
  const handleRemoveFromWishlist = async () => {
    try {
      setWishlistLoading(true);
      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        return;
      }

      const myHeaders = new Headers();
      myHeaders.append("Authorization", `Bearer ${token}`);
      myHeaders.append("Content-Type", "application/json");

      const requestOptions = {
        method: "DELETE",
        headers: myHeaders,
      };

      const response = await fetch(`https://modfarm-backend.onrender.com/api/users/wishlist/${productId}`, requestOptions);
      
      if (!response.ok) {
        if (response.status === 401) {
          Alert.alert('Session Expired', 'Please login again to continue.');
          navigation.navigate('Login');
          return;
        }
        throw new Error(`HTTP ${response.status}: Failed to remove from wishlist`);
      }

      const result: WishlistResponse = await response.json();

      if (result.success) {
        setIsInWishlist(false);
        Alert.alert('Removed from Wishlist', `${product?.name} has been removed from your wishlist.`);
      } else {
        throw new Error(result.message || 'Failed to remove from wishlist');
      }
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      let errorMessage = 'Failed to remove from wishlist. Please try again.';
      
      if (error.message.includes('Network request failed')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setWishlistLoading(false);
    }
  };

  // Toggle wishlist status
  const handleToggleWishlist = () => {
    if (wishlistLoading) return;

    Alert.alert(
      isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist',
      isInWishlist 
        ? `Remove "${product?.name}" from your wishlist?`
        : `Add "${product?.name}" to your wishlist?`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: isInWishlist ? 'Remove' : 'Add',
          onPress: isInWishlist ? handleRemoveFromWishlist : handleAddToWishlist,
          style: isInWishlist ? 'destructive' : 'default'
        }
      ]
    );
  };

  // Fetch product data
  useEffect(() => {
    fetchProductData();
    getUserData();
  }, [productId]);

  // Check wishlist status after user data is loaded
  useEffect(() => {
    if (user) {
      checkWishlistStatus();
    }
  }, [user, productId]);

  const fetchProductData = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getAuthToken();
      const myHeaders = new Headers();
      
      if (token) {
        myHeaders.append("Authorization", `Bearer ${token}`);
      }
      myHeaders.append("Content-Type", "application/json");
      
      const requestOptions = {
        method: "GET",
        headers: myHeaders,
      };

      const response = await fetch(`https://modfarm-backend.onrender.com/api/products/${productId}`, requestOptions);
      
      if (!response.ok) {
        if (response.status === 401) {
          Alert.alert('Session Expired', 'Please login again to continue.');
          navigation.navigate('Login');
          return;
        }
        throw new Error(`HTTP ${response.status}: Failed to fetch product`);
      }

      const result: APIResponse = await response.json();

      if (result.success) {
        setProduct(result.data);
        fetchProductReviews();
      } else {
        setError(result.message || 'Failed to fetch product data');
      }
    } catch (err) {
      console.error('Error fetching product:', err);
      if (err.message.includes('Network request failed')) {
        setError('Network error. Please check your connection and try again.');
      } else {
        setError('Failed to load product details. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Add this debug line in your fetchProductData function
console.log('Fetching product with ID:', productId);
console.log('Full URL:', `https://modfarm-backend.onrender.com/api/products/${productId}`);
  const fetchProductReviews = async () => {
    try {
      setReviewsLoading(true);

      const token = await getAuthToken();
      const myHeaders = new Headers();
      
      if (token) {
        myHeaders.append("Authorization", `Bearer ${token}`);
      }
      myHeaders.append("Content-Type", "application/json");
      
      const requestOptions = {
        method: "GET",
        headers: myHeaders,
      };

      const response = await fetch(`https://modfarm-backend.onrender.com/api/reviews/product/${productId}`, requestOptions);
      
      if (!response.ok) {
        if (response.status === 401) {
          console.warn('Unauthorized access to reviews - user may not be logged in');
          return;
        }
        throw new Error(`HTTP ${response.status}: Failed to fetch reviews`);
      }

      const result: ReviewsResponse = await response.json();

      if (result.success) {
        setReviews(result.data);
      } else {
        console.error('Failed to fetch reviews:', result.message);
      }
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setReviewsLoading(false);
    }
  };

  // Show loading state
  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <ActivityIndicator size="large" color="#16A34A" />
        <Text className="text-gray-600 mt-2">Loading product details...</Text>
      </SafeAreaView>
    );
  }

  // Show error state
  if (error || !product) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center px-4">
        <Feather name="alert-circle" size={48} color="#EF4444" />
        <Text className="text-gray-800 text-lg font-semibold mt-4 text-center">
          {error || 'Product not found'}
        </Text>
        <TouchableOpacity 
          onPress={fetchProductData}
          className="bg-green-500 px-6 py-3 rounded-lg mt-4"
        >
          <Text className="text-white font-semibold">Retry</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          className="mt-2"
        >
          <Text className="text-gray-600">Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Calculate discount and rating
  const discountedPrice = product.discountPercentage > 0 
    ? product.price - (product.price * product.discountPercentage / 100)
    : product.price;

  // Calculate average rating from reviews
  const calculateAverageRating = () => {
    if (reviews.length === 0) return product.ratings || 0;
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    return totalRating / reviews.length;
  };

  const averageRating = calculateAverageRating();

  // Get current quantity in cart
  const cartQuantity = getItemQuantity(product._id);
  const isInCart = cartQuantity > 0;

  const handleQuantityChange = (change: number) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= product.stock) {
      setQuantity(newQuantity);
    }
  };

  const handleAddToCart = () => {
    if (quantity > product.stock) {
      Alert.alert('Insufficient Stock', `Only ${product.stock} items available.`);
      return;
    }

    const cartProduct = {
      id: product._id,
      name: product.name,
      price: discountedPrice,
      images: product.images.map(img => ({ uri: img.url })),
      seller: {
        name: product.vendor.name,
        profilePicture: require('../../assets/images/cars.jpg'),
      },
      categoryId: product.category._id,
      rating: averageRating,
      description: product.description,
      hasDiscount: product.discountPercentage > 0,
      discountPercentage: product.discountPercentage,
    };

    if (isInCart) {
      Alert.alert(
        'Product Already in Cart',
        `${product.name} is already in your cart with ${cartQuantity} item${cartQuantity > 1 ? 's' : ''}. What would you like to do?`,
        [
          {
            text: 'View Cart',
            onPress: () => navigation.navigate('CartScreen' as any),
            style: 'default'
          },
          {
            text: 'Add More',
            onPress: () => {
              for (let i = 0; i < quantity; i++) {
                addItem(cartProduct);
              }
              Alert.alert(
                'Added to Cart',
                `${quantity} more ${product.name}${quantity > 1 ? 's' : ''} added to your cart!`,
                [
                  { text: 'Continue Shopping', style: 'default' },
                  { 
                    text: 'View Cart', 
                    onPress: () => navigation.navigate('CartScreen' as any) 
                  }
                ]
              );
            }
          },
          {
            text: 'Cancel',
            style: 'cancel'
          }
        ]
      );
    } else {
      for (let i = 0; i < quantity; i++) {
        addItem(cartProduct);
      }
      
      Alert.alert(
        'Added to Cart',
        `${quantity} ${product.name}${quantity > 1 ? 's' : ''} added to your cart!`,
        [
          { text: 'Continue Shopping', style: 'default' },
          { 
            text: 'View Cart', 
            onPress: () => navigation.navigate('CartScreen' as any) 
          }
        ]
      );
    }
  };

  const handleBuyNow = () => {
    if (quantity > product.stock) {
      Alert.alert('Insufficient Stock', `Only ${product.stock} items available.`);
      return;
    }

    const cartProduct = {
      id: product._id,
      name: product.name,
      price: discountedPrice,
      images: product.images.map(img => ({ uri: img.url })),
      seller: {
        name: product.vendor.name,
        profilePicture: require('../../assets/images/cars.jpg'),
      },
      categoryId: product.category._id,
      rating: averageRating,
      description: product.description,
      hasDiscount: product.discountPercentage > 0,
      discountPercentage: product.discountPercentage,
    };

    if (!isInCart) {
      for (let i = 0; i < quantity; i++) {
        addItem(cartProduct);
      }
    }
    navigation.navigate('CartScreen' as any);
  };

  const handleCallVendor = () => {
    const phoneNumber = product.vendor.phone;
    const url = `tel:${phoneNumber}`;
    
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(url);
        } else {
          Alert.alert('Error', 'Phone calls are not supported on this device');
        }
      })
      .catch((err) => {
        console.error('Error opening phone dialer:', err);
        Alert.alert('Error', 'Failed to open phone dialer');
      });
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSubmitReview = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to submit a review.');
      return;
    }

    if (newReview.rating === 0) {
      Alert.alert('Rating Required', 'Please select a rating before submitting your review.');
      return;
    }
    
    if (newReview.comment.trim() === '') {
      Alert.alert('Comment Required', 'Please write a comment for your review.');
      return;
    }

    try {
      setSubmittingReview(true);

      const token = await getAuthToken();
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      const myHeaders = new Headers();
      myHeaders.append("Authorization", `Bearer ${token}`);
      myHeaders.append("Content-Type", "application/json");

      const raw = JSON.stringify({
        "product": product._id,
        "rating": newReview.rating,
        "comment": newReview.comment.trim()
      });

      const requestOptions = {
        method: "POST",
        headers: myHeaders,
        body: raw,
      };

      const response = await fetch("https://modfarm-backend.onrender.com/api/reviews", requestOptions);
      
      if (!response.ok) {
        if (response.status === 401) {
          Alert.alert('Session Expired', 'Please login again to submit a review.');
          navigation.navigate('Login');
          return;
        }
        throw new Error(`HTTP ${response.status}: Failed to submit review`);
      }

      const result = await response.json();

      if (result.success) {
        Alert.alert('Review Submitted', 'Thank you for your review!');
        setNewReview({ rating: 0, comment: '' });
        setShowReviewModal(false);
        fetchProductReviews();
      } else {
        throw new Error(result.message || 'Failed to submit review');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      let errorMessage = 'Failed to submit review. Please try again.';
      
      if (error.message.includes('Network request failed')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleStarPress = (rating: number) => {
    setNewReview({ ...newReview, rating });
  };

  const renderStars = (rating: number, size: number = 16, interactive: boolean = false, onPress?: (rating: number) => void) => {
    return (
      <View className="flex-row items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => interactive && onPress && onPress(star)}
            disabled={!interactive}
          >
            <Feather
              name={star <= rating ? "star" : "star"}
              size={size}
              color={star <= rating ? "#FFC107" : "#E5E7EB"}
              style={{ marginRight: 2 }}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderReviewItem = (review: ReviewData) => (
    <View key={review._id} className="border-b border-gray-100 pb-4 mb-4">
      <View className="flex-row items-start">
        <View className="w-10 h-10 rounded-full bg-green-100 items-center justify-center mr-3">
          <Text className="text-green-600 font-semibold text-sm">
            {review.user.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="font-semibold text-gray-800">{review.user.name}</Text>
            <Text className="text-sm text-gray-500">
              {new Date(review.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <View className="flex-row items-center mb-2">
            {renderStars(review.rating, 14)}
            <Text className="text-sm text-gray-600 ml-2">({review.rating})</Text>
          </View>
          <Text className="text-gray-700 leading-5">{review.comment}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Navigation Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-100">
        <TouchableOpacity onPress={handleBack}>
          <Feather name="arrow-left" size={24} color="#374151" />
        </TouchableOpacity>
        <Text className="text-lg font-semibold text-gray-800">
          Product Details
        </Text>
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={handleToggleWishlist}
            disabled={wishlistLoading}
            className="relative"
          >
            {wishlistLoading ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <Feather 
                name="heart" 
                size={24} 
                color={isInWishlist ? "#EF4444" : "#9CA3AF"} 
                fill={isInWishlist ? "#EF4444" : "transparent"}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1">
        {/* Image Gallery */}
        <View className="relative">
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.x / width);
              setCurrentImageIndex(index);
            }}
          >
            {product.images.map((image, index) => (
              <Image
                key={index}
                source={{ uri: image.url }}
                style={{ width }}
                className="h-80"
                resizeMode="cover"
              />
            ))}
          </ScrollView>
          
          {/* Image Indicators */}
          <View className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex-row">
            {product.images.map((_, index) => (
              <View
                key={index}
                className={`w-2 h-2 rounded-full mx-1 ${
                  index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                }`}
              />
            ))}
          </View>

          {/* Discount Badge */}
          {product.discountPercentage > 0 && (
            <View className="absolute top-4 left-4 bg-red-500 px-3 py-1 rounded-full">
              <Text className="text-white text-sm font-bold">
                -{product.discountPercentage}% OFF
              </Text>
            </View>
          )}

          {/* Cart Status Badge */}
          {isInCart && (
            <View className="absolute top-4 right-4 bg-green-500 px-3 py-1 rounded-full">
              <Text className="text-white text-sm font-bold">
                {cartQuantity} in Cart
              </Text>
            </View>
          )}

          {/* Wishlist Status Badge */}
          {isInWishlist && (
            <View className="absolute top-16 right-4 bg-red-500 px-3 py-1 rounded-full flex-row items-center">
              <Feather name="heart" size={12} color="white" />
              <Text className="text-white text-sm font-bold ml-1">
                Wishlisted
              </Text>
            </View>
          )}
        </View>

        {/* Product Info */}
        <View className="p-4">
          <Text className="text-2xl font-bold text-gray-800 mb-2">
            {product.name}
          </Text>

          {/* Rating */}
          <View className="flex-row items-center mb-4">
            {renderStars(averageRating)}
            <Text className="text-gray-600 ml-2">
              ({averageRating.toFixed(1)}) • {reviews.length} reviews
            </Text>
          </View>

          {/* Price and Category */}
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              {product.discountPercentage > 0 && (
                <Text className="text-lg text-gray-400 line-through mr-3">
                  GH₵ {product.price.toFixed(2)}
                </Text>
              )}
              <Text className="text-2xl font-bold text-green-600">
                GH₵ {discountedPrice.toFixed(2)}
              </Text>
            </View>
            <View className="bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              <Text className="text-blue-700 text-sm font-medium">
                {product.category.name}
              </Text>
            </View>
          </View>

          {/* Stock Info */}
          <View className="flex-row items-center justify-between mb-4">
            <View className="bg-gray-50 px-3 py-1 rounded-full">
              <Text className="text-gray-700 text-sm">
                Stock: {product.stock} available
              </Text>
            </View>
            <View className="bg-green-50 px-3 py-1 rounded-full">
              <Text className="text-green-700 text-sm">
                {product.sold} sold
              </Text>
            </View>
          </View>

          {/* Cart Status Info */}
          {isInCart && (
            <View className="flex-row items-center mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
              <Feather name="check-circle" size={20} color="#10B981" />
              <Text className="text-green-700 ml-2 flex-1">
                {cartQuantity} item{cartQuantity > 1 ? 's' : ''} already in your cart
              </Text>
              <TouchableOpacity 
                onPress={() => navigation.navigate('CartScreen' as any)}
                className="bg-green-500 px-3 py-1 rounded-full"
              >
                <Text className="text-white text-sm font-medium">
                  View Cart
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Wishlist Status Info */}
          {isInWishlist && (
            <View className="flex-row items-center mb-4 p-3 bg-red-50 rounded-lg border border-red-200">
              <Feather name="heart" size={20} color="#EF4444" fill="#EF4444" />
              <Text className="text-red-700 ml-2 flex-1">
                This item is in your wishlist
              </Text>
              <TouchableOpacity 
                onPress={handleToggleWishlist}
                className="bg-red-500 px-3 py-1 rounded-full"
                disabled={wishlistLoading}
              >
                {wishlistLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text className="text-white text-sm font-medium">
                    Remove
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Vendor Info */}
          <View className="flex-row items-center mb-6 p-3 bg-gray-50 rounded-lg">
            <View className="w-12 h-12 rounded-full bg-green-100 items-center justify-center mr-3">
              <Feather name="user" size={24} color="#16A34A" />
            </View>
            <View className="flex-1">
              <Text className="font-semibold text-gray-800">
                {product.vendor.name}
              </Text>
              <Text className="text-sm text-gray-600">{product.vendor.email}</Text>
              <Text className="text-sm text-gray-600">{product.vendor.phone}</Text>
            </View>
            <TouchableOpacity 
              className="bg-green-500 px-3 py-2 rounded-full flex-row items-center"
              onPress={handleCallVendor}
            >
              <Feather name="phone" size={16} color="white" />
              <Text className="text-white text-sm font-medium ml-1">
                Call
              </Text>
            </TouchableOpacity>
          </View>

          {/* Description */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-gray-800 mb-2">
              Description
            </Text>
            <Text className="text-gray-600 leading-6">
              {product.description}
            </Text>
          </View>

          {/* Quantity Selector */}
          <View className="flex-row items-center justify-between mb-6">
            <View>
              <Text className="text-lg font-semibold text-gray-800">
                Quantity
              </Text>
              <Text className="text-sm text-gray-600">
                Max available: {product.stock}
              </Text>
            </View>
            <View className="flex-row items-center">
              <TouchableOpacity
                className="w-10 h-10 rounded-full border border-gray-300 items-center justify-center"
                onPress={() => handleQuantityChange(-1)}
              >
                <Feather name="minus" size={16} color="#374151" />
              </TouchableOpacity>
              <Text className="mx-4 text-lg font-semibold text-gray-800">
                {quantity}
              </Text>
              <TouchableOpacity
                className="w-10 h-10 rounded-full border border-gray-300 items-center justify-center"
                onPress={() => handleQuantityChange(1)}
              >
                <Feather name="plus" size={16} color="#374151" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Reviews Section */}
          <View className="mb-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-semibold text-gray-800">
                Customer Reviews
              </Text>
              <TouchableOpacity
                onPress={() => setShowAllReviews(!showAllReviews)}
                className="flex-row items-center"
              >
                <Text className="text-green-600 text-sm font-medium mr-1">
                  {showAllReviews ? 'Show Less' : 'View All'}
                </Text>
                <Feather 
                  name={showAllReviews ? "chevron-up" : "chevron-down"} 
                  size={16} 
                  color="#16A34A" 
                />
              </TouchableOpacity>
            </View>

            {/* Reviews Summary */}
            <View className="flex-row items-center mb-4">
              <View className="flex-1">
                <View className="flex-row items-center mb-1">
                  {renderStars(averageRating, 18)}
                  <Text className="text-lg font-bold text-gray-800 ml-2">
                    {averageRating.toFixed(1)}
                  </Text>
                </View>
                <Text className="text-sm text-gray-600">
                  Based on {reviews.length} reviews
                </Text>
              </View>
              <TouchableOpacity 
                className="bg-yellow-500 px-4 py-2 rounded-lg"
                onPress={() => {
                  if (!user) {
                    Alert.alert('Login Required', 'Please login to write a review.');
                    return;
                  }
                  setShowReviewModal(true);
                }}
              >
                <Text className="text-white text-sm font-medium">
                  Write Review
                </Text>
              </TouchableOpacity>
            </View>

            {/* Reviews List */}
            {reviewsLoading ? (
              <View className="flex-row items-center justify-center py-4">
                <ActivityIndicator size="small" color="#16A34A" />
                <Text className="text-gray-600 ml-2">Loading reviews...</Text>
              </View>
            ) : (
              <View>
                {reviews.length === 0 ? (
                  <View className="flex-col items-center py-8 bg-gray-50 rounded-lg">
                    <Feather name="message-circle" size={32} color="#9CA3AF" />
                    <Text className="text-gray-600 mt-2 text-center">
                      No reviews yet. Be the first to review this product!
                    </Text>
                  </View>
                ) : (
                  <>
                    {(showAllReviews ? reviews : reviews.slice(0, 2)).map(renderReviewItem)}
                    
                    {!showAllReviews && reviews.length > 2 && (
                      <TouchableOpacity
                        onPress={() => setShowAllReviews(true)}
                        className="flex-row items-center justify-center py-3 border border-gray-200 rounded-lg"
                      >
                        <Text className="text-gray-600 font-medium mr-1">
                          Show {reviews.length - 2} more reviews
                        </Text>
                        <Feather name="chevron-down" size={16} color="#6B7280" />
                      </TouchableOpacity>
                    )}

                    {showAllReviews && reviews.length > 2 && (
                      <TouchableOpacity
                        onPress={() => setShowAllReviews(false)}
                        className="flex-row items-center justify-center py-3 border border-gray-200 rounded-lg"
                      >
                        <Text className="text-gray-600 font-medium mr-1">
                          Show less
                        </Text>
                        <Feather name="chevron-up" size={16} color="#6B7280" />
                      </TouchableOpacity>
                    )}
                  </>
                )}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Review Modal */}
      <Modal
        visible={showReviewModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowReviewModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl p-6 max-h-4/5">
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Modal Header */}
              <View className="flex-row items-center justify-between mb-6">
                <Text className="text-xl font-bold text-gray-800">
                  Write a Review
                </Text>
                <TouchableOpacity
                  onPress={() => setShowReviewModal(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
                >
                  <Feather name="x" size={18} color="#374151" />
                </TouchableOpacity>
              </View>

              {/* Product Info */}
              <View className="flex-row items-center mb-6 p-3 bg-gray-50 rounded-lg">
                <Image
                  source={{ uri: product.images[0].url }}
                  className="w-16 h-16 rounded-lg mr-3"
                />
                <View className="flex-1">
                  <Text className="font-semibold text-gray-800 mb-1">
                    {product.name}
                  </Text>
                  <Text className="text-sm text-gray-600">
                    by {product.vendor.name}
                  </Text>
                </View>
              </View>

              {/* User Info */}
              {user && (
                <View className="flex-row items-center mb-6 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <View className="w-10 h-10 rounded-full bg-blue-100 items-center justify-center mr-3">
                    <Text className="text-blue-600 font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-gray-800">
                      Reviewing as {user.name}
                    </Text>
                    <Text className="text-sm text-gray-600">{user.email}</Text>
                  </View>
                </View>
              )}

              {/* Rating Selection */}
              <View className="mb-6">
                <Text className="text-lg font-semibold text-gray-800 mb-3">
                  How would you rate this product?
                </Text>
                <View className="flex-row items-center justify-center py-4">
                  {renderStars(newReview.rating, 32, true, handleStarPress)}
                </View>
                <Text className="text-center text-gray-600 text-sm">
                  Tap a star to rate ({newReview.rating > 0 ? `${newReview.rating} star${newReview.rating > 1 ? 's' : ''}` : 'No rating selected'})
                </Text>
              </View>

              {/* Comment Input */}
              <View className="mb-6">
                <Text className="text-lg font-semibold text-gray-800 mb-3">
                  Share your experience
                </Text>
                <View className="border border-gray-300 rounded-lg p-4 bg-white">
                  <TextInput
                    value={newReview.comment}
                    onChangeText={(text) => setNewReview({ ...newReview, comment: text })}
                    placeholder="Tell others about your experience with this product..."
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    className="text-gray-800 text-base"
                    maxLength={500}
                  />
                </View>
                <Text className="text-right text-gray-500 text-sm mt-2">
                  {newReview.comment.length}/500
                </Text>
              </View>

              {/* Action Buttons */}
              <View className="flex-row space-x-3">
                <TouchableOpacity
                  onPress={() => setShowReviewModal(false)}
                  className="flex-1 py-3 rounded-lg border border-gray-300 items-center justify-center"
                  disabled={submittingReview}
                >
                  <Text className="text-gray-700 font-semibold">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSubmitReview}
                  className={`flex-1 bg-yellow-500 py-3 rounded-lg items-center justify-center ${
                    submittingReview ? 'opacity-50' : ''
                  }`}
                  disabled={submittingReview}
                >
                  {submittingReview ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text className="text-white font-semibold">
                      Submit Review
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Bottom Action Bar */}
      <View className="p-4 border-t border-gray-100 bg-white">
        {/* Total Price */}
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-sm text-gray-600">Total Price</Text>
            <Text className="text-xl font-bold text-gray-800">
              GH₵ {(discountedPrice * quantity).toFixed(2)}
            </Text>
          </View>
          <View className="flex-row items-center space-x-4">
            {isInCart && (
              <View className="items-end">
                <Text className="text-sm text-gray-600">In Cart</Text>
                <Text className="text-lg font-bold text-green-600">
                  {cartQuantity} item{cartQuantity > 1 ? 's' : ''}
                </Text>
              </View>
            )}
            
            {/* Wishlist Button in Bottom Bar */}
            <TouchableOpacity
              onPress={handleToggleWishlist}
              disabled={wishlistLoading}
              className={`w-12 h-12 rounded-full items-center justify-center border-2 ${
                isInWishlist 
                  ? 'bg-red-50 border-red-200' 
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              {wishlistLoading ? (
                <ActivityIndicator size="small" color={isInWishlist ? "#EF4444" : "#9CA3AF"} />
              ) : (
                <Feather 
                  name="heart" 
                  size={20} 
                  color={isInWishlist ? "#EF4444" : "#9CA3AF"}
                  fill={isInWishlist ? "#EF4444" : "transparent"}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Stock Warning */}
        {product.stock < 10 && product.stock > 0 && (
          <View className="flex-row items-center mb-3 p-2 bg-orange-50 rounded-lg border border-orange-200">
            <Feather name="alert-triangle" size={16} color="#F59E0B" />
            <Text className="text-orange-700 ml-2 text-sm">
              Only {product.stock} items left in stock!
            </Text>
          </View>
        )}

        {/* Action Buttons */}
        <View className="flex-row space-x-3">
          <TouchableOpacity
            className={`flex-1 py-3 rounded-lg flex-row items-center justify-center ${
              isInCart ? 'bg-blue-500' : 'bg-green-500'
            } ${quantity > product.stock || product.stock === 0 ? 'opacity-50' : ''}`}
            onPress={handleAddToCart}
            disabled={quantity > product.stock || product.stock === 0}
          >
            <Feather 
              name={isInCart ? "plus-circle" : "shopping-cart"} 
              size={18} 
              color="white" 
            />
            <Text className="text-white font-semibold ml-2">
              {isInCart ? 'Add More' : 'Add to Cart'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 bg-orange-500 py-3 rounded-lg flex-row items-center justify-center ${
              quantity > product.stock || product.stock === 0 ? 'opacity-50' : ''
            }`}
            onPress={handleBuyNow}
            disabled={quantity > product.stock || product.stock === 0}
          >
            <Feather name="zap" size={18} color="white" />
            <Text className="text-white font-semibold ml-2">
              Buy Now
            </Text>
          </TouchableOpacity>
        </View>

        {/* Out of Stock Message */}
        {product.stock === 0 && (
          <View className="mt-3 p-3 bg-red-50 rounded-lg border border-red-200">
            <Text className="text-red-700 text-center font-medium">
              This product is currently out of stock
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

export default ProductDetails;