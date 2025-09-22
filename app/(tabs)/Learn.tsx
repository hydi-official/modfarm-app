import React, { useState, useEffect } from 'react';
import { 
  Text, 
  View, 
  SafeAreaView, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Image, 
  ActivityIndicator, 
  Alert,
  StyleSheet,
  Platform,
  StatusBar,
  Dimensions,
  Linking
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const Learn = () => {
  // Navigation
  const navigation = useNavigation();

  // State Management
  const [activeSection, setActiveSection] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);

  // Screen Configuration
  const { width, height } = Dimensions.get('window');
  const isSmallDevice = width < 375;
  
  // YouTube API Configuration
  const YOUTUBE_API_KEY = 'AIzaSyA36IPxywh8TZXECaCJ-VWqBpGZ7bitwUI';
  const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3/search';

  // Farm Categories Data
  const farmCategories = [
    {
      id: 'crop_production',
      title: '🌾 Crop Production',
      description: 'Modern techniques for growing staple crops like maize, rice, cassava, yam, and plantain in Ghana',
      searchTerms: 'Ghana crop production modern farming maize rice cassava yam plantain'
    },
    {
      id: 'irrigation_systems',
      title: '💧 Irrigation Systems',
      description: 'Water management and irrigation techniques suitable for Ghana\'s climate and terrain',
      searchTerms: 'Ghana irrigation systems drip irrigation farming water management Africa'
    },
    {
      id: 'livestock_farming',
      title: '🐄 Livestock & Poultry',
      description: 'Modern animal husbandry, cattle, goats, sheep, and poultry farming in West Africa',
      searchTerms: 'Ghana livestock farming poultry cattle goats sheep West Africa'
    },
    {
      id: 'sustainable_farming',
      title: '♻️ Sustainable Farming',
      description: 'Eco-friendly farming practices, organic methods, and soil conservation',
      searchTerms: 'sustainable farming Ghana organic agriculture soil conservation Africa'
    },
    {
      id: 'greenhouse_farming',
      title: '🏠 Greenhouse & Protected Cultivation',
      description: 'Controlled environment agriculture and greenhouse farming techniques',
      searchTerms: 'greenhouse farming protected cultivation Ghana Africa controlled environment'
    },
    {
      id: 'aquaculture',
      title: '🐟 Fish Farming (Aquaculture)',
      description: 'Fish farming techniques including tilapia, catfish, and pond management',
      searchTerms: 'Ghana fish farming aquaculture tilapia catfish pond management'
    },
    {
      id: 'agribusiness',
      title: '💼 Agribusiness & Marketing',
      description: 'Farm business management, marketing strategies, and value addition',
      searchTerms: 'Ghana agribusiness farm marketing agricultural business value addition'
    },
    {
      id: 'mechanization',
      title: '🚜 Farm Mechanization',
      description: 'Agricultural machinery, tractors, and mechanized farming for increased productivity',
      searchTerms: 'Ghana farm mechanization agricultural machinery tractors farming equipment'
    },
    {
      id: 'pest_management',
      title: '🦗 Pest & Disease Management',
      description: 'Integrated pest management, disease control, and crop protection strategies for tropical crops',
      searchTerms: 'Ghana pest management disease control crop protection integrated pest management IPM'
    }
  ];

  // Styles
  const styles = StyleSheet.create({
    // Main Container Styles
    safeArea: {
      flex: 1,
      backgroundColor: '#f8fafc',
      paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0
    },
    container: {
      flex: 1,
      padding: isSmallDevice ? 12 : 16
    },

    // Header Styles
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#e2e8f0',
      backgroundColor: '#fff'
    },
    backButton: {
      marginRight: 16,
      padding: 8
    },
    backButtonText: {
      color: '#16a34a',
      fontSize: isSmallDevice ? 16 : 18,
      fontWeight: '600'
    },
    headerTitle: {
      fontSize: isSmallDevice ? 18 : 20,
      fontWeight: '600',
      color: '#1e293b',
      flex: 1
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center'
    },
    chatbotButton: {
      backgroundColor: '#3b82f6',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      flexDirection: 'row',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 3
    },
    chatbotButtonText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: '600',
      marginLeft: 4
    },

    // Title Styles
    mainTitle: {
      fontSize: isSmallDevice ? 26 : 32,
      fontWeight: 'bold',
      color: '#16a34a',
      marginBottom: isSmallDevice ? 20 : 28,
      textAlign: 'center'
    },
    subtitle: {
      fontSize: isSmallDevice ? 14 : 16,
      color: '#64748b',
      textAlign: 'center',
      marginBottom: isSmallDevice ? 24 : 32,
      paddingHorizontal: 20
    },
    sectionTitle: {
      fontSize: isSmallDevice ? 20 : 24,
      fontWeight: 'bold',
      color: '#16a34a',
      marginBottom: isSmallDevice ? 16 : 20
    },

    // AI Assistant Button Styles
    aiAssistantSection: {
      backgroundColor: '#16a34a',
      padding: isSmallDevice ? 16 : 20,
      marginBottom: isSmallDevice ? 20 : 24,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: '#dbeafe',
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3
    },
    aiAssistantTitle: {
      fontSize: isSmallDevice ? 18 : 20,
      fontWeight: 'bold',
      color: '#fff',
      marginBottom: 8,
      textAlign: 'center'
    },
    aiAssistantSubtitle: {
      fontSize: isSmallDevice ? 12 : 14,
      color: '#fff',
      textAlign: 'center',
      marginBottom: 16,
      lineHeight: 18
    },
    aiChatButton: {
      backgroundColor: '#fff',
      paddingVertical: isSmallDevice ? 14 : 16,
      paddingHorizontal: isSmallDevice ? 20 : 24,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
      elevation: 6
    },
    aiChatButtonText: {
      color: '#16a34a',
      fontSize: isSmallDevice ? 16 : 18,
      fontWeight: 'bold',
      marginLeft: 8
    },

    // Floating Chatbot Button (for video list view)
    floatingChatButton: {
      position: 'absolute',
      bottom: 20,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: '#3b82f6',
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
      elevation: 8
    },
    floatingChatButtonText: {
      color: '#fff',
      fontSize: 24
    },

    // Search Styles
    searchContainer: {
      flexDirection: 'row',
      marginBottom: isSmallDevice ? 16 : 20,
      gap: 12
    },
    searchInput: {
      flex: 1,
      borderWidth: 1,
      borderColor: '#cbd5e1',
      borderRadius: 12,
      paddingHorizontal: isSmallDevice ? 12 : 16,
      paddingVertical: isSmallDevice ? 12 : 14,
      backgroundColor: '#fff',
      fontSize: isSmallDevice ? 14 : 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2
    },
    searchButton: {
      backgroundColor: '#16a34a',
      paddingHorizontal: isSmallDevice ? 16 : 20,
      paddingVertical: isSmallDevice ? 12 : 14,
      borderRadius: 12,
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 3
    },
    searchButtonText: {
      color: '#fff',
      fontWeight: '600',
      fontSize: isSmallDevice ? 14 : 16
    },

    // Loading Styles
    loadingContainer: {
      alignItems: 'center',
      paddingVertical: isSmallDevice ? 20 : 24
    },
    loadingText: {
      color: '#64748b',
      marginTop: 12,
      fontSize: isSmallDevice ? 14 : 16
    },

    // Video Card Styles
    videoCard: {
      backgroundColor: '#fff',
      marginBottom: isSmallDevice ? 12 : 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#e2e8f0',
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3
    },
    videoThumbnail: {
      width: '100%',
      height: isSmallDevice ? 180 : 200,
      backgroundColor: '#f1f5f9'
    },
    videoInfo: {
      padding: isSmallDevice ? 12 : 16
    },
    videoTitle: {
      fontSize: isSmallDevice ? 16 : 18,
      fontWeight: '600',
      color: '#1e293b',
      marginBottom: 8,
      lineHeight: isSmallDevice ? 22 : 24
    },
    videoChannel: {
      fontSize: isSmallDevice ? 12 : 14,
      color: '#16a34a',
      marginBottom: 4,
      fontWeight: '500'
    },
    videoDescription: {
      fontSize: isSmallDevice ? 12 : 14,
      color: '#64748b',
      lineHeight: isSmallDevice ? 16 : 18
    },

    // Category Card Styles
    categoriesRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      marginHorizontal: -6
    },
    categoryCard: {
      backgroundColor: '#fff',
      width: '31%',
      padding: isSmallDevice ? 12 : 16,
      marginBottom: isSmallDevice ? 12 : 16,
      marginHorizontal: '1%',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#e2e8f0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
      alignItems: 'center',
      minHeight: isSmallDevice ? 120 : 140
    },
    categoryIcon: {
      fontSize: isSmallDevice ? 24 : 28,
      textAlign: 'center',
      marginBottom: 8
    },
    categoryTitle: {
      fontSize: isSmallDevice ? 12 : 14,
      fontWeight: 'bold',
      color: '#1e293b',
      marginBottom: 6,
      textAlign: 'center',
      lineHeight: isSmallDevice ? 16 : 18
    },
    categoryDescription: {
      fontSize: isSmallDevice ? 8 : 10,
      color: '#475569',
      textAlign: 'center',
      lineHeight: isSmallDevice ? 12 : 14,
      paddingHorizontal: 2
    },

    // Button Styles
    watchButton: {
      backgroundColor: '#dc2626',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      marginTop: 8,
      alignSelf: 'flex-start'
    },
    watchButtonText: {
      color: '#fff',
      fontWeight: '600',
      fontSize: 14
    },
    backToListButton: {
      backgroundColor: '#f1f5f9',
      paddingHorizontal: isSmallDevice ? 12 : 16,
      paddingVertical: isSmallDevice ? 10 : 12,
      borderRadius: 8,
      marginBottom: isSmallDevice ? 12 : 16,
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: '#cbd5e1',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2
    },
    backToListText: {
      color: '#475569',
      fontSize: isSmallDevice ? 14 : 16,
      fontWeight: '600'
    },

    // Info Box Styles
    infoBox: {
      backgroundColor: '#ecfdf5',
      padding: isSmallDevice ? 16 : 20,
      marginTop: isSmallDevice ? 16 : 20,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#bbf7d0'
    },
    infoTitle: {
      fontSize: isSmallDevice ? 16 : 18,
      fontWeight: 'bold',
      color: '#065f46',
      marginBottom: 8
    },
    infoText: {
      fontSize: isSmallDevice ? 12 : 14,
      color: '#065f46',
      lineHeight: isSmallDevice ? 18 : 20
    },

    // Misc Styles
    emptyText: {
      color: '#64748b',
      textAlign: 'center',
      paddingVertical: isSmallDevice ? 32 : 40,
      fontSize: isSmallDevice ? 14 : 16
    },
    errorText: {
      color: '#dc2626',
      textAlign: 'center',
      paddingVertical: 20,
      fontSize: 14
    }
  });

  // API Functions
  const searchVideos = async (query, maxResults = 20) => {
    if (!query.trim()) {
      Alert.alert('Search Error', 'Please enter a search term');
      return;
    }

    setLoading(true);
    setVideos([]);

    try {
      const response = await fetch(
        `${YOUTUBE_API_URL}?part=snippet&type=video&q=${encodeURIComponent(query)}&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}&regionCode=GH&relevanceLanguage=en&videoDefinition=any&videoDuration=medium&order=relevance&publishedAfter=2020-01-01T00:00:00Z`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.items && data.items.length > 0) {
        const formattedVideos = data.items.map(item => ({
          id: item.id.videoId,
          title: item.snippet.title,
          description: item.snippet.description,
          channelTitle: item.snippet.channelTitle,
          publishTime: item.snippet.publishTime,
          thumbnailUrl: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
          videoUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`
        }));

        setVideos(formattedVideos);
      } else {
        setVideos([]);
        Alert.alert('No Results', 'No videos found for this search term. Try different keywords.');
      }

    } catch (error) {
      console.error('YouTube API Error:', error);
      Alert.alert(
        'Search Error', 
        'Unable to fetch videos. Please check your internet connection and try again.'
      );
      setVideos([]);
    }

    setLoading(false);
  };

  // Helper Functions
  const loadCategoryVideos = (category) => {
    setActiveSection(category.id);
    searchVideos(category.searchTerms, 25);
  };

  const watchVideo = async (videoUrl) => {
    try {
      const supported = await Linking.canOpenURL(videoUrl);
      if (supported) {
        await Linking.openURL(videoUrl);
      } else {
        Alert.alert('Error', 'Cannot open video. Please install YouTube app or check your browser.');
      }
    } catch (error) {
      console.error('Error opening video:', error);
      Alert.alert('Error', 'Failed to open video.');
    }
  };

  const formatPublishTime = (publishTime) => {
    const date = new Date(publishTime);
    return date.toLocaleDateString();
  };

  const getCurrentCategoryTitle = () => {
    const category = farmCategories.find(cat => cat.id === activeSection);
    return category ? category.title.substring(2) : 'Videos';
  };

  // Navigation to Chatbot
  const navigateToChatbot = () => {
    navigation.navigate('DmoFarmChatbot');
  };

  // Render Functions
  const renderVideoList = () => (
    <View style={styles.container}>
      {/* Back to Categories Button */}
      <TouchableOpacity
        onPress={() => {
          setActiveSection(null);
          setVideos([]);
          setSearchQuery('');
        }}
        style={styles.backToListButton}
      >
        <Text style={styles.backToListText}>← Back to Categories</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>
        {getCurrentCategoryTitle()} Videos
      </Text>

      {/* Search Section */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search for specific farming topics..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => searchVideos(searchQuery)}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          onPress={() => searchVideos(searchQuery)}
          style={styles.searchButton}
          disabled={loading}
        >
          <Text style={styles.searchButtonText}>
            {loading ? '...' : 'Search'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Loading Indicator */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={styles.loadingText}>Loading farming videos...</Text>
        </View>
      )}

      {/* Video Results */}
      <ScrollView showsVerticalScrollIndicator={false} style={{ paddingBottom: 80 }}>
        {videos.length > 0 ? (
          <>
            <Text style={[styles.videoDescription, { 
              marginBottom: 16, 
              textAlign: 'center', 
              color: '#16a34a', 
              fontWeight: '500' 
            }]}>
              Found {videos.length} videos • Tap any video to watch on YouTube
            </Text>

            {videos.map((video) => (
              <TouchableOpacity
                key={video.id}
                style={styles.videoCard}
                onPress={() => watchVideo(video.videoUrl)}
              >
                <View style={{ position: 'relative' }}>
                  <Image
                    source={{ uri: video.thumbnailUrl }}
                    style={styles.videoThumbnail}
                    resizeMode="cover"
                  />
                </View>
                
                <View style={styles.videoInfo}>
                  <Text style={styles.videoTitle} numberOfLines={2}>
                    {video.title}
                  </Text>
                  
                  <Text style={styles.videoChannel}>
                    {video.channelTitle} • {formatPublishTime(video.publishTime)}
                  </Text>
                  
                  <Text style={styles.videoDescription} numberOfLines={3}>
                    {video.description}
                  </Text>
                  
                  <TouchableOpacity
                    style={styles.watchButton}
                    onPress={() => watchVideo(video.videoUrl)}
                  >
                    <Text style={styles.watchButtonText}>▶ Watch on YouTube</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </>
        ) : !loading && (
          <Text style={styles.emptyText}>
            {searchQuery 
              ? 'No videos found. Try different search terms.' 
              : 'Use the search above or go back to browse categories.'
            }
          </Text>
        )}
      </ScrollView>

      {/* Floating Chatbot Button */}
      <TouchableOpacity 
        style={styles.floatingChatButton}
        onPress={navigateToChatbot}
      >
        <Text style={styles.floatingChatButtonText}>🤖</Text>
      </TouchableOpacity>
    </View>
  );

  const renderMainMenu = () => (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <Text style={styles.mainTitle}>🌾 Modern Farm Systems</Text>
      <Text style={styles.subtitle}>
        Learn modern farming techniques and best practices for Ghanaian agriculture through video tutorials
      </Text>

      {/* AI Assistant Section */}
      <View style={styles.aiAssistantSection}>
        <Text style={styles.aiAssistantTitle}>🤖 AI Farming Assistant</Text>
        <Text style={styles.aiAssistantSubtitle}>
          Get instant answers to your farming questions! Ask about crops, pests, soil, weather, and more.
        </Text>
        <TouchableOpacity 
          style={styles.aiChatButton}
          onPress={navigateToChatbot}
        >
          <Text style={styles.aiChatButtonText}>💬 Chat with ModFarm Bot</Text>
        </TouchableOpacity>
      </View>

      {/* Category Cards */}
      <View style={styles.categoriesRow}>
        {farmCategories.map((category) => (
          <TouchableOpacity
            key={category.id}
            onPress={() => loadCategoryVideos(category)}
            style={styles.categoryCard}
          >
            <Text style={styles.categoryIcon}>
              {category.title.split(' ')[0]}
            </Text>
            
            <Text style={styles.categoryTitle} numberOfLines={2}>
              {category.title.substring(2)}
            </Text>
            
            <Text style={styles.categoryDescription} numberOfLines={4}>
              {category.description}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Info Boxes */}
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>📺 About This App</Text>
        <Text style={styles.infoText}>
          This app provides access to educational farming videos specifically curated for Ghanaian farmers. 
          Learn modern techniques, sustainable practices, and improve your agricultural productivity through 
          expert video tutorials and demonstrations.
        </Text>
      </View>

      <View style={[styles.infoBox, { backgroundColor: '#fef3c7', borderColor: '#fde68a' }]}>
        <Text style={[styles.infoTitle, { color: '#92400e' }]}>💡 Tips for Best Learning</Text>
        <Text style={[styles.infoText, { color: '#92400e' }]}>
          • Watch videos with good internet connection for best quality{'\n'}
          • Take notes of important techniques{'\n'}
          • Practice what you learn on a small scale first{'\n'}
          • Share knowledge with fellow farmers in your community{'\n'}
          • Use the AI chatbot for quick questions and clarifications
        </Text>
      </View>
    </ScrollView>
  );

  // Main Render Logic
  if (activeSection) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              setActiveSection(null);
              setVideos([]);
              setSearchQuery('');
            }}
            style={styles.backButton}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>
            {getCurrentCategoryTitle()}
          </Text>

          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={styles.chatbotButton}
              onPress={navigateToChatbot}
            >
              <Text style={styles.chatbotButtonText}>🤖 AI Chat</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {renderVideoList()}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {renderMainMenu()}
    </SafeAreaView>
  );
};

export default Learn;