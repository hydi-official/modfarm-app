import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  Alert
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');
const chartWidth = width - 40;

const VendorAnalyticsScreen = () => {
  const navigation = useNavigation();
  const [selectedPeriod, setSelectedPeriod] = useState('7days');
  const [selectedMetric, setSelectedMetric] = useState('sales');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [analytics, setAnalytics] = useState({
    totalProducts: 0,
    totalSales: 0,
    totalOrders: 0,
    avgOrderValue: 0,
    totalStock: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    avgRating: 0,
    totalReviews: 0,
    topPerformingProducts: [],
    categoryBreakdown: [],
    inventoryValue: 0,
    discountedProducts: 0
  });

  const periods = [
    { key: '7days', label: '7 Days' },
    { key: '30days', label: '30 Days' },
    { key: '3months', label: '3 Months' },
    { key: '1year', label: '1 Year' }
  ];

  const metrics = [
    { key: 'sales', label: 'Sales', icon: 'trending-up' },
    { key: 'orders', label: 'Orders', icon: 'shopping-cart' },
    { key: 'inventory', label: 'Inventory', icon: 'package-variant' }
  ];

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

  // Get user ID
  const getUserId = async () => {
    try {
      let userId = await AsyncStorage.getItem('USER_ID');
      if (!userId) {
        userId = await AsyncStorage.getItem('VENDOR_ID');
      }
      if (!userId) {
        userId = await AsyncStorage.getItem('user_id');
      }
      return userId;
    } catch (error) {
      console.error('Error getting user ID:', error);
      return null;
    }
  };

  // Fetch vendor's products
  const fetchVendorProducts = async () => {
    try {
      const token = await getAuthToken();
      
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      const vendorId = await getUserId();
      
      if (!vendorId) {
        Alert.alert('Error', 'User ID not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      const baseURL = 'https://modfarm-backend.onrender.com/api';
      
      const response = await fetch(`${baseURL}/products/vendor/${vendorId}`, {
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
        
        if (response.status === 404) {
          setProducts([]);
          calculateAnalytics([]);
          return;
        }
        
        throw new Error(`HTTP ${response.status}: Failed to fetch products`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        setProducts(result.data);
        calculateAnalytics(result.data);
      } else {
        setProducts([]);
        calculateAnalytics([]);
      }
        
    } catch (error) {
      console.error('Error fetching products:', error);
      Alert.alert('Error', 'Failed to load analytics data. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Calculate analytics from product data
  const calculateAnalytics = (productData) => {
    if (!productData || productData.length === 0) {
      setAnalytics({
        totalProducts: 0,
        totalSales: 0,
        totalOrders: 0,
        avgOrderValue: 0,
        totalStock: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
        avgRating: 0,
        totalReviews: 0,
        topPerformingProducts: [],
        categoryBreakdown: [],
        inventoryValue: 0,
        discountedProducts: 0
      });
      return;
    }

    // Basic calculations
    const totalProducts = productData.length;
    const totalSold = productData.reduce((sum, product) => sum + (product.sold || 0), 0);
    const totalStock = productData.reduce((sum, product) => sum + product.stock, 0);
    const lowStockCount = productData.filter(product => product.stock < 10 && product.stock > 0).length;
    const outOfStockCount = productData.filter(product => product.stock === 0).length;
    const discountedProducts = productData.filter(product => product.discountPercentage > 0).length;

    // Calculate total sales revenue
    const totalSales = productData.reduce((sum, product) => {
      const soldQuantity = product.sold || 0;
      const discountedPrice = product.discountPercentage > 0 
        ? product.price * (1 - product.discountPercentage / 100) 
        : product.price;
      return sum + (soldQuantity * discountedPrice);
    }, 0);

    // Calculate inventory value
    const inventoryValue = productData.reduce((sum, product) => {
      const discountedPrice = product.discountPercentage > 0 
        ? product.price * (1 - product.discountPercentage / 100) 
        : product.price;
      return sum + (product.stock * discountedPrice);
    }, 0);

    // Calculate average order value (assuming each sold item is an order for simplicity)
    const avgOrderValue = totalSold > 0 ? totalSales / totalSold : 0;

    // Calculate average rating
    const productsWithReviews = productData.filter(product => product.numOfReviews > 0);
    const avgRating = productsWithReviews.length > 0 
      ? productsWithReviews.reduce((sum, product) => sum + product.ratings, 0) / productsWithReviews.length 
      : 0;
    
    const totalReviews = productData.reduce((sum, product) => sum + (product.numOfReviews || 0), 0);

    // Top performing products by sales
    const topPerformingProducts = [...productData]
      .sort((a, b) => (b.sold || 0) - (a.sold || 0))
      .slice(0, 5)
      .map(product => ({
        name: product.name.length > 15 ? product.name.substring(0, 15) + '...' : product.name,
        quantity: product.sold || 0,
        revenue: (product.sold || 0) * (product.discountPercentage > 0 
          ? product.price * (1 - product.discountPercentage / 100) 
          : product.price),
        color: getRandomColor(),
        legendFontColor: '#374151'
      }));

    // Category breakdown
    const categoryMap = {};
    productData.forEach(product => {
      const categoryName = product.category?.name || 'Uncategorized';
      if (!categoryMap[categoryName]) {
        categoryMap[categoryName] = {
          name: categoryName,
          count: 0,
          totalSold: 0,
          totalStock: 0,
          revenue: 0
        };
      }
      categoryMap[categoryName].count += 1;
      categoryMap[categoryName].totalSold += product.sold || 0;
      categoryMap[categoryName].totalStock += product.stock;
      
      const discountedPrice = product.discountPercentage > 0 
        ? product.price * (1 - product.discountPercentage / 100) 
        : product.price;
      categoryMap[categoryName].revenue += (product.sold || 0) * discountedPrice;
    });

    const categoryBreakdown = Object.values(categoryMap)
      .sort((a, b) => b.count - a.count)
      .map(category => ({
        ...category,
        color: getRandomColor(),
        legendFontColor: '#374151'
      }));

    setAnalytics({
      totalProducts,
      totalSales,
      totalOrders: totalSold, // Using sold items as orders
      avgOrderValue,
      totalStock,
      lowStockCount,
      outOfStockCount,
      avgRating,
      totalReviews,
      topPerformingProducts,
      categoryBreakdown,
      inventoryValue,
      discountedProducts
    });
  };

  // Generate random colors for charts
  const getRandomColor = () => {
    const colors = ['#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#F97316', '#84CC16', '#EC4899'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  // Generate chart data based on products
  const generateSalesData = () => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    // Simulate weekly sales distribution based on total sales
    const totalSales = analytics.totalSales;
    const data = labels.map(() => Math.floor(Math.random() * (totalSales / 4)) + (totalSales / 20));
    
    return {
      labels,
      datasets: [{
        data,
        color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
        strokeWidth: 3
      }]
    };
  };

  const generateOrdersData = () => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    // Simulate weekly orders distribution based on total orders
    const totalOrders = analytics.totalOrders;
    const data = labels.map(() => Math.floor(Math.random() * (totalOrders / 3)) + Math.floor(totalOrders / 15));
    
    return {
      labels,
      datasets: [{
        data
      }]
    };
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchVendorProducts();
  };

  useEffect(() => {
    fetchVendorProducts();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchVendorProducts();
    }, [])
  );

  const chartConfig = {
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
    strokeWidth: 3,
    barPercentage: 0.7,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
    propsForLabels: {
      fontSize: 12,
      fontWeight: '500'
    },
    propsForVerticalLabels: {
      fontSize: 10
    },
    propsForHorizontalLabels: {
      fontSize: 10
    }
  };

  const renderMetricCard = (title, value, change, icon, color = '#10B981') => (
    <View style={styles.metricCard}>
      <View style={styles.metricHeader}>
        <View style={[styles.metricIcon, { backgroundColor: `${color}20` }]}>
          <MaterialCommunityIcons name={icon} size={20} color={color} />
        </View>
        {change !== null && (
          <View style={styles.changeIndicator}>
            <MaterialIcons 
              name={change >= 0 ? 'trending-up' : 'trending-down'} 
              size={16} 
              color={change >= 0 ? '#10B981' : '#EF4444'} 
            />
            <Text style={[
              styles.changeText, 
              { color: change >= 0 ? '#10B981' : '#EF4444' }
            ]}>
              {Math.abs(change).toFixed(1)}%
            </Text>
          </View>
        )}
      </View>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricTitle}>{title}</Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#10B981', '#059669']}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerContent}>
            <MaterialCommunityIcons name="chart-line" size={24} color="white" />
            <Text style={styles.headerTitle}>Analytics</Text>
          </View>
        </LinearGradient>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading analytics...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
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
  <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
</TouchableOpacity>
          <MaterialCommunityIcons name="chart-line" size={24} color="white" />
          <Text style={styles.headerTitle}>Analytics</Text>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#10B981']}
            tintColor="#10B981"
          />
        }
      >
        {/* Period Selector */}
        <View style={styles.periodSelector}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {periods.map((period) => (
              <TouchableOpacity
                key={period.key}
                style={[
                  styles.periodButton,
                  selectedPeriod === period.key && styles.selectedPeriodButton
                ]}
                onPress={() => setSelectedPeriod(period.key)}
              >
                <Text style={[
                  styles.periodButtonText,
                  selectedPeriod === period.key && styles.selectedPeriodText
                ]}>
                  {period.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Key Metrics */}
        <View style={styles.metricsContainer}>
          <View style={styles.metricsRow}>
            {renderMetricCard(
              'Total Sales', 
              `GH₵${analytics.totalSales.toFixed(2)}`, 
              null,
              'currency-usd'
            )}
            {renderMetricCard(
              'Total Orders', 
              analytics.totalOrders.toString(), 
              null,
              'clipboard-list-outline'
            )}
          </View>
          <View style={styles.metricsRow}>
            {renderMetricCard(
              'Avg Order Value', 
              `GH₵${analytics.avgOrderValue.toFixed(2)}`, 
              null,
              'calculator'
            )}
            {renderMetricCard(
              'Avg Rating', 
              analytics.avgRating > 0 ? `${analytics.avgRating.toFixed(1)}/5` : 'N/A',
              null,
              'star',
              '#F59E0B'
            )}
          </View>
        </View>

        {/* Inventory Metrics */}
        <View style={styles.metricsContainer}>
          <View style={styles.metricsRow}>
            {renderMetricCard(
              'Total Products', 
              analytics.totalProducts.toString(), 
              null,
              'package-variant'
            )}
            {renderMetricCard(
              'Inventory Value', 
              `GH₵${analytics.inventoryValue.toFixed(2)}`, 
              null,
              'currency-usd',
              '#8B5CF6'
            )}
          </View>
          <View style={styles.metricsRow}>
            {renderMetricCard(
              'Low Stock', 
              analytics.lowStockCount.toString(), 
              null,
              'alert-circle',
              '#F59E0B'
            )}
            {renderMetricCard(
              'Out of Stock', 
              analytics.outOfStockCount.toString(), 
              null,
              'package-variant-closed',
              '#EF4444'
            )}
          </View>
        </View>

        {/* Sales Trend Chart */}
        {analytics.totalSales > 0 && (
          <View style={styles.chartSection}>
            <View style={styles.chartHeader}>
              <Text style={styles.sectionTitle}>Sales Trend</Text>
              <View style={styles.metricSelector}>
                {metrics.map((metric) => (
                  <TouchableOpacity
                    key={metric.key}
                    style={[
                      styles.metricTab,
                      selectedMetric === metric.key && styles.selectedMetricTab
                    ]}
                    onPress={() => setSelectedMetric(metric.key)}
                  >
                    <MaterialCommunityIcons 
                      name={metric.icon} 
                      size={16} 
                      color={selectedMetric === metric.key ? '#10B981' : '#6B7280'} 
                    />
                    <Text style={[
                      styles.metricTabText,
                      selectedMetric === metric.key && styles.selectedMetricTabText
                    ]}>
                      {metric.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            <View style={styles.chartContainer}>
              {selectedMetric === 'sales' && (
                <LineChart
                  data={generateSalesData()}
                  width={chartWidth}
                  height={220}
                  chartConfig={chartConfig}
                  bezier
                  style={styles.chart}
                  withVerticalLabels={true}
                  withHorizontalLabels={true}
                  withDots={true}
                  withShadow={false}
                  withVerticalLines={false}
                  withHorizontalLines={true}
                  segments={4}
                />
              )}
              
              {selectedMetric === 'orders' && analytics.totalOrders > 0 && (
                <BarChart
                  data={generateOrdersData()}
                  width={chartWidth}
                  height={200}
                  chartConfig={{
                    ...chartConfig,
                    color: (opacity = 1) => `rgba(5, 150, 105, ${opacity})`
                  }}
                  style={styles.chart}
                  showValuesOnTopOfBars={true}
                  withCustomBarColorFromData={false}
                />
              )}
              
              {selectedMetric === 'inventory' && (
                <View style={styles.inventoryInfo}>
                  <Text style={styles.inventoryTitle}>Stock Overview</Text>
                  <View style={styles.inventoryStats}>
                    <View style={styles.inventoryStat}>
                      <Text style={styles.inventoryStatValue}>{analytics.totalStock}</Text>
                      <Text style={styles.inventoryStatLabel}>Total Items</Text>
                    </View>
                    <View style={styles.inventoryStat}>
                      <Text style={[styles.inventoryStatValue, { color: '#F59E0B' }]}>
                        {analytics.lowStockCount}
                      </Text>
                      <Text style={styles.inventoryStatLabel}>Low Stock</Text>
                    </View>
                    <View style={styles.inventoryStat}>
                      <Text style={[styles.inventoryStatValue, { color: '#EF4444' }]}>
                        {analytics.outOfStockCount}
                      </Text>
                      <Text style={styles.inventoryStatLabel}>Out of Stock</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Top Products Performance */}
        {analytics.topPerformingProducts.length > 0 && (
          <View style={styles.chartSection}>
            <Text style={styles.sectionTitle}>Top Performing Products</Text>
            <View style={styles.chartContainer}>
              <PieChart
                data={analytics.topPerformingProducts}
                width={chartWidth}
                height={200}
                chartConfig={chartConfig}
                accessor="quantity"
                backgroundColor="transparent"
                paddingLeft="0"
                absolute={false}
                hasLegend={false}
              />
            </View>
            <View style={styles.legendContainer}>
              {analytics.topPerformingProducts.map((product, index) => (
                <View key={index} style={styles.legendItem}>
                  <View style={[styles.legendColor, { backgroundColor: product.color }]} />
                  <View style={styles.legendInfo}>
                    <Text style={styles.legendName}>{product.name}</Text>
                    <Text style={styles.legendValue}>
                      {product.quantity} sold • GH₵{product.revenue.toFixed(2)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Category Breakdown */}
        {analytics.categoryBreakdown.length > 0 && (
          <View style={styles.chartSection}>
            <Text style={styles.sectionTitle}>Category Distribution</Text>
            <View style={styles.categoryGrid}>
              {analytics.categoryBreakdown.map((category, index) => (
                <View key={index} style={styles.categoryCard}>
                  <View style={[styles.categoryColor, { backgroundColor: category.color }]} />
                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryName}>{category.name}</Text>
                    <Text style={styles.categoryCount}>{category.count} products</Text>
                    <Text style={styles.categorySold}>{category.totalSold} sold</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Summary Insights */}
        <View style={styles.insightsSection}>
          <Text style={styles.sectionTitle}>Business Insights</Text>
          
          <View style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <MaterialCommunityIcons name="chart-pie" size={24} color="#10B981" />
              <Text style={styles.insightTitle}>Product Mix</Text>
            </View>
            <View style={styles.insightContent}>
              <Text style={styles.insightValue}>{analytics.discountedProducts}</Text>
              <Text style={styles.insightLabel}>Products with discounts</Text>
            </View>
          </View>

          <View style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <MaterialCommunityIcons name="star" size={24} color="#F59E0B" />
              <Text style={styles.insightTitle}>Customer Satisfaction</Text>
            </View>
            <View style={styles.insightContent}>
              <Text style={styles.insightValue}>
                {analytics.avgRating > 0 ? `${analytics.avgRating.toFixed(1)}/5` : 'No ratings yet'}
              </Text>
              <Text style={styles.insightLabel}>
                {analytics.totalReviews} total review{analytics.totalReviews !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>

          <View style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <MaterialCommunityIcons name="package-variant" size={24} color="#8B5CF6" />
              <Text style={styles.insightTitle}>Inventory Health</Text>
            </View>
            <View style={styles.insightContent}>
              <Text style={styles.insightValue}>
                {((analytics.totalStock - analytics.outOfStockCount) / Math.max(analytics.totalProducts, 1) * 100).toFixed(0)}%
              </Text>
              <Text style={styles.insightLabel}>Products in stock</Text>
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
  header: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginLeft: 12,
  },
    backButton: {
    padding: 4,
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  periodSelector: {
    marginBottom: 24,
  },
  periodButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 8,
  },
  selectedPeriodButton: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  periodButtonText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  selectedPeriodText: {
    color: 'white',
  },
  metricsContainer: {
    marginBottom: 24,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metricCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metricIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  changeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 2,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  metricTitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  chartSection: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
  },
  metricSelector: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 2,
  },
  metricTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  selectedMetricTab: {
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  metricTabText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
    fontWeight: '500',
  },
  selectedMetricTabText: {
    color: '#10B981',
  },
  chartContainer: {
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    marginTop: 8,
  },
  chart: {
    borderRadius: 16,
    marginVertical: 8,
  },
  inventoryInfo: {
    padding: 16,
    alignItems: 'center',
  },
  inventoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 16,
  },
  inventoryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  inventoryStat: {
    alignItems: 'center',
    flex: 1,
  },
  inventoryStatValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
    marginBottom: 4,
  },
  inventoryStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  legendContainer: {
    marginTop: 16,
    paddingHorizontal: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 4,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  legendInfo: {
    flex: 1,
  },
  legendName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  legendValue: {
    fontSize: 12,
    color: '#6B7280',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  categoryCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    width: '48%',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  categoryCount: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 1,
  },
  categorySold: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '500',
  },
  insightsSection: {
    marginBottom: 32,
  },
  insightCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 12,
  },
  insightContent: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  insightValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  insightLabel: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default VendorAnalyticsScreen;