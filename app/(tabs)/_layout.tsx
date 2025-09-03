import {Tabs, useNavigation} from 'expo-router';
import React, {useEffect, useState} from 'react';
import {Platform} from 'react-native';

import { HapticTab } from '@/components/HapticTab';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import {Colors} from '@/constants/Colors';
import {useColorScheme} from '@/hooks/useColorScheme';
import Header from "@/components/Header";
import {subscribeTabBarVisibility, getTabBarVisible} from '@/contexts/TabBarController';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const navigation = useNavigation();
  const [visible, setVisible] = useState(getTabBarVisible());

  useEffect(() => {
    const unsubscribe = subscribeTabBarVisibility((v) => {
      setVisible(v);
      // Apply style whenever visibility changes
      navigation.setOptions({
        tabBarStyle: v ? Platform.select({ios: {position: 'absolute'}, default: {}}) : {display: 'none'},
      });
    });
    // Apply initial state
    navigation.setOptions({
      tabBarStyle: visible ? Platform.select({ios: {position: 'absolute'}, default: {}}) : {display: 'none'},
    });
    return unsubscribe;
  }, [navigation, visible]);

  return (
          <Tabs
              screenOptions={{
                tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
                header: () => <Header/>,
                tabBarButton: HapticTab,
                tabBarBackground: TabBarBackground,
                tabBarStyle: visible ? Platform.select({ios: {position: 'absolute'}, default: {}}) : {display: 'none'},
              }}>
        <Tabs.Screen
            name="index"
            options={{
              title: 'Parkplätze',
              headerShown: false,
              tabBarIcon: ({color}) => <IconSymbol size={28} name="car.fill" color={color}/>,
            }}
        />
        {/* (Chatbot) */}
        <Tabs.Screen
            name="chat"
            options={{
              title: 'Chatbot',
              tabBarIcon: ({color}) => (
                  <IconSymbol size={24} name="bubble.left.and.bubble.right.fill" color={color}/>
              ),
            }}
        />
      </Tabs>
  );
}
