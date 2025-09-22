import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  TextInput,
  Animated,
  Image
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import logo from '../../assets/images/cuate.png';

// Custom Toast component within the same file
const CustomToast = ({ visible, message, type, onHide }) => {
  const [fadeAnim] = useState(new Animated.Value(0));
  
  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
      
      // Auto hide after 3 seconds
      const timer = setTimeout(() => {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          if (onHide) onHide();
        });
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [visible]);
  
  if (!visible) return null;
  
  const backgroundColor = type === 'success' ? '#4CAF50' : '#F44336';
  const iconName = type === 'success' ? 'checkmark-circle' : 'alert-circle';
  
  return (
    <Animated.View style={[
      styles.toast, 
      { backgroundColor, opacity: fadeAnim }
    ]}>
      <Ionicons name={iconName} size={24} color="white" style={styles.toastIcon} />
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  );
};

const ResetPassword = () => {
  const navigation = useNavigation();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Toast state
  const [toast, setToast] = useState({
    visible: false,
    message: '',
    type: 'success'
  });

  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };

  const handleChangePassword = () => {
    // Add validation logic here
    if (newPassword === '' || confirmPassword === '') {
      // Show error for empty fields
      showToast('Please fill in all password fields', 'error');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      // Show error for mismatched passwords
      showToast('Passwords do not match', 'error');
      return;
    }
    
    // If validation passes, proceed with password change
    showToast('Password successfully changed!', 'success');
    
    // Navigate to login screen after a delay
    setTimeout(() => {
      navigation.navigate('Login');
    }, 2000);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Custom Toast */}
      <CustomToast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
      />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          {/* Header with back button and logo */}
          <View style={styles.headerContainer}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="chevron-back" size={24} color="black" />
            </TouchableOpacity>
            
            <Text style={styles.logo}>Reset Password</Text>
            
            {/* Empty view for proper alignment */}
            <View style={styles.emptySpace} />
          </View>

          {/* Main Content */}
          <View style={styles.contentContainer}>
            {/* Logo Image */}
            <View style={styles.logoContainer}>
              <Image 
                source={logo} 
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.subtitle}>
              Use at least 6 characters strong Password 
            </Text>

            {/* Password Input Fields */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>New Password</Text>
              <View style={styles.passwordFieldContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter new password"
                  secureTextEntry={!showNewPassword}
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <TouchableOpacity 
                  style={styles.eyeIcon}
                  onPress={() => setShowNewPassword(!showNewPassword)}
                >
                  <Ionicons 
                    name={showNewPassword ? "eye-off-outline" : "eye-outline"} 
                    size={24} 
                    color="gray" 
                  />
                </TouchableOpacity>
              </View>

              <Text style={[styles.inputLabel, {marginTop: 20}]}>Confirm Password</Text>
              <View style={styles.passwordFieldContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Confirm new password"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                <TouchableOpacity 
                  style={styles.eyeIcon}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Ionicons 
                    name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} 
                    size={24} 
                    color="gray" 
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Change Password Button */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.changePasswordButton}
                onPress={handleChangePassword}
              >
                <Text style={styles.buttonText}>Change Password</Text>
              </TouchableOpacity>
              
              {/* Home indicator for iOS */}
              {Platform.OS === 'ios' && <View style={styles.homeIndicator} />}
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
    paddingHorizontal: 24,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Platform.OS === 'ios' ? 40 : 40,
    marginBottom: 40,
    paddingTop: 10,
  },
  backButton: {
    width: 40,
    alignItems: 'flex-start',
  },
  logo: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },
  emptySpace: {
    width: 40,
  },
  contentContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logoImage: {
    width: 280,
    height: 280,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 12,
    alignSelf: 'center',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 40,
    lineHeight: 20,
    alignSelf: 'center',
    textAlign: 'center',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  passwordFieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    height: 56,
    borderWidth: 1,
    borderColor: '#0DC30D',
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
  },
  eyeIcon: {
    padding: 8,
  },
  buttonContainer: {
    width: '100%',
    marginTop: 'auto',
    paddingTop: 20,
    alignItems: 'center',
  },
  changePasswordButton: {
    width: '100%',
    backgroundColor: '#0DC30D',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  homeIndicator: {
    width: 134,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#D3D3D3',
    marginBottom: 8,
  },
  // Toast styles
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    left: 20,
    right: 20,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
  },
  toastIcon: {
    marginRight: 10,
  },
  toastText: {
    color: 'white',
    fontSize: 16,
    flex: 1,
    fontWeight: '500',
  },
});

export default ResetPassword;