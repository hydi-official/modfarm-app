import React, { useState, useEffect, useRef } from 'react';
import { 
  Text, 
  View, 
  SafeAreaView, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator, 
  Alert,
  StyleSheet,
  Platform,
  StatusBar,
  Dimensions,
  KeyboardAvoidingView,
  BackHandler
} from 'react-native';

const DmoFarmChatbot = ({ navigation }) => {
  // State Management
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);

  // Refs
  const scrollViewRef = useRef();

  // Screen Configuration
  const { width, height } = Dimensions.get('window');
  const isSmallDevice = width < 375;

  // Gemini API Configuration - Updated to use Gemini 1.5 Flash
  const GEMINI_API_KEY = 'AIzaSyA36IPxywh8TZXECaCJ-VWqBpGZ7bitwUI';
  const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

  // Welcome message
  useEffect(() => {
    const welcomeMessage = {
      id: Date.now(),
      text: "Hello! I'm ModFarm Bot 🌾, your AI farming assistant. I'm here to help you with:\n\n• Crop cultivation advice\n• Pest and disease management\n• Soil health and fertilization\n• Weather-related farming tips\n• Market information\n• Sustainable farming practices\n\nWhat would you like to know about farming today?",
      isBot: true,
      timestamp: new Date().toLocaleTimeString()
    };
    setMessages([welcomeMessage]);
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, typing]);

  // Handle hardware back button on Android
  useEffect(() => {
    const backAction = () => {
      handleBackPress();
      return true; // Prevent default back action
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

    return () => backHandler.remove();
  }, []);

  // Handle back button press
  const handleBackPress = () => {
    Alert.alert(
      'Exit Chat',
      'Are you sure you want to leave the chat?',
      [
        {
          text: 'Cancel',
          onPress: () => null,
          style: 'cancel',
        },
        {
          text: 'Yes, Exit',
          onPress: () => {
            // Navigate back to previous screen
            if (navigation && navigation.goBack) {
              navigation.goBack();
            } else {
              // Fallback for testing/standalone usage
              Alert.alert('Info', 'Navigation not available - this would go back in a real app');
            }
          },
        },
      ]
    );
  };

  // Styles
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#f8fafc'
    },
    safeArea: {
      flex: 1,
      backgroundColor: '#16a34a', // Match header color for seamless look
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      paddingTop: Platform.OS === 'android' ? 28 : 20, // Increased top padding to push content down
      paddingBottom: 20, // Added bottom padding for more breathing room
      borderBottomWidth: 1,
      borderBottomColor: '#e2e8f0',
      backgroundColor: '#16a34a',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 3
    },
    backButton: {
      marginRight: 16,
      padding: 8
    },
    backButtonText: {
      color: '#fff',
      fontSize: isSmallDevice ? 16 : 18,
      fontWeight: '600'
    },
    headerTitle: {
      fontSize: isSmallDevice ? 18 : 20,
      fontWeight: 'bold',
      color: '#fff',
      flex: 1
    },
    headerSubtitle: {
      fontSize: isSmallDevice ? 12 : 14,
      color: '#dcfce7',
      marginTop: 2
    },
    contentContainer: {
      flex: 1,
      backgroundColor: '#f8fafc'
    },
    messagesContainer: {
      flex: 1,
      padding: isSmallDevice ? 12 : 16
    },
    messageWrapper: {
      marginBottom: 16,
      maxWidth: '85%'
    },
    botMessageWrapper: {
      alignSelf: 'flex-start'
    },
    userMessageWrapper: {
      alignSelf: 'flex-end'
    },
    messageContainer: {
      padding: isSmallDevice ? 12 : 16,
      borderRadius: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2
    },
    botMessage: {
      backgroundColor: '#fff',
      borderWidth: 1,
      borderColor: '#e2e8f0',
      borderBottomLeftRadius: 4
    },
    userMessage: {
      backgroundColor: '#16a34a',
      borderBottomRightRadius: 4
    },
    messageText: {
      fontSize: isSmallDevice ? 14 : 16,
      lineHeight: isSmallDevice ? 20 : 24
    },
    botMessageText: {
      color: '#1e293b'
    },
    userMessageText: {
      color: '#fff'
    },
    timestamp: {
      fontSize: 12,
      marginTop: 6,
      opacity: 0.7
    },
    botTimestamp: {
      color: '#64748b'
    },
    userTimestamp: {
      color: '#dcfce7'
    },
    typingIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      backgroundColor: '#fff',
      padding: 16,
      borderRadius: 16,
      borderBottomLeftRadius: 4,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: '#e2e8f0',
      maxWidth: '85%'
    },
    typingText: {
      color: '#64748b',
      fontSize: 14,
      marginLeft: 8
    },
    inputContainer: {
      flexDirection: 'row',
      padding: isSmallDevice ? 12 : 16,
      borderTopWidth: 1,
      borderTopColor: '#e2e8f0',
      backgroundColor: '#fff',
      alignItems: 'flex-end'
    },
    textInput: {
      flex: 1,
      borderWidth: 1,
      borderColor: '#cbd5e1',
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 12,
      marginRight: 12,
      backgroundColor: '#f8fafc',
      fontSize: isSmallDevice ? 14 : 16,
      maxHeight: 100,
      minHeight: 44
    },
    sendButton: {
      backgroundColor: '#16a34a',
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 3
    },
    sendButtonDisabled: {
      backgroundColor: '#94a3b8',
      shadowOpacity: 0
    },
    sendButtonText: {
      color: '#fff',
      fontSize: 18,
      fontWeight: 'bold'
    },
    quickActions: {
      paddingHorizontal: isSmallDevice ? 12 : 16,
      paddingVertical: 12,
      backgroundColor: '#f8fafc'
    },
    quickActionsTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#64748b',
      marginBottom: 8
    },
    quickActionsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8
    },
    quickActionButton: {
      backgroundColor: '#fff',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: '#cbd5e1',
      marginBottom: 4
    },
    quickActionText: {
      color: '#475569',
      fontSize: 13,
      fontWeight: '500'
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32
    },
    emptyStateText: {
      fontSize: 16,
      color: '#64748b',
      textAlign: 'center',
      lineHeight: 24
    }
  });

  // Quick action suggestions
  const quickActions = [
    "How to grow maize in Ghana?",
    "Best fertilizer for tomatoes",
    "Pest control for cassava",
    "When to plant yam?",
    "Organic farming tips",
    "Soil preparation guide"
  ];

  // Enhanced system prompt for farming context
  const createFarmingPrompt = (userMessage) => {
    return `You are ModFarm Bot, a specialized AI assistant for farmers in Ghana and West Africa. You provide practical, actionable farming advice.

Context: You're helping farmers with crop cultivation, livestock management, pest control, soil health, weather considerations, and sustainable farming practices relevant to tropical/sub-tropical agriculture.

Guidelines:
1. Give practical, implementable advice
2. Consider Ghana's climate, soil types, and common crops (maize, cassava, yam, plantain, cocoa, etc.)
3. Mention local practices when relevant
4. Be concise but thorough
5. Include cost-effective solutions
6. Consider both traditional and modern methods
7. Warn about safety precautions when dealing with chemicals/pesticides

User Question: ${userMessage}

Provide a helpful, practical response for a Ghanaian farmer:`;
  };

  // API call to Gemini 1.5 Flash
  const sendMessageToGemini = async (message) => {
    try {
      const prompt = createFarmingPrompt(message);
      
      const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048, // Increased for Gemini 1.5 Flash
          },
          safetySettings: [
            {
              category: "HARM_CATEGORY_HARASSMENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_HATE_SPEECH",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_DANGEROUS_CONTENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            }
          ]
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        return data.candidates[0].content.parts[0].text;
      } else {
        throw new Error('No response generated');
      }
    } catch (error) {
      console.error('Gemini API Error:', error);
      throw error;
    }
  };

  // Handle sending messages
  const sendMessage = async () => {
    if (!inputText.trim() || loading) return;

    const userMessage = {
      id: Date.now(),
      text: inputText.trim(),
      isBot: false,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setLoading(true);
    setTyping(true);

    try {
      const botResponse = await sendMessageToGemini(userMessage.text);
      
      setTyping(false);
      
      const botMessage = {
        id: Date.now() + 1,
        text: botResponse,
        isBot: true,
        timestamp: new Date().toLocaleTimeString()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      setTyping(false);
      
      const errorMessage = {
        id: Date.now() + 1,
        text: "I'm sorry, I'm having trouble connecting right now. Please check your internet connection and try again. In the meantime, you can:\n\n• Check local agricultural extension services\n• Consult with experienced farmers in your area\n• Visit agricultural supply stores for advice",
        isBot: true,
        timestamp: new Date().toLocaleTimeString()
      };

      setMessages(prev => [...prev, errorMessage]);
      Alert.alert('Connection Error', 'Unable to get response. Please check your internet connection.');
    }

    setLoading(false);
  };

  // Handle quick actions
  const handleQuickAction = (action) => {
    setInputText(action);
  };

  // Render typing indicator
  const renderTypingIndicator = () => {
    if (!typing) return null;
    
    return (
      <View style={styles.typingIndicator}>
        <ActivityIndicator size="small" color="#16a34a" />
        <Text style={styles.typingText}>ModFarm Bot is typing...</Text>
      </View>
    );
  };

  // Render message
  const renderMessage = (message) => (
    <View
      key={message.id}
      style={[
        styles.messageWrapper,
        message.isBot ? styles.botMessageWrapper : styles.userMessageWrapper
      ]}
    >
      <View
        style={[
          styles.messageContainer,
          message.isBot ? styles.botMessage : styles.userMessage
        ]}
      >
        <Text
          style={[
            styles.messageText,
            message.isBot ? styles.botMessageText : styles.userMessageText
          ]}
        >
          {message.text}
        </Text>
        <Text
          style={[
            styles.timestamp,
            message.isBot ? styles.botTimestamp : styles.userTimestamp
          ]}
        >
          {message.timestamp}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#16a34a" />
      <View style={styles.container}>
        <KeyboardAvoidingView 
          style={styles.container} 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>🤖 ModFarm Bot</Text>
            </View>
          </View>

          {/* Content Container */}
          <View style={styles.contentContainer}>
            {/* Messages */}
            <ScrollView
              ref={scrollViewRef}
              style={styles.messagesContainer}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              {messages.map(renderMessage)}
              {renderTypingIndicator()}
            </ScrollView>

            {/* Quick Actions */}
            {messages.length <= 1 && (
              <View style={styles.quickActions}>
                <Text style={styles.quickActionsTitle}>Quick Questions:</Text>
                <View style={styles.quickActionsContainer}>
                  {quickActions.map((action, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.quickActionButton}
                      onPress={() => handleQuickAction(action)}
                    >
                      <Text style={styles.quickActionText}>{action}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Input Container */}
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.textInput}
                placeholder="Ask about farming, crops, pests, soil..."
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={sendMessage}
                multiline
                textAlignVertical="top"
                editable={!loading}
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  (loading || !inputText.trim()) && styles.sendButtonDisabled
                ]}
                onPress={sendMessage}
                disabled={loading || !inputText.trim()}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.sendButtonText}>↑</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
};

export default DmoFarmChatbot;