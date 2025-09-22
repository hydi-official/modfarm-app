import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const TermsConditionsScreen = () => {
  const navigation = useNavigation();

  const termsData = [
    {
      title: "1. Acceptance of Terms",
      content: "By accessing and using our mobile application, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service."
    },
    {
      title: "2. Use License",
      content: "Permission is granted to temporarily download one copy of our mobile application for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not: modify or copy the materials; use the materials for any commercial purpose or for any public display; attempt to reverse engineer any software contained in our application; remove any copyright or other proprietary notations from the materials."
    },
    {
      title: "3. User Account",
      content: "When you create an account with us, you must provide information that is accurate, complete, and current at all times. You are responsible for safeguarding the password and for all activities that occur under your account. You must notify us immediately upon becoming aware of any breach of security or unauthorized use of your account."
    },
    {
      title: "4. Orders and Payments",
      content: "All orders are subject to acceptance and availability. Prices are subject to change without notice. We reserve the right to refuse or cancel any order at any time. Payment must be received by us before we dispatch any goods. We accept various payment methods as displayed in the application."
    },
    {
      title: "5. Shipping and Delivery",
      content: "We will arrange for shipment of ordered products to you. Delivery times are estimates only and cannot be guaranteed. Risk of loss and title for items purchased pass to you upon delivery of the items to the carrier. We are not responsible for delays caused by the shipping company."
    },
    {
      title: "6. Returns and Refunds",
      content: "You may return most new, unopened items within 7 days of delivery for a full refund. We'll also pay the return shipping costs if the return is a result of our error. Items must be returned in their original packaging. Some items cannot be returned for hygienic or safety reasons."
    },
    {
      title: "7. Vendor Terms",
      content: "Vendors using our platform must comply with all applicable laws and regulations. Vendors are responsible for the accuracy of product descriptions, pricing, and availability. We reserve the right to remove any vendor or product that violates our policies or terms."
    },
    {
      title: "8. Prohibited Uses",
      content: "You may not use our service: for any unlawful purpose or to solicit others to perform unlawful acts; to violate any international, federal, provincial, or state regulations, rules, laws, or local ordinances; to infringe upon or violate our intellectual property rights or the intellectual property rights of others; to harass, abuse, insult, harm, defame, slander, disparage, intimidate, or discriminate; to submit false or misleading information."
    },
    {
      title: "9. Privacy Policy",
      content: "Your privacy is important to us. Our Privacy Policy explains how we collect, use, and protect your information when you use our service. By using our service, you agree to the collection and use of information in accordance with our Privacy Policy."
    },
    {
      title: "10. Disclaimer",
      content: "The information on this application is provided on an 'as is' basis. To the fullest extent permitted by law, we exclude all representations, warranties, conditions and terms related to our application and the use of this application."
    },
    {
      title: "11. Limitation of Liability",
      content: "In no event shall our company or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use our application, even if we have been notified orally or in writing of the possibility of such damage."
    },
    {
      title: "12. Changes to Terms",
      content: "We reserve the right to modify these terms at any time. We will notify users of any material changes via the application or email. Your continued use of the application after such modifications constitutes acceptance of the updated terms."
    },
    {
      title: "13. Contact Information",
      content: "If you have any questions about these Terms and Conditions, please contact us at support@yourapp.com or through the Help & Support section in the application."
    }
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#10B981', '#059669']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <MaterialIcons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Conditions</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Introduction */}
        <View style={styles.introSection}>
          <Text style={styles.introTitle}>Terms and Conditions of Use</Text>
          <Text style={styles.introText}>
            Please read these Terms and Conditions carefully before using our mobile application. 
            These terms govern your use of our service and constitute a legally binding agreement between you and us.
          </Text>
          <Text style={styles.lastUpdated}>Last updated: January 2025</Text>
        </View>

        {/* Terms Content */}
        <View style={styles.termsContainer}>
          {termsData.map((term, index) => (
            <View key={index} style={styles.termSection}>
              <Text style={styles.termTitle}>{term.title}</Text>
              <Text style={styles.termContent}>{term.content}</Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By continuing to use our application, you acknowledge that you have read, 
            understood, and agree to be bound by these Terms and Conditions.
          </Text>
          
         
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  introSection: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginTop: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  introText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  lastUpdated: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  termsContainer: {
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
  termSection: {
    marginBottom: 24,
  },
  termTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  termContent: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    textAlign: 'justify',
  },
  footer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 16,
  },
  contactButton: {
    backgroundColor: '#10B981',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  contactButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TermsConditionsScreen;