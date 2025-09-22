import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

const ForgotPassword = () => {
  const navigation = useNavigation();
  const [selectedOption, setSelectedOption] = useState('email');
  
  // Mock data - in a real app, you would get this from a user context or API
  const maskedEmail = '**********an01@gmail.com';
  const maskedPhone = '******6419';

  const handleContinue = () => {
    // Navigate to verification screen with the selected method
    navigation.navigate('ResetPassword');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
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
            
            <Text style={styles.logo}>CampusBuy</Text>
            
            {/* Empty view for proper alignment */}
            <View style={styles.emptySpace} />
          </View>

          {/* Main Content */}
          <View style={styles.contentContainer}>
            <Text style={styles.title}>Forgot Password</Text>
            <Text style={styles.subtitle}>
              Don't worry, we've got you covered.{'\n'}
              Choose between your email and phone to receive the
              password reset code.
            </Text>

            {/* Option Selector */}
            <View style={styles.optionsContainer}>
              {/* Email Option */}
              <TouchableOpacity 
                style={styles.optionCard}
                onPress={() => setSelectedOption('email')}
              >
                <View style={styles.optionRow}>
                  <View style={styles.iconContainer}>
                    <Ionicons name="mail-outline" size={22} color="black" />
                  </View>
                  
                  <View style={styles.optionInfo}>
                    <Text style={styles.optionTitle}>Email</Text>
                    <Text style={styles.maskedInfo}>{maskedEmail}</Text>
                  </View>
                  
                  <View style={[
                    styles.radioButton, 
                    selectedOption === 'email' && styles.radioButtonSelected
                  ]}>
                    {/* Removed inner circle */}
                  </View>
                </View>
              </TouchableOpacity>

              {/* Phone Option */}
              <TouchableOpacity 
                style={styles.optionCard}
                onPress={() => setSelectedOption('phone')}
              >
                <View style={styles.optionRow}>
                  <View style={styles.iconContainer}>
                    <Ionicons name="call-outline" size={22} color="black" />
                  </View>
                  
                  <View style={styles.optionInfo}>
                    <Text style={styles.optionTitle}>Phone Number</Text>
                    <Text style={styles.maskedInfo}>{maskedPhone}</Text>
                  </View>
                  
                  <View style={[
                    styles.radioButton, 
                    selectedOption === 'phone' && styles.radioButtonSelected
                  ]}>
                    {/* Removed inner circle */}
                  </View>
                </View>
              </TouchableOpacity>
            </View>

            {/* Continue Button */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.continueButton}
                onPress={handleContinue}
              >
                <Text style={styles.continueButtonText}>Continue</Text>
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
    marginBottom: 30,
    lineHeight: 20,
    alignSelf: 'center',
    textAlign: 'center',
  },
  optionsContainer: {
    width: '100%',
    marginVertical: 10,
  },
  optionCard: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 16,
    marginBottom: 20,
    padding: 20,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  maskedInfo: {
    fontSize: 14,
    color: '#666',
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  radioButtonSelected: {
    borderColor: '#000',
  },
  buttonContainer: {
    width: '100%',
    marginTop: 'auto',
    paddingTop: 20,
    alignItems: 'center',
  },
  continueButton: {
    width: '100%',
    backgroundColor: 'black',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  continueButtonText: {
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
});

export default ForgotPassword;