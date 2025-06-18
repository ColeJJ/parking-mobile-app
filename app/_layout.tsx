import {DarkTheme, DefaultTheme, ThemeProvider} from '@react-navigation/native';
import {useFonts} from 'expo-font';
import {Stack, router} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {StatusBar} from 'expo-status-bar';
import {useEffect} from 'react';
import {View, ActivityIndicator, StyleSheet} from 'react-native';
import 'react-native-reanimated';

import {useColorScheme} from '@/hooks/useColorScheme';
import {AuthProvider, useAuth} from '@/contexts/AuthContext';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

// Layout Content with Auth-Logic
function RootLayoutContent() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });
  const {sub, isLoading} = useAuth();

  // hide SplashScreen as long as fonts are loading
  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  // Auth-based navigation
  useEffect(() => {
    if (loaded && !isLoading) {
      if (sub) {
        router.replace('/(tabs)');
      } else {
        // @ts-ignore
        router.replace('/(auth)/login');
      }
    }
  }, [sub, isLoading, loaded]);

  // wait until fonts are loade
  if (!loaded) {
    return null;
  }

  // Loading screen during auth check
  if (isLoading) {
    return (
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF"/>
          </View>
          <StatusBar style="auto"/>
        </ThemeProvider>
    );
  }

  return (
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(auth)" options={{headerShown: false}}/>
          <Stack.Screen name="(tabs)" options={{headerShown: false}}/>
          <Stack.Screen name="+not-found"/>
        </Stack>
        <StatusBar style="auto"/>
      </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
      <AuthProvider>
        <RootLayoutContent/>
      </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
});