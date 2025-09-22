// src/screens/ViewAllScreen.tsx
import React from 'react';
import { RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import ViewAll from '../(components)/ViewAll';
import { Product } from '../../assets/data/productsData';
import { RootStackParamList } from '../_layout';
import useCartStore from '../../_store/cartStore';

type ViewAllScreenRouteProp = RouteProp<RootStackParamList, 'ViewAllScreen'>;
type ViewAllScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ViewAllScreen'>;

interface ViewAllScreenProps {
  route: ViewAllScreenRouteProp;
  navigation: ViewAllScreenNavigationProp;
}

const ViewAllScreen: React.FC<ViewAllScreenProps> = ({ route, navigation }) => {
  const { categoryId } = route.params || {};
  const addToCart = useCartStore(state => state.addToCart);

  const handleProductPress = (product: Product) => {
    // Navigate to product detail screen
    navigation.navigate('ProductDetails', { product });
  };

  const handleAddToCart = (product: Product) => {
    addToCart(product);
    // You could show a toast notification here
    console.log(`Added ${product.name} to cart`);
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <ViewAll
      categoryId={categoryId}
      onProductPress={handleProductPress}
      onAddToCart={handleAddToCart}
      onBack={handleBack}
    />
  );
};

export default ViewAllScreen;