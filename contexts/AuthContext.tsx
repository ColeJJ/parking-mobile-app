import React, {createContext, useContext, useState, useEffect, ReactNode} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthContextType {
  sub: string | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<boolean>;
}

interface LoginResponse {
  code: number;
  status: string;
  data: {
    sub: string;
    access_token: string;
    refresh_token: string;
  }
}

interface RefreshResponse {
  code: number;
  status: string;
  data: {
    username: string;
    refreshToken: string;
    accessToken: string;
  }
}

// create Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Storage Keys
const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const SUB_KEY = 'sub';

// Provider Component
export const AuthProvider: React.FC<{ children: ReactNode }> = ({children}) => {
  const [sub, setSub] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Beim App-Start gespeicherte Daten laden
  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const [storedToken, storedRefreshToken, storedUser] = await Promise.all([
        AsyncStorage.getItem(ACCESS_TOKEN_KEY),
        AsyncStorage.getItem(REFRESH_TOKEN_KEY),
        AsyncStorage.getItem(SUB_KEY),
      ]);

      if (storedToken && storedRefreshToken && storedUser) {
        setToken(storedToken);
        setRefreshToken(storedRefreshToken);
        setSub(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Fehler beim Laden der Authentifizierungsdaten:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      // Hier deine Backend-URL eintragen
      const request = await fetch('http://localhost:8080/api/v1/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({username, password}),
      });

      if (!request.ok) {
        return false;
      }

      const resp: LoginResponse = await request.json();

      // save tokens information in client storage
      await Promise.all([
        AsyncStorage.setItem(ACCESS_TOKEN_KEY, resp.data.access_token),
        AsyncStorage.setItem(REFRESH_TOKEN_KEY, resp.data.refresh_token),
        AsyncStorage.setItem(SUB_KEY, JSON.stringify(resp.data.sub)),
      ]);

      setToken(resp.data.access_token);
      setRefreshToken(resp.data.refresh_token);
      setSub(resp.data.sub);

      return true;
    } catch (error) {
      console.error('Login-Fehler:', error);
      return false;
    }
  };

  const logout = async (): Promise<void> => {
    try {
      // Optional: Backend über Logout informieren
      if (token) {
        await fetch('http://localhost:8080/api/v1/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({'refresh_token': refreshToken, 'username': sub}),
        });
      }
    } catch (error) {
      console.error('Logout-Fehler:', error);
    } finally {
      // Lokale Daten löschen
      await Promise.all([
        AsyncStorage.removeItem(ACCESS_TOKEN_KEY),
        AsyncStorage.removeItem(REFRESH_TOKEN_KEY),
        AsyncStorage.removeItem(SUB_KEY),
      ]);

      setToken(null);
      setRefreshToken(null);
      setSub(null);
    }
  };

  const refreshAccessToken = async (): Promise<boolean> => {
    try {
      if (!refreshToken) return false;

      const request = await fetch('http://localhost:8080/api/v1/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({'refresh_token': refreshToken, 'username': sub}),
      });

      if (!request.ok) {
        return false;
      }

      const response: RefreshResponse = await request.json();

      await AsyncStorage.setItem(ACCESS_TOKEN_KEY, response.data.accessToken);
      setToken(response.data.accessToken);
      setRefreshToken(response.data.refreshToken);

      return true;
    } catch (error) {
      console.error('Token-Refresh-Fehler:', error);
      await logout();
      return false;
    }
  };

  const value: AuthContextType = {
    sub,
    token,
    refreshToken,
    isLoading,
    login,
    logout,
    refreshAccessToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook for easy usage
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
