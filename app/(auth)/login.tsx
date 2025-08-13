import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { Ionicons } from '@expo/vector-icons';
import {router} from 'expo-router';
import {useAuth} from '@/contexts/AuthContext';

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const {login} = useAuth();

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Fehler', 'Bitte fülle alle Felder aus.');
      return;
    }

    setIsLoading(true);

    try {
      const success = await login(username.trim(), password);

      if (success) {
        // Nach erfolgreichem Login zu den Tabs navigieren
        router.replace('/(tabs)');
      } else {
        Alert.alert(
            'Login fehlgeschlagen',
            'Benutzername oder Passwort ist falsch. Bitte versuche es erneut.'
        );
      }
    } catch (error) {
      Alert.alert(
          'Fehler',
          'Ein unerwarteter Fehler ist aufgetreten. Bitte versuche es später erneut.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
      <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
            contentContainerStyle={styles.scrollContainer}
            keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            <Text style={styles.title}>Let’s park!</Text>

            <View style={styles.socialRow}>
              <TouchableOpacity style={styles.socialButton} activeOpacity={0.9}
                                onPress={() => Alert.alert('Info', 'Google Login noch nicht implementiert')}
              >
                <FontAwesome name="google" size={22} color="#0F172A" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialButton} activeOpacity={0.9}
                                onPress={() => Alert.alert('Info', 'Apple Login noch nicht implementiert')}
              >
                <Ionicons name="logo-apple" size={24} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>oder</Text>
              <View style={styles.divider} />
            </View>

            <View style={styles.inputContainer}>
              <TextInput
                  style={styles.input}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Benutzername..."
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                  placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.inputContainer}>
              <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Passwort..."
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                  placeholderTextColor="#94A3B8"
              />
            </View>

            <TouchableOpacity
                style={styles.forgotPasswordButton}
                onPress={() => Alert.alert('Info', 'Forgot Password ist noch nicht implementiert')}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
                onPress={handleLogin}
                disabled={isLoading}
            >
              {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small"/>
              ) : (
                  <Text style={styles.loginButtonText}>Anmelden</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.registerButton}
                onPress={() => router.push('/views/register')}
                disabled={isLoading}
            >
              <Text style={styles.registerButtonText}>Registrieren</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  formContainer: {
    backgroundColor: 'transparent',
    paddingVertical: 12,
    gap: 16,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 20,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 16,
    justifyContent: 'center',
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
    height: 54,
    borderRadius: 8,
    paddingHorizontal: 28,
  },
  dividerRow: {
    marginTop: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#CBD5E1',
  },
  dividerText: {
    color: '#475569',
    fontWeight: '600',
  },
  inputContainer: {
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#EDF2F7',
    color: '#0F172A',
  },
  loginButton: {
    backgroundColor: '#0B1220',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  loginButtonDisabled: {
    backgroundColor: '#1F2937',
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  forgotPasswordButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  forgotPasswordText: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
  },
  registerButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});