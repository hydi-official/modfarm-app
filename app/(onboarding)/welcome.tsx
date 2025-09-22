import React, { useRef, useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Dimensions, 
  StatusBar 
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import PagerView from 'react-native-pager-view';

const { width, height } = Dimensions.get('window');

// Sample data for the carousel slides - image only
const carouselData = [
  {
    id: '1',
    image: require('../../assets/images/OnboardingScreen1.png'),
  },
  {
    id: '2',
    image: require('../../assets/images/OnboardingScreen2.png'),
  },
  {
    id: '3',
    image: require('../../assets/images/OnboardingScreen3.png'),
  },

];

export default function WelcomeScreen() {
  const navigation = useNavigation();
  const [activeIndex, setActiveIndex] = useState(0);
  const pagerRef = useRef(null);
  
  // Auto-play timer reference
  const autoplayTimeoutRef = useRef(null);
  
  // Start autoplay function
  const startAutoplay = () => {
    stopAutoplay(); // Clear any existing interval first
    
    autoplayTimeoutRef.current = setInterval(() => {
      if (pagerRef.current) {
        const nextIndex = (activeIndex + 1) % carouselData.length;
        pagerRef.current.setPage(nextIndex);
      }
    }, 2000);
  };
  
  // Stop autoplay function
  const stopAutoplay = () => {
    if (autoplayTimeoutRef.current) {
      clearInterval(autoplayTimeoutRef.current);
      autoplayTimeoutRef.current = null;
    }
  };
  
  // Initialize and clean up autoplay
  useEffect(() => {
    startAutoplay();
    
    return () => {
      stopAutoplay();
    };
  }, [activeIndex]);

  // Custom pagination component
  const Pagination = () => {
    return (
      <View style={styles.paginationContainer}>
        {carouselData.map((_, index) => (
          <View
            key={index}
            style={[
              styles.paginationDot,
              index === activeIndex ? styles.paginationDotActive : styles.paginationDotInactive
            ]}
          />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
      
      {/* Full screen carousel */}
      <View style={styles.carouselContainer}>
        <PagerView
          ref={pagerRef}
          style={styles.pagerView}
          initialPage={0}
          onPageSelected={(e) => setActiveIndex(e.nativeEvent.position)}
        >
          {carouselData.map((item, index) => (
            <View key={index} style={styles.slide}>
              <Image 
                source={item.image}
                style={styles.image}
              />
            </View>
          ))}
        </PagerView>
      </View>
      
      {/* Overlay elements */}
      <View style={styles.overlay}>
        {/* Header with logo and pagination */}
        <View style={styles.header}>
          <Pagination />
          {/* <Image source={require('../../assets/images/sliderlogo.png')} style={styles.logo} /> */}
        </View>
        
        {/* Footer with button */}
        <View style={styles.footer}>
          <TouchableOpacity 
            activeOpacity={0.8}
            style={styles.button}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.buttonText}>Get Started</Text>
            <View style={styles.arrowCircle}>
              <Text style={styles.arrow}>→</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1,
    backgroundColor: 'black',
  },
  carouselContainer: {
    position: 'absolute',
    width: width,
    height: height,
    top: 0,
    left: 0,
    right: 0,
    bottom: 16,
    zIndex: 1,
  },
  pagerView: {
    flex: 1,
  },
  slide: {
    width: width,
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: width,
    height: height,
    resizeMode: 'cover',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 10,
  },
  logo: {
    width: 120,
    height: 20,
    resizeMode: 'contain',
  },
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paginationDot: {
    marginHorizontal: 2,
  },
  paginationDotActive: {
    width: 30,
    height: 10,
    borderRadius: 4,
    backgroundColor: '#000',
  },
  paginationDotInactive: {
    width: 20,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
    opacity: 0.5,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 60, 
  },
  button: {
    backgroundColor: '#0DC30D',
    borderRadius: 30,
    paddingVertical: 15,
    paddingHorizontal: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 15,
  },
  arrow: {
    color: '#0DC30D',
    fontSize: 18,
    fontWeight: 'bold',
  },
});