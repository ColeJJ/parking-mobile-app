import React, {useState, useEffect} from 'react';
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
import {router, useNavigation} from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const navigation = useNavigation();

  // E-Mail-Validierung
  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (text.trim() === '') {
      setEmailError('');
    } else if (!validateEmail(text)) {
      setEmailError('Email Addresse ungültig');
    } else {
      setEmailError('');
    }
  };

  // Passwort-Validierung
  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (text.trim() === '') {
      setPasswordError('');
    } else if (text.length < 6) {
      setPasswordError('Mindestlänge 6 Zeichen');
    } else {
      setPasswordError('');
    }
  };

  // Prüfe ob alle Felder gültig sind
  const isFormValid = () => {
    return username.trim() !== '' && 
           password.trim() !== '' && 
           name.trim() !== '' && 
           email.trim() !== '' && 
           emailError === '' &&
           passwordError === '';
  };

  useEffect(() => {
    navigation.setOptions({
      title: '',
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

  const handleRegister = async () => {
    // Validierung
    if (!username.trim() || !password.trim() || !name.trim() || !email.trim()) {
      Alert.alert('Fehler', 'Bitte fülle alle Felder aus.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Fehler', 'Das Passwort muss mindestens 6 Zeichen lang sein.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8080/api/v1/user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
          name: name.trim(),
          email: email.trim(),
        }),
      });

      if (response.ok) {
        Alert.alert(
          'Erfolg',
          'Account erfolgreich erstellt! Du kannst dich jetzt einloggen.',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/(auth)/login'),
            },
          ]
        );
      } else {
        Alert.alert('Fehler', 'Der User konnte nicht registriert werden.');
      }
    } catch (error) {
      Alert.alert('Fehler', 'Der User konnte nicht registriert werden.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.formContainer}>
          <Text style={styles.title}>Account erstellen</Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={[
                styles.input,
                emailError ? styles.inputError : null
              ]}
              value={email}
              onChangeText={handleEmailChange}
              placeholder="Email Addresse"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              editable={!isLoading}
              placeholderTextColor="#94A3B8"
            />
            {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="Benutzername"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isLoading}
              placeholderTextColor="#94A3B8"
            />
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={[
                styles.input,
                passwordError ? styles.inputError : null
              ]}
              value={password}
              onChangeText={handlePasswordChange}
              placeholder="Passwort"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isLoading}
              placeholderTextColor="#94A3B8"
            />
            {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Voller Name"
              autoCapitalize="words"
              autoCorrect={false}
              editable={!isLoading}
              placeholderTextColor="#94A3B8"
            />
          </View>

          <TouchableOpacity
            style={[styles.registerButton, isLoading && styles.registerButtonDisabled]}
            onPress={handleRegister}
            disabled={isLoading || !isFormValid()}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small"/>
            ) : (
              <Text style={styles.registerButtonText}>Registrieren</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.legalText}>
            By creating an account or signing you agree to our{' '}
            <Text style={styles.linkText}>Terms and Conditions</Text>
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    minHeight: '100%',
  },
  formContainer: {
    backgroundColor: 'transparent',
    paddingVertical: 12,
    gap: 16,
    width: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 20,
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
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
  },
  inputError: {
    borderColor: 'red',
    borderWidth: 2,
  },
  registerButton: {
    backgroundColor: '#0B1220',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  registerButtonDisabled: {
    backgroundColor: '#1F2937',
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  legalText: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
  },
  linkText: {
    textDecorationLine: 'underline',
    color: '#0B1220',
    fontWeight: '600',
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    marginTop: 4,
  },
});
