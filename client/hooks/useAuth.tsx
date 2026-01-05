import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API, saveTokens, clearTokens } from "@/lib/api";

export interface User {
  id: string;
  email: string;
  name: string | null;
  profileImageUrl: string | null;
  isAdmin?: boolean;
}

interface PointsSummary {
  currentBalance: number;
  lifetimeEarned: number;
  pendingPoints: number;
  cashValue: number;
}

interface AuthContextType {
  user: User | null;
  points: PointsSummary | null;
  isLoading: boolean;
  hasSeenOnboarding: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, firstName?: string, lastName?: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  refreshUser: () => Promise<void>;
  refreshPoints: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USER: "@consumemate_user",
  ONBOARDING: "@consumemate_onboarding",
  POINTS: "@consumemate_points",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [points, setPoints] = useState<PointsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(true);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const [storedUser, onboardingComplete, storedPoints] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.USER),
        AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING),
        AsyncStorage.getItem(STORAGE_KEYS.POINTS),
      ]);

      if (storedUser) {
        setUser(JSON.parse(storedUser));
        refreshUser();
        refreshPoints();
      }

      if (storedPoints) {
        setPoints(JSON.parse(storedPoints));
      }

      setHasSeenOnboarding(onboardingComplete === "true");
    } catch (error) {
      console.error("Failed to load auth:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const response = await API.auth.me();
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
      }
    } catch (error) {
      console.error("Failed to refresh user:", error);
    }
  };

  const refreshPoints = async () => {
    try {
      const response = await API.points.getSummary();
      if (response.ok) {
        const pointsData = await response.json();
        setPoints(pointsData);
        await AsyncStorage.setItem(STORAGE_KEYS.POINTS, JSON.stringify(pointsData));
      }
    } catch (error) {
      console.error("Failed to refresh points:", error);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await API.auth.login(email, password);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Login failed");
    }
    
    const data = await response.json();
    
    await saveTokens(data.accessToken, data.refreshToken);
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
    setUser(data.user);
    
    refreshPoints();
  };

  const signup = async (email: string, password: string, firstName?: string, lastName?: string) => {
    const response = await API.auth.signup(email, password, firstName, lastName);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Signup failed");
    }
    
    const data = await response.json();
    
    await saveTokens(data.accessToken, data.refreshToken);
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
    setUser(data.user);
    
    refreshPoints();
  };

  const loginWithGoogle = async (idToken: string) => {
    const response = await API.auth.googleAuth(idToken);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Google authentication failed");
    }
    
    const data = await response.json();
    
    await saveTokens(data.accessToken, data.refreshToken);
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
    setUser(data.user);
    
    refreshPoints();
  };

  const logout = async () => {
    try {
      await clearTokens();
      await AsyncStorage.multiRemove([STORAGE_KEYS.USER, STORAGE_KEYS.POINTS]);
      setUser(null);
      setPoints(null);
    } catch (error) {
      console.error("Failed to logout:", error);
    }
  };

  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING, "true");
      setHasSeenOnboarding(true);
    } catch (error) {
      console.error("Failed to save onboarding status:", error);
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        points,
        isLoading,
        hasSeenOnboarding,
        login,
        signup,
        loginWithGoogle,
        logout,
        completeOnboarding,
        updateUser,
        refreshUser,
        refreshPoints,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
