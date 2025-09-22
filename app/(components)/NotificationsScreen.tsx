// src/screens/NotificationsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  FlatList,
  Alert,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface NotificationsScreenProps {
  navigation: any;
}

interface ApiNotification {
  _id: string;
  user: string;
  type: 'review' | 'order' | 'success' | 'error' | 'warning';
  message: string;
  relatedId: string;
  isRead: boolean;
  createdAt: string;
  __v: number;
}

interface NotificationsPaginatedResponse {
  success: boolean;
  message: string;
  data: {
    notifications: ApiNotification[];
    total: number;
    pages: number;
    currentPage: number;
  };
}

const NotificationsScreen: React.FC<NotificationsScreenProps> = ({ navigation }) => {
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  // Get auth token
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('ACCESS_TOKEN');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  // Fetch notifications from API
  const fetchNotifications = async (page: number = 1, append: boolean = false) => {
    try {
      if (!append) setLoading(true);
      else setLoadingMore(true);

      const token = await getAuthToken();
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      const response = await fetch(`https://modfarm-backend.onrender.com/api/notifications?page=${page}&limit=10`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          Alert.alert('Session Expired', 'Please login again.');
          navigation.navigate('Login');
          return;
        }
        throw new Error(`HTTP ${response.status}: Failed to fetch notifications`);
      }

      const result: NotificationsPaginatedResponse = await response.json();
      
      if (result.success && result.data) {
        if (append) {
          setNotifications(prev => [...prev, ...result.data.notifications]);
        } else {
          setNotifications(result.data.notifications);
        }
        setCurrentPage(result.data.currentPage);
        setTotalPages(result.data.pages);
        
        // Count unread notifications
        const unread = result.data.notifications.filter(n => !n.isRead).length;
        if (!append) {
          setUnreadCount(unread);
        }
      } else {
        throw new Error(result.message || 'Failed to load notifications');
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      Alert.alert('Error', 'Failed to load notifications. Please try again.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  // Fetch unread count
  const fetchUnreadCount = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch('https://modfarm-backend.onrender.com/api/notifications/unread-count', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setUnreadCount(result.data.count || 0);
        }
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(`https://modfarm-backend.onrender.com/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Update local state
        setNotifications(prev => 
          prev.map(notification => 
            notification._id === notificationId 
              ? { ...notification, isRead: true }
              : notification
          )
        );
        // Update unread count
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch('https://modfarm-backend.onrender.com/api/notifications/mark-all-read', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Update local state
        setNotifications(prev => 
          prev.map(notification => ({ ...notification, isRead: true }))
        );
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  // Remove/Delete notification
  const removeNotification = async (notificationId: string) => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(`https://modfarm-backend.onrender.com/api/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Update local state
        const notificationToRemove = notifications.find(n => n._id === notificationId);
        setNotifications(prev => prev.filter(n => n._id !== notificationId));
        
        // Update unread count if the removed notification was unread
        if (notificationToRemove && !notificationToRemove.isRead) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
      } else {
        throw new Error('Failed to delete notification');
      }
    } catch (error) {
      console.error('Error removing notification:', error);
      Alert.alert('Error', 'Failed to delete notification. Please try again.');
    }
  };

  // Clear all notifications (you may need to implement this endpoint on the backend)
  const clearAllNotifications = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      // This endpoint might not exist yet, you may need to implement it
      const response = await fetch('https://modfarm-backend.onrender.com/api/notifications/clear-all', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        setNotifications([]);
        setUnreadCount(0);
      } else {
        // Fallback: Delete notifications one by one
        for (const notification of notifications) {
          await removeNotification(notification._id);
        }
      }
    } catch (error) {
      console.error('Error clearing all notifications:', error);
      Alert.alert('Error', 'Failed to clear all notifications. Please try again.');
    }
  };

  // Load more notifications (pagination)
  const loadMoreNotifications = () => {
    if (!loadingMore && currentPage < totalPages) {
      fetchNotifications(currentPage + 1, true);
    }
  };

  useEffect(() => {
    fetchNotifications();
    fetchUnreadCount();
  }, []);

  useEffect(() => {
    // Mark notifications as read when screen is focused
    const unsubscribe = navigation.addListener('focus', () => {
      setTimeout(() => {
        markAllAsRead();
      }, 1000);
    });

    return unsubscribe;
  }, [navigation]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setCurrentPage(1);
    fetchNotifications(1, false);
  }, []);

  const getFilteredNotifications = () => {
    if (filter === 'unread') {
      return notifications.filter(n => !n.isRead);
    }
    return notifications;
  };

  const getNotificationIcon = (type: ApiNotification['type']) => {
    switch (type) {
      case 'review':
        return { name: 'star', color: '#F59E0B' };
      case 'order':
        return { name: 'shopping-bag', color: '#3B82F6' };
      case 'success':
        return { name: 'check-circle', color: '#10B981' };
      case 'error':
        return { name: 'x-circle', color: '#EF4444' };
      case 'warning':
        return { name: 'alert-triangle', color: '#F59E0B' };
      default:
        return { name: 'info', color: '#6B7280' };
    }
  };

  const getNotificationBackgroundColor = (type: ApiNotification['type']) => {
    switch (type) {
      case 'review':
        return 'bg-yellow-50';
      case 'order':
        return 'bg-blue-50';
      case 'success':
        return 'bg-green-50';
      case 'error':
        return 'bg-red-50';
      case 'warning':
        return 'bg-yellow-50';
      default:
        return 'bg-gray-50';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const now = Date.now();
    const notificationTime = new Date(timestamp).getTime();
    const diff = now - notificationTime;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    return new Date(timestamp).toLocaleDateString();
  };

  const handleNotificationPress = (notification: ApiNotification) => {
    if (!notification.isRead) {
      markAsRead(notification._id);
    }

    // Navigate based on notification type and relatedId
    if (notification.type === 'order' && notification.relatedId) {
      navigation.navigate('OrderDetails', {
        orderId: notification.relatedId
      });
    } else if (notification.type === 'review' && notification.relatedId) {
      navigation.navigate('ProductDetails', {
        productId: notification.relatedId
      });
    }
  };

  const handleDeleteNotification = (id: string) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to delete this notification?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => removeNotification(id) }
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Notifications',
      'Are you sure you want to clear all notifications?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear All', style: 'destructive', onPress: clearAllNotifications }
      ]
    );
  };

  const renderNotificationItem = ({ item }: { item: ApiNotification }) => {
    const icon = getNotificationIcon(item.type);
    const bgColor = getNotificationBackgroundColor(item.type);

    return (
      <TouchableOpacity
        className={`mx-4 mb-3 rounded-lg p-4 ${bgColor} ${!item.isRead ? 'border-l-4 border-green-500' : ''}`}
        onPress={() => handleNotificationPress(item)}
        onLongPress={() => handleDeleteNotification(item._id)}
      >
        <View className="flex-row items-start">
          <View className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${
            item.type === 'review' ? 'bg-yellow-100' :
            item.type === 'order' ? 'bg-blue-100' :
            item.type === 'success' ? 'bg-green-100' :
            item.type === 'error' ? 'bg-red-100' :
            item.type === 'warning' ? 'bg-yellow-100' : 'bg-gray-100'
          }`}>
            <Feather name={icon.name as any} size={20} color={icon.color} />
          </View>
          
          <View className="flex-1">
            <View className="flex-row items-center justify-between mb-1">
              <Text className={`font-semibold ${!item.isRead ? 'text-gray-900' : 'text-gray-700'}`}>
                {item.type === 'review' ? 'New Review' : 
                 item.type === 'order' ? 'New Order' : 
                 'Notification'}
              </Text>
              {!item.isRead && (
                <View className="w-2 h-2 bg-green-500 rounded-full" />
              )}
            </View>
            
            <Text className={`text-sm mb-2 ${!item.isRead ? 'text-gray-800' : 'text-gray-600'}`}>
              {item.message}
            </Text>
            
            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-gray-500">
                {formatTimestamp(item.createdAt)}
              </Text>
              
              {item.relatedId && (
                <View className="bg-white px-2 py-1 rounded">
                  <Text className="text-xs text-gray-600">#{item.relatedId.slice(-8)}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View className="flex-1 items-center justify-center px-6">
      <View className="w-24 h-24 bg-gray-100 rounded-full items-center justify-center mb-4">
        <Feather name="bell-off" size={48} color="#9CA3AF" />
      </View>
      <Text className="text-xl font-semibold text-gray-800 mb-2">No Notifications</Text>
      <Text className="text-gray-600 text-center">
        {filter === 'unread' 
          ? "You're all caught up! No unread notifications."
          : "You don't have any notifications yet. When you do, they'll appear here."
        }
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    
    return (
      <View className="py-4">
        <ActivityIndicator size="small" color="#10B981" />
      </View>
    );
  };

  const filteredNotifications = getFilteredNotifications();

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-100">
        <StatusBar barStyle="dark-content" backgroundColor="#F3F4F6" />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#10B981" />
          <Text className="mt-4 text-gray-600">Loading notifications...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-100">
      <StatusBar barStyle="dark-content" backgroundColor="#F3F4F6" />
      
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-gray-200">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={24} color="#374151" />
          </TouchableOpacity>
          
          <View className="flex-1 ml-4">
            <Text className="text-lg font-bold text-gray-800">Notifications</Text>
            {unreadCount > 0 && (
              <Text className="text-sm text-gray-600">{unreadCount} unread</Text>
            )}
          </View>
          
          {notifications.length > 0 && (
            <TouchableOpacity onPress={handleClearAll}>
              <Feather name="trash-2" size={20} color="#6B7280" />
            </TouchableOpacity>
          )}
        </View>
        
        {/* Filter Tabs */}
        {notifications.length > 0 && (
          <View className="flex-row mt-4 bg-gray-100 rounded-lg p-1">
            <TouchableOpacity
              className={`flex-1 py-2 rounded-md items-center ${
                filter === 'all' ? 'bg-white shadow-sm' : ''
              }`}
              onPress={() => setFilter('all')}
            >
              <Text className={`font-medium ${
                filter === 'all' ? 'text-gray-900' : 'text-gray-600'
              }`}>
                All ({notifications.length})
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              className={`flex-1 py-2 rounded-md items-center ${
                filter === 'unread' ? 'bg-white shadow-sm' : ''
              }`}
              onPress={() => setFilter('unread')}
            >
              <Text className={`font-medium ${
                filter === 'unread' ? 'text-gray-900' : 'text-gray-600'
              }`}>
                Unread ({unreadCount})
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        renderEmptyState()
      ) : (
        <FlatList
          data={filteredNotifications}
          renderItem={renderNotificationItem}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 20 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onEndReached={loadMoreNotifications}
          onEndReachedThreshold={0.1}
          ListFooterComponent={renderFooter}
        />
      )}
    </SafeAreaView>
  );
};

export default NotificationsScreen;