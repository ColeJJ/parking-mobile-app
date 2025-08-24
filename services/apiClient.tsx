import AsyncStorage from '@react-native-async-storage/async-storage';

// todo: global definieren
interface RefreshResponse {
  username: string;
  refreshToken: string;
  accessToken: string;
}

// Storage Keys (same as in AuthContext)
// todo: global definieren
const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const SUB_KEY = 'sub';

// Basis-URL für dein Backend
const BASE_URL = 'http://localhost:8080';

export const apiClient = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const access_token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);

  // expand Headers with authorization
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
    ...(access_token && {Authorization: `Bearer ${access_token}`}),
  };

  const fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;

  let response = await fetch(fullUrl, {
    ...options,
    headers,
  });

  // IF 401 (Unauthorized), try to refresh access_token
  if (response.status === 401 && access_token) {
    const refreshed = await refreshToken();

    if (refreshed) {
      const newToken = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
      const newHeaders = {
        ...headers,
        Authorization: `Bearer ${newToken}`,
      };

      response = await fetch(fullUrl, {
        ...options,
        headers: newHeaders,
      });
    }
  }

  return response;
};

// Token erneuern
const refreshToken = async (): Promise<boolean> => {
  try {
    const refreshTokenValue = await AsyncStorage.getItem(REFRESH_TOKEN_KEY);

    if (!refreshTokenValue) {
      return false;
    }

    const response = await fetch(`${BASE_URL}/api/v1/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({refreshToken: refreshTokenValue}),
    });

    if (!response.ok) {
      await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, SUB_KEY]);
      return false;
    }

    const data: RefreshResponse = await response.json();
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);

    return true;
  } catch (error) {
    console.error('Fehler beim Token-Refresh:', error);
    await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, SUB_KEY]);
    return false;
  }
};

// Convenience-Function for different HTTP-Methods
export const api = {
  get: (url: string, options?: RequestInit) =>
      apiClient(url, {method: 'GET', ...options}),

  post: (url: string, data?: any, options?: RequestInit) =>
      apiClient(url, {
        method: 'POST',
        body: data ? JSON.stringify(data) : undefined,
        ...options
      }),

  put: (url: string, data?: any, options?: RequestInit) =>
      apiClient(url, {
        method: 'PUT',
        body: data ? JSON.stringify(data) : undefined,
        ...options
      }),

  delete: (url: string, options?: RequestInit) =>
      apiClient(url, {method: 'DELETE', ...options}),
};

// Beispiel für die Verwendung:
// const response = await api.get('/user/profile');
// const data = await response.json();
