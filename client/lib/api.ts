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
    
    signup: (email: string, password: string, firstName?: string, lastName?: string) =>
      apiRequest("POST", "/api/mobile/auth/signup", { email, password, firstName, lastName }, false),
    
    googleAuth: (googleToken: string) =>
      apiRequest("POST", "/api/mobile/auth/google", { token: googleToken }, false),
    
    refresh: (refreshToken: string) =>
      apiRequest("POST", "/api/mobile/auth/refresh", { refreshToken }, false),
    
    me: () =>
      apiRequest("GET", "/api/mobile/auth/me"),
  },
  
  products: {
    getCatalog: () =>
      apiRequest("GET", "/api/products"),
    
    search: (query: string) =>
      apiRequest("GET", `/api/products/search?q=${encodeURIComponent(query)}`),
    
    findOrCreate: (productData: any) =>
      apiRequest("POST", "/api/products/find-or-create", productData),
    
    identify: (base64Image: string) =>
      apiRequest("POST", "/api/products/identify", { image: base64Image }),
  },
  
  userProducts: {
    getAll: () =>
      apiRequest("GET", "/api/user-products"),
    
    get: (id: string) =>
      apiRequest("GET", `/api/user-products/${id}`),
    
    create: (productData: any) =>
      apiRequest("POST", "/api/user-products", productData),
    
    update: (id: string, productData: any) =>
      apiRequest("PATCH", `/api/user-products/${id}`, productData),
    
    delete: (id: string) =>
      apiRequest("DELETE", `/api/user-products/${id}`),
    
    logConsumption: (id: string, consumptionData: any) =>
      apiRequest("POST", `/api/user-products/${id}/consumptions`, consumptionData),
    
    getConsumptions: (id: string) =>
      apiRequest("GET", `/api/user-products/${id}/consumptions`),
    
    logUsage: (id: string, usageData: any) =>
      apiRequest("POST", `/api/user-products/${id}/usage`, usageData),
  },
  
  scanning: {
    barcodeLookup: (barcode: string) =>
      apiRequest("POST", "/api/barcode/lookup", { barcode }),
    
    extractFromUrl: (url: string) =>
      apiRequest("POST", "/api/extract-product", { url }),
  },
  
  calibration: {
    startSession: (sessionData: any) =>
      apiRequest("POST", "/api/calibration/session", sessionData),
    
    calculate: (data: any) =>
      apiRequest("POST", "/api/calibration/calculate", data),
    
    categorize: (data: any) =>
      apiRequest("POST", "/api/calibration/categorize", data),
    
    store: (data: any) =>
      apiRequest("POST", "/api/calibration/store", data),
  },
  
  points: {
    getSummary: () =>
      apiRequest("GET", "/api/points/summary"),
    
    getTransactions: () =>
      apiRequest("GET", "/api/points/transactions"),
    
    redeem: (amount: number) =>
      apiRequest("POST", "/api/points/redeem", { amount }),
    
    getPendingBreakdown: () =>
      apiRequest("GET", "/api/points/pending-breakdown"),
  },
  
  user: {
    updateTimezone: (timezone: string) =>
      apiRequest("PATCH", "/api/user/timezone", { timezone }),
    
    updateProfile: (profileData: any) =>
      apiRequest("PATCH", "/api/user/profile", profileData),
  },
};
