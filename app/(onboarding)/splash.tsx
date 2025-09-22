import { useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import logo from '../../assets/images/logo.png';

export default function SplashScreen() {
  const navigation = useNavigation();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    // Logo is already visible
    // After 1 second, animate the text
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start();
    }, 1000);

    // Navigate away after splash screen duration (3 seconds total)
    setTimeout(() => {
      navigation.replace('Welcome');
    }, 3000);
  }, []);

  return (
    <View style={styles.container}>
        <Image source={logo} style={styles.logo} />
      
      <Animated.Text
        style={[
          styles.brandText,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        Empowering Farmers, Smarter Together!
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff'
  },
    
  logo: {
    width: 320,
    height: 420,
    resizeMode: 'contain',
  },
  brandText: {
    color: 'black',
    fontSize: 18,
    letterSpacing: 1.5,
    fontFamily: 'System',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});