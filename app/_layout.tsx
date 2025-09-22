import { createStackNavigator } from '@react-navigation/stack';
import { CartItem } from '../_store/cartStore';
import { Category } from '../assets/data/categoriesData';
import { Product } from '../assets/data/productsData';
import ForgotPassword from './(auth)/forgotpassword';
import LoginScreen from './(auth)/login';
import ResetPassword from './(auth)/resetpassword';
import signup from './(auth)/signup';
import CategoryDetails from './(components)/CategoryDetails';
import ProductDetails from './(components)/ProductDetails';
import SplashScreen from './(onboarding)/splash';
import WelcomeScreen from './(onboarding)/welcome';
import CartScreen from './(tabs)/CartScreen';
import AppLayout from './AppLayout';
import PaymentScreen from './(components)/PaymentScreen';
import OrderConfirmationScreen from './(components)/OrderConfirmationScreen';
import NotificationsScreen from './(components)/NotificationsScreen';
import OrdersScreen from './(tabs)/Orders';
import ViewAllScreen from './(components)/ViewAllScreen';
import Profile from './(tabs)/Profile';
import EditProfileScreen from './(components)/EditProfileScreen';
import VendorProductsScreen from './(components)/VendorProductsScreen';
import VendorAnalyticsScreen from './(components)/VendorAnalyticsScreen';
import VendorOrdersScreen from './(components)/VendorOrdersScreen';
import VendorSettingsScreen from './(components)/VendorSettingsScreen';
import AddressesScreen from './(components)/AddressesScreen';
import PaymentMethodsScreen from './(components)/PaymentMethodsScreen';
import BecomeVendorScreen from './(components)/BecomeVendorScreen';
import HelpSupportScreen from './(components)/HelpSupportScreen';
import TermsConditionsScreen from './(components)/TermsConditionsScreen';
import DmoFarmChatbot from './(components)/DmoFarmChatbot'; 
import WishlistScreen from './(components)/WishlistScreen'; 
import AddProductScreen from './(components)/AddProduct';

// Define the navigation params type
export type RootStackParamList = {
  Splash: undefined;
  Welcome: undefined;
  Login: undefined;
  Home: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  ResetPassword: undefined;
  ProductDetails: {
    product: Product;
  };
  CategoryDetails: {
    categoryId: string; // ✅ Fixed: Now expects categoryId string instead of full category object
  };
  CartScreen: undefined;
  Payment: {
    cartItems: CartItem[];
    subtotal: number;
    deliveryFee: number;
    total: number;
    deliveryType: string;
    location: string;
  };
  NotificationsScreen: undefined;
  OrderConfirmation: {
    orderId: string;
    total: number;
    paymentMethod: string;
  };
  Orders: undefined;
  ViewAllScreen: { categoryId?: string };
  Profile: undefined;
  EditProfile: undefined;
  VendorProducts: undefined;
  VendorOrders: undefined;
  VendorAnalytics: undefined;
  VendorSettings: undefined;
  Addresses: undefined;
  PaymentMethods: undefined;
  BecomeVendor: undefined;
  HelpSupport: undefined;
  TermsConditions: undefined;
  DmoFarmChatbot: undefined; // 🤖 Added DmoFarm Chatbot route
  Wishlist: undefined; // 💝 Added Wishlist route
  AddProduct: undefined; // ✅ Added missing AddProduct route
};

const Stack = createStackNavigator<RootStackParamList>();

export default function RootLayout() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Home" component={AppLayout} />
      <Stack.Screen name="SignUp" component={signup} />
      <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
      <Stack.Screen name="ResetPassword" component={ResetPassword} />
      <Stack.Screen name="ProductDetails" component={ProductDetails} />
      <Stack.Screen name="CategoryDetails" component={CategoryDetails} />
      <Stack.Screen name="CartScreen" component={CartScreen} />
      <Stack.Screen name="Payment" component={PaymentScreen} />
      <Stack.Screen name="NotificationsScreen" component={NotificationsScreen} />
      <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
      <Stack.Screen name="Orders" component={OrdersScreen} />
      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="VendorProducts" component={VendorProductsScreen} />
      <Stack.Screen name="VendorOrders" component={VendorOrdersScreen} />
      <Stack.Screen name="VendorAnalytics" component={VendorAnalyticsScreen} />
      <Stack.Screen name="VendorSettings" component={VendorSettingsScreen} />
      <Stack.Screen name="Addresses" component={AddressesScreen} />
      <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
      <Stack.Screen name="BecomeVendor" component={BecomeVendorScreen} />
      <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
      <Stack.Screen name="TermsConditions" component={TermsConditionsScreen} />
      <Stack.Screen name="AddProduct" component={AddProductScreen} />

      <Stack.Screen 
        name="ViewAllScreen" 
        component={ViewAllScreen}
        options={{
          gestureEnabled: true,
          gestureDirection: 'horizontal',
        }}
      />
      {/* 🤖 DmoFarm Chatbot Screen */}
      <Stack.Screen 
        name="DmoFarmChatbot" 
        component={DmoFarmChatbot}
        options={{
          gestureEnabled: true,
          gestureDirection: 'horizontal',
          headerShown: false,
        }}
      />
      {/* 💝 Wishlist Screen */}
      <Stack.Screen 
        name="Wishlist" 
        component={WishlistScreen}
        options={{
          gestureEnabled: true,
          gestureDirection: 'horizontal',
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
}