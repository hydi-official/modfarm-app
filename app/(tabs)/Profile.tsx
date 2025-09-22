import { View, Text, TouchableOpacity, Image, StyleSheet, ScrollView, Alert, ActivityIndicator, Modal } from 'react-native';
import React, { useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from './RootLayout';
import { StackNavigationProp } from '@react-navigation/stack';
import { MaterialIcons, FontAwesome5, Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

interface UserData {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  isVendorApproved: boolean;
  address: string;
  wishlist: any[];
  vendorApplication: {
    status: string;
    idImages: any[];
    appliedAt?: string;
  };
  createdAt: string;
  profileImage?: string;
}

const Profile = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState({
    nationalId: null,
    passport: null,
    businessLicense: null,
  });

  // Function to generate initials
  const getInitials = (name: string) => {
    return name.split(' ').map(part => part[0]).join('').toUpperCase();
  };

  // Function to get stored auth token
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('ACCESS_TOKEN');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  // Function to determine vendor status
  const getVendorStatus = (user: UserData) => {
    if (user.isVendorApproved) {
      return { status: 'approved', label: 'Vendor' };
    }
    
    if (user.vendorApplication && user.vendorApplication.idImages && user.vendorApplication.idImages.length > 0) {
      return { 
        status: 'pending', 
        label: user.vendorApplication.status === 'pending' ? 'Vendor Application Pending' : 'Customer'
      };
    }
    
    return { status: 'none', label: 'Customer' };
  };

  // Function to fetch user profile data
  const fetchUserProfile = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      const response = await fetch('https://modfarm-backend.onrender.com/api/auth/me', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success && result.data) {
        setUser(result.data);
        // Update AsyncStorage with latest user data
        await AsyncStorage.setItem('USER_DATA', JSON.stringify(result.data));
      } else {
        throw new Error(result.message || 'Failed to fetch profile data');
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      Alert.alert(
        'Error', 
        'Failed to load profile data. Please check your connection and try again.',
        [
          {
            text: 'Retry',
            onPress: () => fetchUserProfile(showLoading)
          },
          {
            text: 'Cancel',
            style: 'cancel'
          }
        ]
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Load user data on component mount
  useEffect(() => {
    fetchUserProfile();
  }, []);

  // Refresh data when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      fetchUserProfile(false);
    }, [])
  );

  // Handle logout with confirmation
  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              // Clear all stored data
              await AsyncStorage.multiRemove(['ACCESS_TOKEN', 'refreshToken', 'USER_DATA']);
              // Navigate to login screen
              navigation.navigate('Login');
            } catch (error) {
              console.error('Error during logout:', error);
              navigation.navigate('Login');
            }
          }
        }
      ]
    );
  };

  // Handle vendor application
  const handleVendorApplication = () => {
    setShowVendorModal(true);
  };

  // Submit vendor application
  const submitVendorApplication = async () => {
    try {
      // Validate all images are uploaded
      if (!uploadedImages.nationalId || !uploadedImages.passport || !uploadedImages.businessLicense) {
        Alert.alert('Missing Images', 'Please upload all required images before submitting.');
        return;
      }

      setUploading(true);

      const token = await getAuthToken();
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        return;
      }

      // Prepare form data - React Native specific format
      const formData = new FormData();
      
      // Add images to form data with proper React Native format
      formData.append('idImages', {
        uri: uploadedImages.nationalId.uri,
        type: uploadedImages.nationalId.mimeType || 'image/jpeg',
        name: uploadedImages.nationalId.fileName || 'national_id.jpg',
      });

      formData.append('idImages', {
        uri: uploadedImages.passport.uri,
        type: uploadedImages.passport.mimeType || 'image/jpeg',
        name: uploadedImages.passport.fileName || 'passport.jpg',
      });

      formData.append('idImages', {
        uri: uploadedImages.businessLicense.uri,
        type: uploadedImages.businessLicense.mimeType || 'image/jpeg',
        name: uploadedImages.businessLicense.fileName || 'business_license.jpg',
      });

      console.log('Submitting vendor application...');

      const response = await fetch('https://modfarm-backend.onrender.com/api/vendors/become', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
        body: formData,
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log('Response result:', result);

      if (result.success) {
        Alert.alert(
          'Application Submitted',
          'Your vendor application has been submitted successfully. We will review it and get back to you soon.',
          [
            {
              text: 'OK',
              onPress: () => {
                setShowVendorModal(false);
                setUploadedImages({
                  nationalId: null,
                  passport: null,
                  businessLicense: null,
                });
                // Refresh user data
                fetchUserProfile(false);
              }
            }
          ]
        );
      } else {
        throw new Error(result.message || 'Failed to submit application');
      }
    } catch (error) {
      console.error('Error submitting vendor application:', error);
      
      let errorMessage = 'Failed to submit vendor application. Please try again.';
      
      if (error.message.includes('Network request failed')) {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      } else if (error.message.includes('HTTP 413')) {
        errorMessage = 'Images are too large. Please upload smaller images and try again.';
      } else if (error.message.includes('HTTP 401')) {
        errorMessage = 'Session expired. Please login again.';
        navigation.navigate('Login');
        return;
      } else if (error.message.includes('HTTP 400')) {
        errorMessage = 'Invalid image format. Please upload valid images and try again.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const pickImage = async (imageType: 'nationalId' | 'passport' | 'businessLicense') => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Permission to access camera roll is required!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        console.log('Selected image asset:', asset);
        
        setUploadedImages(prev => ({
          ...prev,
          [imageType]: asset
        }));
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    fetchUserProfile(false);
  };

  const MenuItem = ({ icon: Icon, iconName, iconSize = 22, title, onPress, isLogout = false, iconColor, badge = null, disabled = false }) => (
    <TouchableOpacity 
      style={[styles.menuItem, disabled && styles.disabledMenuItem]}
      onPress={disabled ? undefined : onPress}
      activeOpacity={disabled ? 1 : 0.7}
    >
      <View style={[styles.iconContainer, isLogout && styles.logoutIconContainer, disabled && styles.disabledIconContainer]}>
        <Icon name={iconName} size={iconSize} color={disabled ? '#C4C4C4' : (iconColor || (isLogout ? '#EF4444' : '#6B7280'))} />
      </View>
      <Text style={[styles.menuText, isLogout && styles.logoutText, disabled && styles.disabledMenuText]}>{title}</Text>
      {badge && (
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
      {!isLogout && !disabled && <Feather name="chevron-right" size={18} color="#C4C4C4" />}
      {disabled && <MaterialIcons name="lock" size={16} color="#C4C4C4" />}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={64} color="#EF4444" />
          <Text style={styles.errorTitle}>Failed to load profile</Text>
          <Text style={styles.errorText}>Please check your connection and try again</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={() => fetchUserProfile()}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const vendorStatus = getVendorStatus(user);
  const isVendor = user.isVendorApproved;
  const hasPendingApplication = vendorStatus.status === 'pending';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <TouchableOpacity onPress={handleRefresh} disabled={refreshing}>
            {refreshing && <ActivityIndicator size="small" color="#10B981" />}
          </TouchableOpacity>
        }
      >
        {/* Header with Gradient */}
        <LinearGradient
          colors={['#10B981', '#059669']}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.profileImageContainer}>
            {user.profileImage ? (
              <Image source={{ uri: user.profileImage }} style={styles.profileImage} />
            ) : (
              <LinearGradient
                colors={['#ECFDF5', '#D1FAE5']}
                style={styles.initialsContainer}
              >
                <Text style={styles.initialsText}>{getInitials(user.name)}</Text>
              </LinearGradient>
            )}
            <View style={styles.statusIndicator} />
          </View>
          
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          
          {/* Role Badge with Status */}
          <View style={[
            styles.roleBadge,
            hasPendingApplication && styles.pendingBadge,
            isVendor && styles.vendorBadge
          ]}>
            <Text style={[
              styles.roleBadgeText,
              hasPendingApplication && styles.pendingBadgeText,
              isVendor && styles.vendorBadgeText
            ]}>
              {vendorStatus.label}
            </Text>
          </View>
          
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => navigation.navigate('EditProfile')}
            activeOpacity={0.8}
          >
            <MaterialIcons name="edit" size={16} color="#10B981" />
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </LinearGradient>

        <View style={styles.content}>
          {/* Account Information */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="account" size={20} color="#10B981" />
              <Text style={styles.sectionTitle}>Account Information</Text>
            </View>
            
            <View style={styles.infoContainer}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone:</Text>
                <Text style={styles.infoValue}>{user.phone || 'Not provided'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Address:</Text>
                <Text style={styles.infoValue}>{user.address || 'Not provided'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Member since:</Text>
                <Text style={styles.infoValue}>
                  {new Date(user.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Wishlist items:</Text>
                <Text style={styles.infoValue}>{user.wishlist?.length || 0}</Text>
              </View>
              {hasPendingApplication && user.vendorApplication.appliedAt && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Application date:</Text>
                  <Text style={styles.infoValue}>
                    {new Date(user.vendorApplication.appliedAt).toLocaleDateString()}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Vendor Section - Always show, but with different states */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="store" size={20} color="#10B981" />
              <Text style={styles.sectionTitle}>Vendor Dashboard</Text>
            </View>
            
            {isVendor ? (
              // Approved Vendor - Show all vendor features
              <View style={styles.menuContainer}>
                <MenuItem
                  icon={MaterialCommunityIcons}
                  iconName="package-variant"
                  title="My Products"
                  onPress={() => navigation.navigate('VendorProducts')}
                  iconColor="#8B5CF6"
                />
                <MenuItem
                  icon={MaterialCommunityIcons}
                  iconName="clipboard-list-outline"
                  title="Vendor Orders"
                  onPress={() => navigation.navigate('VendorOrders')}
                  iconColor="#F59E0B"
                />
                <MenuItem
                  icon={MaterialCommunityIcons}
                  iconName="chart-line"
                  title="Analytics"
                  onPress={() => navigation.navigate('VendorAnalytics')}
                  iconColor="#3B82F6"
                />
              </View>
            ) : hasPendingApplication ? (
              // Pending Application - Show status and locked features
              <View>
                <View style={styles.pendingContainer}>
                  <MaterialCommunityIcons name="clock-outline" size={32} color="#F59E0B" />
                  <Text style={styles.pendingTitle}>Application Under Review</Text>
                  <Text style={styles.pendingText}>
                    Your vendor application is currently being reviewed by our team. We will notify you via email once the review is complete.
                  </Text>
                  <Text style={styles.pendingSubtext}>
                    Review typically takes 2-3 business days.
                  </Text>
                </View>
                
                <View style={styles.menuContainer}>
                  <MenuItem
                    icon={MaterialCommunityIcons}
                    iconName="package-variant"
                    title="My Products"
                    onPress={() => {}}
                    iconColor="#C4C4C4"
                    disabled={true}
                  />
                  <MenuItem
                    icon={MaterialCommunityIcons}
                    iconName="clipboard-list-outline"
                    title="Vendor Orders"
                    onPress={() => {}}
                    iconColor="#C4C4C4"
                    disabled={true}
                  />
                  <MenuItem
                    icon={MaterialCommunityIcons}
                    iconName="chart-line"
                    title="Analytics"
                    onPress={() => {}}
                    iconColor="#C4C4C4"
                    disabled={true}
                  />
                </View>
              </View>
            ) : (
              // Not a Vendor - Show become vendor option and locked features
              <View>
                <View style={styles.becomeVendorContainer}>
                  <MaterialCommunityIcons name="store-plus" size={32} color="#10B981" />
                  <Text style={styles.becomeVendorTitle}>Become a Vendor</Text>
                  <Text style={styles.becomeVendorText}>
                    Join our platform as a vendor and start selling your products to thousands of customers.
                  </Text>
                  <TouchableOpacity 
                    style={styles.applyVendorButton}
                    onPress={handleVendorApplication}
                  >
                    <MaterialCommunityIcons name="plus" size={20} color="white" />
                    <Text style={styles.applyVendorButtonText}>Apply to Become Vendor</Text>
                  </TouchableOpacity>
                </View>
                
                <View style={styles.menuContainer}>
                  <MenuItem
                    icon={MaterialCommunityIcons}
                    iconName="package-variant"
                    title="My Products"
                    onPress={() => {}}
                    iconColor="#C4C4C4"
                    disabled={true}
                  />
                  <MenuItem
                    icon={MaterialCommunityIcons}
                    iconName="clipboard-list-outline"
                    title="Vendor Orders"
                    onPress={() => {}}
                    iconColor="#C4C4C4"
                    disabled={true}
                  />
                  <MenuItem
                    icon={MaterialCommunityIcons}
                    iconName="chart-line"
                    title="Analytics"
                    onPress={() => {}}
                    iconColor="#C4C4C4"
                    disabled={true}
                  />
                </View>
              </View>
            )}
          </View>

          {/* Vendor Application Modal */}
          <Modal
            visible={showVendorModal}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={() => setShowVendorModal(false)}
          >
            <SafeAreaView style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <TouchableOpacity 
                  onPress={() => setShowVendorModal(false)}
                  style={styles.closeButton}
                >
                  <MaterialIcons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>Become a Vendor</Text>
                <View style={{ width: 24 }} />
              </View>

              <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
                <View style={styles.modalDescription}>
                  <MaterialCommunityIcons name="store-plus" size={48} color="#10B981" />
                  <Text style={styles.modalDescriptionTitle}>Join Our Vendor Network</Text>
                  <Text style={styles.modalDescriptionText}>
                    Upload the required documents to complete your vendor application and start selling your products.
                  </Text>
                </View>

                {/* Image Upload Sections */}
                <View style={styles.uploadSection}>
                  <Text style={styles.uploadSectionTitle}>Required Documents</Text>
                  
                  {/* National ID */}
                  <View style={styles.uploadItem}>
                    <View style={styles.uploadItemHeader}>
                      <MaterialCommunityIcons name="card-account-details" size={20} color="#10B981" />
                      <Text style={styles.uploadItemTitle}>National ID</Text>
                      <Text style={styles.requiredText}>*Required</Text>
                    </View>
                    <TouchableOpacity 
                      style={[styles.uploadButton, uploadedImages.nationalId && styles.uploadButtonSuccess]}
                      onPress={() => pickImage('nationalId')}
                    >
                      {uploadedImages.nationalId ? (
                        <View style={styles.uploadSuccess}>
                          <Image source={{ uri: uploadedImages.nationalId.uri }} style={styles.uploadedImagePreview} />
                          <View style={styles.uploadSuccessText}>
                            <MaterialIcons name="check-circle" size={16} color="#10B981" />
                            <Text style={styles.uploadedText}>National ID Uploaded</Text>
                          </View>
                        </View>
                      ) : (
                        <View style={styles.uploadContent}>
                          <MaterialCommunityIcons name="cloud-upload" size={24} color="#6B7280" />
                          <Text style={styles.uploadText}>Upload National ID</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>

                  {/* Passport Photo */}
                  <View style={styles.uploadItem}>
                    <View style={styles.uploadItemHeader}>
                      <MaterialCommunityIcons name="account-circle" size={20} color="#10B981" />
                      <Text style={styles.uploadItemTitle}>Passport Photo</Text>
                      <Text style={styles.requiredText}>*Required</Text>
                    </View>
                    <TouchableOpacity 
                      style={[styles.uploadButton, uploadedImages.passport && styles.uploadButtonSuccess]}
                      onPress={() => pickImage('passport')}
                    >
                      {uploadedImages.passport ? (
                        <View style={styles.uploadSuccess}>
                          <Image source={{ uri: uploadedImages.passport.uri }} style={styles.uploadedImagePreview} />
                          <View style={styles.uploadSuccessText}>
                            <MaterialIcons name="check-circle" size={16} color="#10B981" />
                            <Text style={styles.uploadedText}>Passport Photo Uploaded</Text>
                          </View>
                        </View>
                      ) : (
                        <View style={styles.uploadContent}>
                          <MaterialCommunityIcons name="cloud-upload" size={24} color="#6B7280" />
                          <Text style={styles.uploadText}>Upload Passport Photo</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>

                  {/* Business License */}
                  <View style={styles.uploadItem}>
                    <View style={styles.uploadItemHeader}>
                      <MaterialCommunityIcons name="certificate" size={20} color="#10B981" />
                      <Text style={styles.uploadItemTitle}>Business License</Text>
                      <Text style={styles.requiredText}>*Required</Text>
                    </View>
                    <TouchableOpacity 
                      style={[styles.uploadButton, uploadedImages.businessLicense && styles.uploadButtonSuccess]}
                      onPress={() => pickImage('businessLicense')}
                    >
                      {uploadedImages.businessLicense ? (
                        <View style={styles.uploadSuccess}>
                          <Image source={{ uri: uploadedImages.businessLicense.uri }} style={styles.uploadedImagePreview} />
                          <View style={styles.uploadSuccessText}>
                            <MaterialIcons name="check-circle" size={16} color="#10B981" />
                            <Text style={styles.uploadedText}>Business License Uploaded</Text>
                          </View>
                        </View>
                      ) : (
                        <View style={styles.uploadContent}>
                          <MaterialCommunityIcons name="cloud-upload" size={24} color="#6B7280" />
                          <Text style={styles.uploadText}>Upload Business License</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Submit Button */}
                <TouchableOpacity 
                  style={[
                    styles.submitButton,
                    (!uploadedImages.nationalId || !uploadedImages.passport || !uploadedImages.businessLicense) && styles.submitButtonDisabled
                  ]}
                  onPress={submitVendorApplication}
                  disabled={uploading || !uploadedImages.nationalId || !uploadedImages.passport || !uploadedImages.businessLicense}
                >
                  {uploading ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="send" size={20} color="white" />
                      <Text style={styles.submitButtonText}>Submit Application</Text>
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.modalFooter}>
                  <Text style={styles.footerText}>
                    Your application will be reviewed within 2-3 business days. You'll receive an email notification once approved.
                  </Text>
                </View>
              </ScrollView>
            </SafeAreaView>
          </Modal>

          {/* Settings & Support */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="dots-horizontal" size={20} color="#10B981" />
              <Text style={styles.sectionTitle}>More</Text>
            </View>
            
            <View style={styles.menuContainer}>
              <MenuItem
                icon={MaterialCommunityIcons}
                iconName="heart-outline"
                title="My Wishlist"
                onPress={() => navigation.navigate('Wishlist')}
                iconColor="#E91E63"
                badge={user.wishlist?.length > 0 ? user.wishlist.length.toString() : null}
              />
              <MenuItem
                icon={MaterialCommunityIcons}
                iconName="help-circle-outline"
                title="Help & Support"
                onPress={() => navigation.navigate('HelpSupport')}
                iconColor="#3B82F6"
              />
              <MenuItem
                icon={MaterialCommunityIcons}
                iconName="file-document-outline"
                title="Terms & Conditions"
                onPress={() => navigation.navigate('TermsConditions')}
                iconColor="#6B7280"
              />
              <MenuItem
                icon={MaterialCommunityIcons}
                iconName="logout"
                title="Logout"
                onPress={handleLogout}
                isLogout={true}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  initialsContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  initialsText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#065F46',
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#22C55E',
    borderWidth: 3,
    borderColor: 'white',
  },
  userName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
    textAlign: 'center',
  },
  userEmail: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 12,
  },
  roleBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 20,
  },
  pendingBadge: {
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.4)',
  },
  vendorBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.4)',
  },
  roleBadgeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  pendingBadgeText: {
    color: '#FEF3C7',
    fontSize: 14,
    fontWeight: '600',
  },
  vendorBadgeText: {
    color: '#D1FAE5',
    fontSize: 14,
    fontWeight: '600',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  editButtonText: {
    color: '#10B981',
    fontWeight: '600',
    marginLeft: 6,
    fontSize: 16,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginLeft: 8,
  },
  infoContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  menuContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  disabledMenuItem: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  logoutIconContainer: {
    backgroundColor: '#FEF2F2',
  },
  disabledIconContainer: {
    backgroundColor: '#F3F4F6',
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  logoutText: {
    color: '#EF4444',
  },
  disabledMenuText: {
    color: '#9CA3AF',
  },
  badgeContainer: {
    backgroundColor: '#EF4444',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  pendingContainer: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FCD34D',
    marginBottom: 16,
    alignItems: 'center',
  },
  pendingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#92400E',
    marginTop: 12,
    marginBottom: 8,
  },
  pendingText: {
    fontSize: 14,
    color: '#92400E',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 20,
  },
  pendingSubtext: {
    fontSize: 12,
    color: '#A16207',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  becomeVendorContainer: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  becomeVendorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#065F46',
    marginTop: 12,
    marginBottom: 8,
  },
  becomeVendorText: {
    fontSize: 14,
    color: '#047857',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  applyVendorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  applyVendorButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
    fontSize: 16,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  modalDescription: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: 'white',
    marginVertical: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  modalDescriptionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  modalDescriptionText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  uploadSection: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  uploadSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
  },
  uploadItem: {
    marginBottom: 20,
  },
  uploadItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  requiredText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '500',
  },
  uploadButton: {
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  uploadButtonSuccess: {
    borderColor: '#10B981',
    borderStyle: 'solid',
    backgroundColor: '#F0FDF4',
  },
  uploadContent: {
    alignItems: 'center',
  },
  uploadText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
    fontWeight: '500',
  },
  uploadSuccess: {
    alignItems: 'center',
    width: '100%',
  },
  uploadedImagePreview: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginBottom: 12,
  },
  uploadSuccessText: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadedText: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
    marginLeft: 6,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  submitButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  modalFooter: {
    padding: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    marginBottom: 20,
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default Profile;