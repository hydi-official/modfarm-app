import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Alert,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import Feather from '@expo/vector-icons/Feather';
import Loader from '../(components)/Loader';
import AsyncStorage from '@react-native-async-storage/async-storage';
import logo from '../../assets/images/logo.png';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Token storage keys
const TOKEN_STORAGE = {
  ACCESS_TOKEN: 'ACCESS_TOKEN',
  USER_DATA: 'USER_DATA',
  USER_ID: 'USER_ID', // Added explicit USER_ID key
  VENDOR_ID: 'VENDOR_ID', // Added VENDOR_ID key for consistency
};

// Store tokens in AsyncStorage
const storeTokens = async (token) => {
  try {
    await AsyncStorage.setItem(TOKEN_STORAGE.ACCESS_TOKEN, token);
    console.log('Token stored successfully');
    return true;
  } catch (error) {
    console.error('Error storing token:', error);
    return false;
  }
};

// Store user data in AsyncStorage
const storeUserData = async (userData) => {
  try {
    // Store complete user data
    await AsyncStorage.setItem(TOKEN_STORAGE.USER_DATA, JSON.stringify(userData));
    
    // Store user ID separately for easy access
    if (userData.id) {
      await AsyncStorage.setItem(TOKEN_STORAGE.USER_ID, userData.id);
      // Also store as VENDOR_ID since user is a vendor
      await AsyncStorage.setItem(TOKEN_STORAGE.VENDOR_ID, userData.id);
    }
    
    console.log('User data and ID stored successfully');
    console.log('Stored user ID:', userData.id);
    return true;
  } catch (error) {
    console.error('Error storing user data:', error);
    return false;
  }
};

// Clear all stored data (useful for logout)
const clearStoredData = async () => {
  try {
    await AsyncStorage.multiRemove([
      TOKEN_STORAGE.ACCESS_TOKEN,
      TOKEN_STORAGE.USER_DATA,
      TOKEN_STORAGE.USER_ID,
      TOKEN_STORAGE.VENDOR_ID
    ]);
    console.log('All stored data cleared');
    return true;
  } catch (error) {
    console.error('Error clearing stored data:', error);
    return false;
  }
};

// API authentication function
const authenticateUser = async (email, password) => {
  try {
    const myHeaders = new Headers();
    myHeaders.append("Content-Type", "application/json");
    
    const raw = JSON.stringify({
      "email": email,
      "password": password
    });
    
    const requestOptions = {
      method: "POST",
      headers: myHeaders,
      body: raw,
      redirect: "follow"
    };
    
    const response = await fetch("https://modfarm-backend.onrender.com/api/auth/login", requestOptions);
    const result = await response.json();
    
    console.log('API Response:', result); // Debug log
    
    if (!response.ok) {
      throw new Error(result.message || 'Authentication failed');
    }
    
    if (!result.success) {
      throw new Error(result.message || 'Login failed');
    }
    
    return {
      token: result.token,
      user: result.user
    };
  } catch (error) {
    console.error('Authentication error:', error);
    throw error;
  }
};

export default function LoginScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: 'YOUR_EXPO_CLIENT_ID',
    iosClientId: 'YOUR_IOS_CLIENT_ID',
    androidClientId: 'YOUR_ANDROID_CLIENT_ID',
    webClientId: 'YOUR_WEB_CLIENT_ID',
  });

  useEffect(() => {
    if (response?.type === 'success') {
      handleGoogleLogin();
    }
  }, [response]);

  const handleAuthSuccess = async (authData) => {
    try {
      console.log('Auth success with data:', authData);
      
      const { user, token } = authData;
      
      if (!user?.id || !token) {
        throw new Error('Authentication failed - invalid response');
      }
      
      console.log('User data received:', user);
      console.log('User ID:', user.id);
      console.log('User role:', user.role);
      
      // Store token and user data (including user ID separately)
      const tokenStored = await storeTokens(token);
      const userDataStored = await storeUserData(user);
      
      if (!tokenStored || !userDataStored) {
        console.warn('Failed to store authentication data locally');
        // Still proceed but warn user
        Alert.alert(
          'Warning',
          'Authentication successful but failed to save locally. You may need to login again after closing the app.',
          [{ text: 'Continue', onPress: () => navigation.navigate('Home') }]
        );
        return;
      }
      
      // Verify storage by reading back the data
      const storedUserId = await AsyncStorage.getItem(TOKEN_STORAGE.USER_ID);
      const storedVendorId = await AsyncStorage.getItem(TOKEN_STORAGE.VENDOR_ID);
      console.log('Verification - Stored User ID:', storedUserId);
      console.log('Verification - Stored Vendor ID:', storedVendorId);
      
      // Show success message
      Alert.alert(
        'Login Successful!',
        `Welcome back, ${user.name}!`,
        [{ text: 'Continue', onPress: () => navigation.navigate('Home') }]
      );
      
    } catch (error) {
      console.error('Auth success handling error:', error);
      setErrorMessage('Authentication failed. Please try again.');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      
      // Note: Google authentication would need proper implementation
      // For now, showing that Google login is not fully implemented
      Alert.alert('Google Login', 'Google login integration is not fully implemented yet. Please use email login.');
      
    } catch (error) {
      console.error('Google Login Error:', error);
      setErrorMessage('Google login failed. Please try again.');
      Alert.alert('Google Login Failed', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async () => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      
      // Validate inputs
      if (!email || !password) {
        throw new Error('Please enter both email and password');
      }
      
      if (!email.includes('@')) {
        throw new Error('Please enter a valid email address');
      }
      
      // Clear any existing data before new login
      await clearStoredData();
      
      // Authenticate with API
      console.log('Attempting to authenticate user...');
      const authData = await authenticateUser(email, password);
      
      // Handle successful authentication
      await handleAuthSuccess(authData);
      
    } catch (error) {
      console.error('Login Error:', error);
      const errorMsg = error.message || 'Login failed. Please try again.';
      setErrorMessage(errorMsg);
      Alert.alert('Login Failed', errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = () => {
    navigation.navigate('SignUp');
  };
  
  const forgotPassword = () => {
    navigation.navigate('ResetPassword');
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <SafeAreaView style={styles.container}>
      {isLoading && <Loader label="Signing you in..." />}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Centered Logo Container */}
          <View style={styles.logoContainer}>
            <Image source={logo} style={styles.logo} />
          </View>
          
          <View style={styles.formContainer}>
            <Text style={styles.welcomeText}>Welcome back!</Text>
            
            {errorMessage ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}
            
            <View style={styles.socialButtons}>
              <TouchableOpacity 
                style={[styles.googleButton, isLoading && styles.disabledButton]}
                onPress={() => promptAsync()}
                disabled={isLoading}
              >
                <Image 
                  source={{ uri: 'https://cdn-icons-png.flaticon.com/512/2991/2991148.png' }} 
                  style={styles.socialIcon} 
                />
                <Text style={styles.socialButtonText}>Continue with Google</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.appleButton, isLoading && styles.disabledButton]}
                disabled={isLoading}
                onPress={() => Alert.alert('Apple Login', 'Apple login is not implemented yet')}
              >
                <Ionicons name="logo-apple" size={20} color="black" />
                <Text style={styles.socialButtonText}>Continue with Apple</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>or Log in with email</Text>
              <View style={styles.divider} />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={[styles.input, isLoading && styles.disabledInput]}
                placeholder="Enter your email address"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={[styles.passwordContainer, isLoading && styles.disabledInput]}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
                <TouchableOpacity 
                  style={styles.eyeIcon} 
                  onPress={togglePasswordVisibility}
                  disabled={isLoading}
                >
                  <Ionicons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={24} 
                    color={!isLoading ? "gray" : "#ccc"} 
                  />
                </TouchableOpacity>
              </View>
            </View>
            
            <TouchableOpacity 
              style={styles.forgotPasswordButton}
              onPress={forgotPassword}
              disabled={isLoading}
            >
              <Text style={[styles.forgotPasswordText, isLoading && styles.disabledText]}>
                Forgot Password?
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.signInButton, isLoading && styles.disabledButton]}
              onPress={handleSignIn}
              disabled={isLoading}
            >
              <Text style={styles.signInButtonText}>
                {isLoading ? 'Signing In...' : 'Sign In'}
              </Text>
            </TouchableOpacity>
            
            <View style={styles.signupContainer}>
              <Text style={[styles.signupText, isLoading && styles.disabledText]}>
                Don't have an account? 
              </Text>
              <TouchableOpacity 
                onPress={handleSignUp} 
                disabled={isLoading}
              >
                <Text style={[styles.signupLink, isLoading && styles.disabledText]}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Platform.OS === 'ios' ? screenHeight * 0.02 : screenHeight * 0.01,
  },
  logo: {
    width: screenWidth * 0.6,
    height: screenWidth * 0.6,
    maxWidth: 300,
    maxHeight: 300,
    minWidth: 180,
    minHeight: 180,
    resizeMode: 'contain',
  },
  formContainer: {
    width: '100%',
    flex: 1,
  },
  welcomeText: {
    fontSize: screenWidth < 375 ? 20 : 24,
    marginBottom: screenHeight * 0.03,
    textAlign: 'center',
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#D32F2F',
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 14,
  },
  socialButtons: {
    marginBottom: screenHeight * 0.02,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 12,
    backgroundColor: '#0DC30D',
  },
  appleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#0DC30D',
  },
  socialIcon: {
    width: 20,
    height: 20,
    marginRight: 8,
  },
  socialButtonText: {
    fontSize: 16,
    marginLeft: 8,
    fontWeight: '400',
    color: '#fff',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: screenHeight * 0.02,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    marginHorizontal: 10,
    color: '#666',
  },
  inputContainer: {
    marginBottom: screenHeight * 0.02,
  },
  inputLabel: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
    fontWeight: '500',
  },
  input: {
    borderWidth: 2,
    borderColor: '#0DC30D',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  disabledInput: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e0e0e0',
    color: '#999',
  },
  passwordContainer: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: '#0DC30D',
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  eyeIcon: {
    paddingHorizontal: 12,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginBottom: screenHeight * 0.02,
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0DC30D',
  },
  disabledText: {
    color: '#999',
  },
  signInButton: {
    backgroundColor: '#0DC30D',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: screenHeight * 0.02,
  },
  disabledButton: {
    backgroundColor: '#999',
  },
  signInButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  signupText: {
    fontSize: 14,
    color: '#666',
  },
  signupLink: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0DC30D',
  }
});