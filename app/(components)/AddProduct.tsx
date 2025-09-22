import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../RootLayout';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Picker } from '@react-native-picker/picker';

type AddProductScreenNavigationProp = StackNavigationProp<RootStackParamList, 'AddProduct'>;

const { width } = Dimensions.get('window');

interface Category {
  _id: string;
  name: string;
  description?: string;
  quantityType?: string;
  isFeatured?: boolean;
}

interface SubCategory {
  _id: string;
  name: string;
  description?: string;
  categoryId: string;
}

const AddProductScreen = () => {
  const navigation = useNavigation<AddProductScreenNavigationProp>();
  
  // Form state
  const [productData, setProductData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category: '',
    subCategory: '',
  });
  
  const [selectedImages, setSelectedImages] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [filteredSubCategories, setFilteredSubCategories] = useState<SubCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingCategories, setFetchingCategories] = useState(true);

  // Get auth token with improved error handling
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('ACCESS_TOKEN');
      console.log('Token retrieved:', token ? 'Token exists' : 'No token found');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      Alert.alert('Storage Error', 'Could not access stored credentials. Please login again.');
      return null;
    }
  };

  // Fetch categories and subcategories with improved API handling
  const fetchCategoriesAndSubCategories = async () => {
    try {
      setFetchingCategories(true);
      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      // Use the correct production endpoint
      const baseURL = 'https://modfarm-backend.onrender.com/api';
      
      // Fetch categories with subcategories (based on your JSON structure)
      const categoriesResponse = await fetch(`${baseURL}/categories`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      console.log('Categories response status:', categoriesResponse.status);
      
      if (!categoriesResponse.ok) {
        const errorText = await categoriesResponse.text();
        console.error('Categories response error:', errorText);
        throw new Error(`HTTP ${categoriesResponse.status}: Failed to fetch categories`);
      }

      const categoriesResult = await categoriesResponse.json();
      console.log('Categories result:', categoriesResult);
      
      if (categoriesResult.success && categoriesResult.data) {
        // Extract categories
        const categoriesData = categoriesResult.data.map((category: any) => ({
          _id: category._id,
          name: category.name,
          description: category.description,
          quantityType: category.quantityType,
          isFeatured: category.isFeatured
        }));
        
        setCategories(categoriesData);

        // Extract all subcategories from all categories
        const allSubCategories: SubCategory[] = [];
        categoriesResult.data.forEach((category: any) => {
          if (category.subCategories && category.subCategories.length > 0) {
            category.subCategories.forEach((subCat: any) => {
              allSubCategories.push({
                _id: subCat._id,
                name: subCat.name,
                description: subCat.description,
                categoryId: category._id // Add the parent category ID
              });
            });
          }
        });
        
        setSubCategories(allSubCategories);
        console.log('Categories loaded:', categoriesData.length);
        console.log('SubCategories loaded:', allSubCategories.length);
      } else {
        throw new Error(categoriesResult.message || 'Failed to load categories');
      }
        
    } catch (error) {
      console.error('Error fetching categories:', error);
      
      let errorMessage = 'Failed to load categories. Please try again.';
      
      if (error instanceof Error) {
        if (error.message.includes('Network request failed')) {
          errorMessage = 'Network error. Please check your internet connection and try again.';
        } else if (error.message.includes('HTTP 401') || error.message.includes('Unauthorized')) {
          errorMessage = 'Session expired. Please login again.';
          navigation.navigate('Login');
          return;
        } else if (error.message.includes('SyntaxError') || error.message.includes('JSON Parse')) {
          errorMessage = 'Invalid server response. Please contact support if this persists.';
        }
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setFetchingCategories(false);
    }
  };

  useEffect(() => {
    fetchCategoriesAndSubCategories();
  }, []);

  // Filter subcategories when category changes
  useEffect(() => {
    if (productData.category) {
      const filtered = subCategories.filter(sub => sub.categoryId === productData.category);
      setFilteredSubCategories(filtered);
      // Reset subcategory if current selection is not valid for new category
      if (productData.subCategory && !filtered.find(sub => sub._id === productData.subCategory)) {
        setProductData(prev => ({ ...prev, subCategory: '' }));
      }
    } else {
      setFilteredSubCategories([]);
      setProductData(prev => ({ ...prev, subCategory: '' }));
    }
  }, [productData.category, subCategories]);

  // Handle image selection with validation
  const pickImages = async () => {
    try {
      if (selectedImages.length >= 5) {
        Alert.alert('Limit Reached', 'You can only upload a maximum of 5 images.');
        return;
      }

      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Permission to access camera roll is required!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        allowsEditing: false,
        aspect: [4, 3],
        quality: 0.7, // Reduced quality to prevent large file sizes
        base64: false,
      });

      if (!result.canceled && result.assets) {
        // Filter out large images (> 5MB)
        const validImages: any[] = [];
        const invalidImages: any[] = [];
        
        for (const asset of result.assets.slice(0, 5 - selectedImages.length)) {
          if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
            invalidImages.push(asset);
          } else {
            validImages.push(asset);
          }
        }
        
        if (invalidImages.length > 0) {
          Alert.alert(
            'File Size Warning', 
            `${invalidImages.length} image(s) were too large (>5MB) and skipped. Please compress images before uploading.`
          );
        }
        
        setSelectedImages(prev => [...prev, ...validImages]);
      }
    } catch (error) {
      console.error('Error picking images:', error);
      Alert.alert('Error', 'Failed to pick images. Please try again.');
    }
  };

  // Remove image
  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  // Validate form
  const validateForm = () => {
    const { name, description, price, stock, category, subCategory } = productData;
    
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Product name is required.');
      return false;
    }
    
    if (!description.trim()) {
      Alert.alert('Validation Error', 'Product description is required.');
      return false;
    }
    
    if (!price.trim() || isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid price.');
      return false;
    }
    
    if (!stock.trim() || isNaN(parseInt(stock)) || parseInt(stock) < 0) {
      Alert.alert('Validation Error', 'Please enter a valid stock quantity.');
      return false;
    }
    
    if (!category) {
      Alert.alert('Validation Error', 'Please select a category.');
      return false;
    }
    
    if (!subCategory) {
      Alert.alert('Validation Error', 'Please select a subcategory.');
      return false;
    }
    
    if (selectedImages.length === 0) {
      Alert.alert('Validation Error', 'Please add at least one product image.');
      return false;
    }
    
    return true;
  };

  // Submit product with improved error handling
  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      const token = await getAuthToken();
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      // Prepare form data
      const formData = new FormData();
      formData.append('name', productData.name.trim());
      formData.append('description', productData.description.trim());
      formData.append('price', productData.price.trim());
      formData.append('category', productData.category);
      formData.append('subCategory', productData.subCategory);
      formData.append('stock', productData.stock.trim());

      // Add images with proper file extension detection
      selectedImages.forEach((image, index) => {
        const fileExtension = image.uri.split('.').pop() || 'jpg';
        const fileName = image.fileName || `product_image_${index + 1}.${fileExtension}`;
        const mimeType = image.mimeType || `image/${fileExtension}`;
        
        formData.append('images', {
          uri: image.uri,
          type: mimeType,
          name: fileName,
        } as any);
      });

      console.log('Submitting product with data:', {
        name: productData.name,
        price: productData.price,
        stock: productData.stock,
        category: productData.category,
        subCategory: productData.subCategory,
        imageCount: selectedImages.length
      });

      const response = await fetch('https://modfarm-backend.onrender.com/api/products', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          // Don't set Content-Type for FormData - let the browser set it with boundary
        },
        body: formData,
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error:', errorText);
        
        // Try to parse as JSON if possible, otherwise use raw text
        let errorMessage = 'Failed to add product.';
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.message || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        
        throw new Error(`HTTP ${response.status}: ${errorMessage}`);
      }

      const result = await response.json();
      console.log('Success result:', result);

      if (result.success) {
        // Reset form
        setProductData({
          name: '',
          description: '',
          price: '',
          stock: '',
          category: '',
          subCategory: '',
        });
        setSelectedImages([]);
        
        Alert.alert(
          'Success',
          'Product added successfully!',
          [
            {
              text: 'Add Another Product',
              style: 'default',
              onPress: () => {
                // Stay on current screen to add another product
              }
            },
            {
              text: 'View My Products',
              style: 'default',
              onPress: () => {
                navigation.navigate('VendorProducts');
              }
            }
          ]
        );
      } else {
        throw new Error(result.message || 'Failed to add product');
      }
    } catch (error) {
      console.error('Error adding product:', error);
      
      let errorMessage = 'Failed to add product. Please try again.';
      
      if (error instanceof Error) {
        if (error.message.includes('Network request failed')) {
          errorMessage = 'Network error. Please check your internet connection and try again.';
        } else if (error.message.includes('413') || error.message.includes('too large')) {
          errorMessage = 'Images are too large. Please upload smaller images (less than 5MB each).';
        } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
          errorMessage = 'Session expired. Please login again.';
          navigation.navigate('Login');
          return;
        } else if (error.message.includes('400') || error.message.includes('validation')) {
          errorMessage = 'Please check all fields and try again. Make sure all required fields are filled correctly.';
        } else if (error.message.includes('500')) {
          errorMessage = 'Server error. Please try again later or contact support.';
        }
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#10B981', '#059669']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add New Product</Text>
          <View style={{ width: 24 }} />
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {fetchingCategories ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#10B981" />
            <Text style={styles.loadingText}>Loading categories...</Text>
          </View>
        ) : (
          <>
            {/* Product Information */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Product Information</Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Product Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter product name"
                  value={productData.name}
                  onChangeText={(text) => setProductData(prev => ({ ...prev, name: text }))}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Description *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter product description"
                  value={productData.description}
                  onChangeText={(text) => setProductData(prev => ({ ...prev, description: text }))}
                  placeholderTextColor="#9CA3AF"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.row}>
                <View style={[styles.inputContainer, styles.halfWidth]}>
                  <Text style={styles.label}>Price (GH₵) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0.00"
                    value={productData.price}
                    onChangeText={(text) => setProductData(prev => ({ ...prev, price: text }))}
                    placeholderTextColor="#9CA3AF"
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={[styles.inputContainer, styles.halfWidth]}>
                  <Text style={styles.label}>Stock Quantity *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    value={productData.stock}
                    onChangeText={(text) => setProductData(prev => ({ ...prev, stock: text }))}
                    placeholderTextColor="#9CA3AF"
                    keyboardType="number-pad"
                  />
                </View>
              </View>
            </View>

            {/* Category Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Category</Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Category *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={productData.category}
                    style={styles.picker}
                    onValueChange={(itemValue) =>
                      setProductData(prev => ({ ...prev, category: itemValue }))
                    }
                  >
                    <Picker.Item label="Select a category" value="" />
                    {categories.map((category) => (
                      <Picker.Item
                        key={category._id}
                        label={category.name}
                        value={category._id}
                      />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Subcategory *</Text>
                <View style={[styles.pickerContainer, !productData.category && styles.disabledPicker]}>
                  <Picker
                    selectedValue={productData.subCategory}
                    style={styles.picker}
                    onValueChange={(itemValue) =>
                      setProductData(prev => ({ ...prev, subCategory: itemValue }))
                    }
                    enabled={!!productData.category}
                  >
                    <Picker.Item label="Select a subcategory" value="" />
                    {filteredSubCategories.map((subCategory) => (
                      <Picker.Item
                        key={subCategory._id}
                        label={subCategory.name}
                        value={subCategory._id}
                      />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            {/* Product Images */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Product Images</Text>
                <Text style={styles.sectionSubtitle}>Maximum 5 images</Text>
              </View>

              {/* Add Images Button */}
              <TouchableOpacity 
                style={[styles.addImageButton, selectedImages.length >= 5 && styles.disabledButton]}
                onPress={pickImages}
                disabled={selectedImages.length >= 5}
              >
                <MaterialCommunityIcons 
                  name="camera-plus" 
                  size={24} 
                  color={selectedImages.length >= 5 ? "#9CA3AF" : "#10B981"} 
                />
                <Text style={[styles.addImageText, selectedImages.length >= 5 && styles.disabledText]}>
                  Add Images ({selectedImages.length}/5)
                </Text>
              </TouchableOpacity>

              {/* Selected Images */}
              {selectedImages.length > 0 && (
                <View style={styles.imagesGrid}>
                  {selectedImages.map((image, index) => (
                    <View key={index} style={styles.imageContainer}>
                      <Image source={{ uri: image.uri }} style={styles.selectedImage} />
                      <TouchableOpacity
                        style={styles.removeImageButton}
                        onPress={() => removeImage(index)}
                      >
                        <MaterialIcons name="close" size={16} color="white" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitButton, loading && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <>
                  <MaterialCommunityIcons name="plus" size={20} color="white" />
                  <Text style={styles.submitButtonText}>Add Product</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  section: {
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  disabledPicker: {
    backgroundColor: '#F3F4F6',
    opacity: 0.6,
  },
  picker: {
    height: 50,
    color: '#1F2937',
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#10B981',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 20,
    marginBottom: 16,
    backgroundColor: '#F0FDF4',
  },
  disabledButton: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F3F4F6',
  },
  addImageText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 8,
  },
  disabledText: {
    color: '#9CA3AF',
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageContainer: {
    position: 'relative',
    width: (width - 80) / 3,
    height: (width - 80) / 3,
    borderRadius: 12,
    overflow: 'hidden',
  },
  selectedImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    padding: 4,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 20,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});

export default AddProductScreen;