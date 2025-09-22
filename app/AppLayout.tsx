import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import TabsNavigator from './(tabs)/_layout';
import "../global.css";

const Drawer = createDrawerNavigator();

export default function AppLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Drawer.Navigator
        screenOptions={{
          drawerStyle: { backgroundColor: '#25292e', width: 240 },
          drawerActiveTintColor: '#ffd33d',
          drawerInactiveTintColor: 'gray',
        }}
      >
        <Drawer.Screen 
          name="Main" 
          component={TabsNavigator} 
          options={{ headerShown: false }} 
        />
      </Drawer.Navigator>
    </>
  );
}
