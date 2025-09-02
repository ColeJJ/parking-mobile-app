import React, {useState, useEffect} from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
  Switch,
  ScrollView,
  SafeAreaView,
  Platform
} from "react-native";
import {Ionicons, MaterialCommunityIcons} from "@expo/vector-icons";
import {useAuth} from "@/contexts/AuthContext";
import {useRouter, useNavigation} from "expo-router";
import {useColorScheme} from "react-native";

export default function AccountScreen() {
  const {logout, token, sub} = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const systemScheme = useColorScheme();
  const [darkMode, setDarkMode] = useState(systemScheme === 'dark');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    navigation.setOptions({
      title: 'Account',
      headerShown: true,
      headerShadowVisible: false,
      headerBackTitleVisible: false,
      headerLeft: () => (
        <TouchableOpacity 
          onPress={() => router.back()} 
          style={{marginLeft: 16}}
        >
          <Ionicons name="chevron-back" size={24} color="#007AFF"/>
        </TouchableOpacity>
      ),
    });
  }, [navigation, router]);

  // init fetch
  useEffect(() => {
    getUser();
  }, []);

  const user_req_url = Platform.OS === 'ios'
      ? 'http://localhost:8080/api/v1/getAuthInfo'
      : 'http://10.0.2.2:8080/api/v1/getAuthInfo';

  const getUser = async () => {
    try {
      if (!sub || !token) return;
      setLoading(true);
      setError(null);

      const res = await fetch(user_req_url + '?username=' + encodeURIComponent(sub), {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        }
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Fehler beim Laden des Benutzers (${res.status}): ${text}`);
      }

      const user_resp: UserResponse = await res.json();
      setUser(user_resp.data);
    } catch (e: any) {
      setError(e?.message || 'Unbekannter Fehler');
    } finally {
      setLoading(false);
    }
  };


  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)/login");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileSection}>
          <Image
            source={{uri: 'https://i.pravatar.cc/150?img=68'}}
            style={styles.avatar}
          />
          <Text style={styles.profileName}>
            {loading ? 'Laden...' : (user?.name || sub || 'Unbekannt')}
          </Text>
          <Text style={styles.profileEmail}>
            {loading ? '' : (user?.email || '')}
          </Text>
          {!!error && (
            <Text style={{ color: '#EF4444' }}>{error}</Text>
          )}
        </View>

        <View style={styles.card}>
          <TouchableOpacity style={styles.rowItem} activeOpacity={0.8}>
            <Ionicons name="bookmark" size={20} color="#111827"/>
            <Text style={styles.rowText}>Meine Favoriten</Text>
            <Ionicons name="chevron-forward" size={20} color="#6B7280"/>
          </TouchableOpacity>
          <View style={styles.divider}/>
          <TouchableOpacity style={styles.rowItem} activeOpacity={0.8}>
            <MaterialCommunityIcons name="calendar-month-outline" size={20} color="#111827"/>
            <Text style={styles.rowText}>Meine Reservierungen</Text>
            <Ionicons name="chevron-forward" size={20} color="#6B7280"/>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Einstellungen</Text>
        <View style={styles.card}>
          <View style={styles.rowItem}>
            <Ionicons name="moon" size={20} color="#111827"/>
            <Text style={styles.rowText}>Dunkelmodus</Text>
            <View style={{flex: 1}}/>
            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              thumbColor={darkMode ? '#fff' : '#fff'}
              trackColor={{false: '#CBD5E1', true: '#334155'}}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 16,
    gap: 16,
  },
  profileSection: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  profileEmail: {
    color: '#6B7280',
  },
  card: {
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  rowText: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#D1D5DB',
    marginVertical: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginTop: 8,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: '#fff',
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '700',
  },
});
