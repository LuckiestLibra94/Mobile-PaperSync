import React, { useState, useEffect } from "react";
import { View, StyleSheet, Image, Pressable, ActivityIndicator, Alert, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import Constants from "expo-constants";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { TextInput } from "@/components/TextInput";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius } from "@/constants/theme";

WebBrowser.maybeCompleteAuthSession();

type AuthMode = "login" | "signup";

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const { login, signup, loginWithGoogle } = useAuth();
  
  const [mode, setMode] = useState<AuthMode>("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    expoClientId: googleClientId,
    iosClientId: googleClientId,
    androidClientId: googleClientId,
    webClientId: googleClientId,
  });

  useEffect(() => {
    if (response?.type === "success") {
      const { id_token } = response.params;
      handleGoogleSignIn(id_token);
    } else if (response?.type === "error") {
      setIsGoogleLoading(false);
      Alert.alert("Error", "Google sign-in failed. Please try again.");
    }
  }, [response]);

  const handleGoogleSignIn = async (idToken: string) => {
    try {
      await loginWithGoogle(idToken);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Google authentication failed");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGooglePress = () => {
    if (!googleClientId) {
      Alert.alert("Configuration Error", "Google Client ID is not configured. Please check your setup.");
      return;
    }
    setIsGoogleLoading(true);
    promptAsync();
  };

  const handleSubmit = async () => {
    if (!email.trim()) {
      Alert.alert("Error", "Please enter your email");
      return;
    }
    if (!password.trim()) {
      Alert.alert("Error", "Please enter your password");
      return;
    }

    setIsLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await signup(email, password, firstName.trim() || undefined, lastName.trim() || undefined);
      }
    } catch (error: any) {
      Alert.alert("Error", error.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setMode(mode === "login" ? "signup" : "login");
    setFirstName("");
    setLastName("");
    setEmail("");
    setPassword("");
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + Spacing["2xl"], paddingBottom: insets.bottom + Spacing.xl },
      ]}
    >
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/icon.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <ThemedText type="h4" style={{ color: theme.accent, marginBottom: Spacing.sm }}>
          consume-mate
        </ThemedText>
        <ThemedText type="h2" style={styles.title}>
          {mode === "login" ? "Welcome Back" : "Create Account"}
        </ThemedText>
        <ThemedText type="body" style={[styles.subtitle, { color: theme.textSecondary }]}>
          {mode === "login"
            ? "Sign in to continue tracking"
            : "Track. Reorder. Get Rewarded."}
        </ThemedText>
      </View>

      <View style={styles.form}>
        {mode === "signup" ? (
          <View style={styles.nameRow}>
            <View style={styles.nameField}>
              <TextInput
                label="First Name"
                value={firstName}
                onChangeText={setFirstName}
                placeholder="First name"
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>
            <View style={styles.nameField}>
              <TextInput
                label="Last Name"
                value={lastName}
                onChangeText={setLastName}
                placeholder="Last name"
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>
          </View>
        ) : null}

        <TextInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <View style={styles.passwordContainer}>
          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
          />
          <Pressable
            style={styles.eyeButton}
            onPress={() => setShowPassword(!showPassword)}
          >
            <Feather
              name={showPassword ? "eye-off" : "eye"}
              size={20}
              color={theme.textSecondary}
            />
          </Pressable>
        </View>

        {mode === "login" ? (
          <Pressable style={styles.forgotPassword}>
            <ThemedText type="small" style={{ color: theme.accent }}>
              Forgot password?
            </ThemedText>
          </Pressable>
        ) : null}

        <Button onPress={handleSubmit} disabled={isLoading} style={styles.submitButton} size="lg">
          {isLoading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            mode === "login" ? "Sign In" : "Create Account"
          )}
        </Button>
      </View>

      <View style={styles.divider}>
        <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
        <ThemedText type="small" style={[styles.dividerText, { color: theme.textSecondary }]}>
          or continue with
        </ThemedText>
        <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
      </View>

      <View style={styles.socialButtons}>
        <Pressable
          style={[styles.socialButton, { backgroundColor: theme.backgroundDefault, borderColor: isDark ? "#1F2329" : theme.border }]}
          onPress={() => Alert.alert("Coming Soon", "Apple Sign-In will be available soon")}
        >
          <Feather name="smartphone" size={22} color={theme.text} />
          <ThemedText type="small" style={{ marginLeft: Spacing.sm, fontWeight: "500" }}>Apple</ThemedText>
        </Pressable>
        <Pressable
          style={[styles.socialButton, { backgroundColor: theme.backgroundDefault, borderColor: isDark ? "#1F2329" : theme.border }]}
          onPress={handleGooglePress}
          disabled={isGoogleLoading || !request}
        >
          {isGoogleLoading ? (
            <ActivityIndicator size="small" color={theme.text} />
          ) : (
            <>
              <Feather name="mail" size={22} color={theme.text} />
              <ThemedText type="small" style={{ marginLeft: Spacing.sm, fontWeight: "500" }}>Google</ThemedText>
            </>
          )}
        </Pressable>
      </View>

      <View style={styles.footer}>
        <ThemedText type="body" style={{ color: theme.textSecondary }}>
          {mode === "login" ? "Don't have an account? " : "Already have an account? "}
        </ThemedText>
        <Pressable onPress={toggleMode}>
          <ThemedText type="body" style={{ color: theme.accent, fontWeight: "600" }}>
            {mode === "login" ? "Sign Up" : "Sign In"}
          </ThemedText>
        </Pressable>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  logo: {
    width: 72,
    height: 72,
    marginBottom: Spacing.md,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  subtitle: {
    textAlign: "center",
  },
  form: {
    gap: Spacing.base,
    marginBottom: Spacing.xl,
  },
  nameRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  nameField: {
    flex: 1,
  },
  passwordContainer: {
    position: "relative",
  },
  eyeButton: {
    position: "absolute",
    right: Spacing.base,
    top: 38,
    padding: Spacing.sm,
  },
  forgotPassword: {
    alignSelf: "flex-end",
    marginTop: -Spacing.xs,
  },
  submitButton: {
    marginTop: Spacing.sm,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    paddingHorizontal: Spacing.base,
  },
  socialButtons: {
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.md,
    marginBottom: Spacing["2xl"],
  },
  socialButton: {
    flex: 1,
    flexDirection: "row",
    height: 48,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: "auto",
  },
});
