import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Dimensions
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import Loader from '../(components)/Loader';
import logo from '../../assets/images/logo.png';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const SignUp = () => {
  const navigation = useNavigation();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    phone: '',
    password: '',
    passwordConfirm: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const handleChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSignUp = async () => {
    try {
      setLoading(true);
      
      if (formData.password !== formData.passwordConfirm) {
        Alert.alert('Error', 'Passwords do not match');
        setLoading(false);
        return;
      }
  
      const response = await axios.post('/auth/signup', formData);
      
      // Check the structure of the response
      console.log('Signup response:', response.data);
      
      let userId, authToken;
      
      // Handle different response structures
      if (response.data?.data?.user?._id && response.data.token) {
        userId = response.data.data.user._id;
        authToken = response.data.token;
      } else if (response.data?.data?.user?._id && response.data.accessToken) {
        userId = response.data.data.user._id;
        authToken = response.data.accessToken;
      } else if (response.data?.user?._id && response.data.token) {
        userId = response.data.user._id;
        authToken = response.data.token;
      } else {
        throw new Error('Invalid response format from server');
      }
      
      // Make sure we have the authentication token before proceeding
      if (!authToken) {
        throw new Error('No authentication token received');
      }
      
      // Set the default Authorization header for all subsequent requests
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
      
      await requestNotificationPermissions(userId, authToken);
      
      setLoading(false);
      navigation.navigate('Home');
    } catch (error) {
      setLoading(false);
      console.error('Sign up error:', error);
      Alert.alert(
        'Sign Up Failed', 
        error.response?.data?.message || error.message || 'Something went wrong'
      );
    }
  };
  
  const requestNotificationPermissions = async (userId, authToken) => {
    try {
      console.log('Requesting notification permissions...');
      const { status } = await Notifications.requestPermissionsAsync();
      
      if (status !== 'granted') {
        console.log('Notification permission not granted');
        return;
      }
  
      console.log('Getting device token...');
      const deviceToken = await getDeviceToken();
      
      if (!deviceToken) {
        console.warn('Could not get device token');
        return;
      }
  
      console.log('Updating device token in database...');
      
      // Ensure the authorization header is set for this specific request
      const response = await axios.patch('/users/update-device-token', 
        { deviceToken }, 
        { 
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      console.log('Device token update response:', response.data);
      registerTokenListener(userId, authToken);
    } catch (error) {
      console.error('Error in notification setup:', error.message);
      console.error('Error details:', error.response?.data);
    }
  };

  const handleGoogleSignIn = () => {
    Alert.alert('Coming Soon', 'Google sign-in will be available soon');
  };

  const handleAppleSignIn = () => {
    Alert.alert('Coming Soon', 'Apple sign-in will be available soon');
  };

  const handleSignIn = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.container}>
      {loading && <Loader label="Loading your data..." />
}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.headerContainer}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={loading}
            >
              <Ionicons name="chevron-back" size={24} color="black" />
            </TouchableOpacity>
            
            {/* Centered Logo */}
            <View style={styles.logoContainer}>
              <Image source={logo} style={styles.logo} />
            </View>
            
            <View style={styles.emptySpace} />
          </View>

          <View style={styles.contentContainer}>
            <Text style={styles.title}>Signup as a user</Text>
            <Text style={styles.subtitle}>
              Please fill the form to create an account
            </Text>

            {/* Social Sign-In Buttons */}
            <View style={styles.socialButtonsContainer}>
              <TouchableOpacity 
                style={styles.socialButton}
                onPress={handleGoogleSignIn}
                disabled={loading}
              >
                <Image 
                  source={{ uri: 'https://cdn-icons-png.flaticon.com/512/2991/2991148.png' }} 
                  style={styles.socialIcon} 
                />
                <Text style={styles.socialButtonText}>Google</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.socialButton}
                onPress={handleAppleSignIn}
                disabled={loading}
              >
                <Ionicons name="logo-apple" size={20} color="black" />
                <Text style={styles.socialButtonText}>Apple</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.divider} />
            </View>

            <View style={styles.formContainer}>
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                value={formData.username}
                onChangeText={(text) => handleChange('username', text)}
                autoCapitalize="none"
                editable={!loading}
              />

              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                value={formData.email}
                onChangeText={(text) => handleChange('email', text)}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
              />

              <TextInput
                style={styles.input}
                placeholder="Enter your phone number"
                value={formData.phone}
                onChangeText={(text) => handleChange('phone', text)}
                keyboardType="phone-pad"
                editable={!loading}
              />

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChangeText={(text) => handleChange('password', text)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!loading}
                />
                <TouchableOpacity 
                  style={styles.eyeIcon} 
                  onPress={togglePasswordVisibility}
                  disabled={loading}
                >
                  <Ionicons 
                    name={showPassword ? "eye-off" : "eye"} 
                    size={24} 
                    color="gray" 
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Confirm your password"
                  value={formData.passwordConfirm}
                  onChangeText={(text) => handleChange('passwordConfirm', text)}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  editable={!loading}
                />
                <TouchableOpacity 
                  style={styles.eyeIcon} 
                  onPress={toggleConfirmPasswordVisibility}
                  disabled={loading}
                >
                  <Ionicons 
                    name={showConfirmPassword ? "eye-off" : "eye"} 
                    size={24} 
                    color="gray" 
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity 
              style={[styles.signUpButton, loading && styles.disabledButton]}
              onPress={handleSignUp}
              disabled={loading}
            >
              <Text style={styles.signUpButtonText}>
                {loading ? 'Signing Up...' : 'Sign Up'}
              </Text>
            </TouchableOpacity>

            <View style={styles.signInContainer}>
              <Text style={styles.signInText}>Already have an account? </Text>
              <TouchableOpacity onPress={handleSignIn} disabled={loading}>
                <Text style={styles.signInLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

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
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Platform.OS === 'ios' ? 40 : 40,
    marginBottom: 10, // Reduced from 20 to 10
    paddingTop: 10,
  },
  backButton: {
    width: 40,
    alignItems: 'flex-start',
  },
  // Updated logo container and logo styles to match Login screen
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  logo: {
    width: screenWidth * 0.8, // Reduced from 0.5 to 0.4
    height: screenWidth * 0.4, // Reduced from 0.5 to 0.4
    maxWidth: 250, // Reduced from 250 to 200
    maxHeight: 250, // Reduced from 250 to 200
    minWidth: 80, // Reduced from 100 to 80
    minHeight: 80, // Reduced from 100 to 80
    resizeMode: 'contain',
  },
  emptySpace: {
    width: 40,
  },
  contentContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 10, // Added small top margin to contentContainer
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
  },
  boldText: {
    fontWeight: 'bold',
    color: '#333',
  },
  socialButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 24,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#0DC30D',
    flex: 1,
    marginHorizontal: 6,
  },
  socialIcon: {
    width: 20,
    height: 20,
    marginRight: 8,
  },
  socialButtonText: {
    fontSize: 16,
    marginLeft: 8,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginVertical: 24,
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
  formContainer: {
    width: '100%',
  },
  inputLabel: {
    fontSize: 16,
    marginBottom: 8,
    color: '#666',
    alignSelf: 'flex-start',
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#0DC30D',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  passwordContainer: {
    flexDirection: 'row',
    width: '100%',
    borderWidth: 1,
    borderColor: '#0DC30D',
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  eyeIcon: {
    paddingHorizontal: 16,
  },
  signUpButton: {
    width: '100%',
    backgroundColor: '#0DC30D',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  disabledButton: {
    backgroundColor: '#cccccc',
  },
  signUpButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  signInContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  signInText: {
    fontSize: 14,
    color: '#666',
  },
  signInLink: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0DC30D',
  },
});

export default SignUp;