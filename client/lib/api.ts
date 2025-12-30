import AsyncStorage from "@react-native-async-storage/async-storage";

const API_BASE_URL = __DEV__ 
  ? "https://9bc0f65d-c035-4fee-8e6f-a80fb025aea1-00-ay8xy3w7nvs8.spock.replit.dev"
  : "https://consume-mate.replit.app";

const STORAGE_KEYS = {
  ACCESS_TOKEN: "@consumemate_access_token",
  REFRESH_TOKEN: "@consumemate_refresh_token",
};

export function getApiUrl(): string {
  return API_BASE_URL;
}

async function getAccessToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
}

async function getRefreshToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
  await AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
}

export async function clearTokens(): Promise<void> {
  await AsyncStorage.multiRemove([STORAGE_KEYS.ACCESS_TOKEN, STORAGE_KEYS.REFRESH_TOKEN]);
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/mobile/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      await clearTokens();
      return null;
    }

    const data = await response.json();
    await saveTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch (error) {
    console.error("Failed to refresh token:", error);
    return null;
  }
}

export async function apiRequest(
  method: string,
  endpoint: string,
  data?: unknown,
  requiresAuth: boolean = true
): Promise<Response> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: Record<string, string> = {};
  if (data) {
    headers["Content-Type"] = "application/json";
  }

  if (requiresAuth) {
    let accessToken = await getAccessToken();
    
    if (accessToken) {
      headers["Authorization"] = `Bearer ${accessToken}`;
    }
  }

  let response = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  });

  if (response.status === 401 && requiresAuth) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers["Authorization"] = `Bearer ${newToken}`;
      response = await fetch(url, {
        method,
        headers,
        body: data ? JSON.stringify(data) : undefined,
      });
    }
  }

  return response;
}

export const API = {
  auth: {
    login: (email: string, password: string) =>
      apiRequest("POST", "/api/mobile/auth/login", { email, password }, false),
    
    signup: (username: string, email: string, password: string) =>
      apiRequest("POST", "/api/mobile/auth/signup", { username, email, password }, false),
    
    googleAuth: (googleToken: string) =>
      apiRequest("POST", "/api/mobile/auth/google", { token: googleToken }, false),
    
    refresh: (refreshToken: string) =>
      apiRequest("POST", "/api/mobile/auth/refresh", { refreshToken }, false),
    
    me: () =>
      apiRequest("GET", "/api/mobile/auth/me"),
  },
  
  products: {
    getAll: () =>
      apiRequest("GET", "/api/user-products"),
    
    create: (productData: any) =>
      apiRequest("POST", "/api/products", productData),
    
    findOrCreate: (productData: any) =>
      apiRequest("POST", "/api/products/find-or-create", productData),
    
    update: (id: string, productData: any) =>
      apiRequest("PATCH", `/api/products/${id}`, productData),
    
    delete: (id: string) =>
      apiRequest("DELETE", `/api/products/${id}`),
    
    search: (query: string) =>
      apiRequest("GET", `/api/products/search?q=${encodeURIComponent(query)}`),
  },
  
  scanning: {
    barcodeLookup: (barcode: string) =>
      apiRequest("POST", "/api/barcode/lookup", { barcode }),
    
    estimateFromImage: (base64Image: string) =>
      apiRequest("POST", "/api/estimate", { image: base64Image }),
    
    extractFromUrl: (url: string) =>
      apiRequest("POST", "/api/extract-product", { url }),
    
    getScanHistory: () =>
      apiRequest("GET", "/api/scan-results"),
  },
  
  consumption: {
    log: (consumptionData: any) =>
      apiRequest("POST", "/api/consumption", consumptionData),
    
    startCalibration: (sessionData: any) =>
      apiRequest("POST", "/api/calibration/session", sessionData),
  },
};
