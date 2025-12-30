import React, { useState, useRef } from "react";
import { View, StyleSheet, Pressable, Platform, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { ScanStackParamList } from "@/navigation/ScanStackNavigator";
import { API } from "@/lib/api";

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<ScanStackParamList>>();
  
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing) return;

    setIsCapturing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.8,
      });

      if (photo?.base64) {
        await processImage(photo.uri, photo.base64);
      }
    } catch (error) {
      console.error("Failed to capture:", error);
      Alert.alert("Error", "Failed to capture photo. Please try again.");
    } finally {
      setIsCapturing(false);
    }
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.base64) {
        setIsCapturing(true);
        await processImage(result.assets[0].uri, result.assets[0].base64);
        setIsCapturing(false);
      }
    } catch (error) {
      console.error("Failed to pick image:", error);
      Alert.alert("Error", "Failed to select image. Please try again.");
    }
  };

  const processImage = async (imageUri: string, base64: string) => {
    try {
      const response = await API.scanning.estimateFromImage(base64);
      
      if (response.ok) {
        const data = await response.json();
        navigation.navigate("AddProduct", {
          scannedData: {
            name: data.name || data.productName || "Unknown Product",
            brand: data.brand,
            category: data.category,
            imageUri,
            ...data,
          },
        });
      } else {
        navigation.navigate("AddProduct", {
          scannedData: {
            name: "Unknown Product",
            imageUri,
          },
        });
      }
    } catch (error) {
      console.error("Failed to identify product:", error);
      navigation.navigate("AddProduct", {
        scannedData: {
          name: "Unknown Product",
          imageUri,
        },
      });
    }
  };

  if (!permission) {
    return <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: theme.backgroundRoot }]}>
        <Feather name="camera-off" size={64} color={theme.textSecondary} />
        <ThemedText type="h4" style={styles.permissionTitle}>
          Camera Access Required
        </ThemedText>
        <ThemedText type="body" style={[styles.permissionText, { color: theme.textSecondary }]}>
          We need camera access to scan your products and identify them with AI.
        </ThemedText>
        <Button onPress={requestPermission} style={styles.permissionButton}>
          Enable Camera
        </Button>
        {Platform.OS !== "web" && !permission.canAskAgain ? (
          <ThemedText type="small" style={[styles.settingsHint, { color: theme.textSecondary }]}>
            Please enable camera access in Settings
          </ThemedText>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        flash={flashEnabled ? "on" : "off"}
      />

      <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <Pressable
          style={styles.headerButton}
          onPress={() => navigation.goBack()}
        >
          <BlurView intensity={80} tint={isDark ? "dark" : "light"} style={styles.blurButton}>
            <Feather name="x" size={24} color={theme.text} />
          </BlurView>
        </Pressable>

        <Pressable
          style={styles.headerButton}
          onPress={() => setFlashEnabled(!flashEnabled)}
        >
          <BlurView intensity={80} tint={isDark ? "dark" : "light"} style={styles.blurButton}>
            <Feather name={flashEnabled ? "zap" : "zap-off"} size={24} color={theme.text} />
          </BlurView>
        </Pressable>
      </View>

      <View style={styles.reticle}>
        <View style={[styles.corner, styles.topLeft, { borderColor: theme.accent }]} />
        <View style={[styles.corner, styles.topRight, { borderColor: theme.accent }]} />
        <View style={[styles.corner, styles.bottomLeft, { borderColor: theme.accent }]} />
        <View style={[styles.corner, styles.bottomRight, { borderColor: theme.accent }]} />
      </View>

      <View style={[styles.bottomSheet, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <BlurView intensity={90} tint={isDark ? "dark" : "light"} style={styles.bottomSheetContent}>
          <ThemedText type="small" style={[styles.hint, { color: theme.textSecondary }]}>
            Center the product label in frame
          </ThemedText>

          <View style={styles.actions}>
            <Pressable style={styles.galleryButton} onPress={handlePickImage}>
              <Feather name="image" size={24} color={theme.text} />
            </Pressable>

            <Pressable
              style={[styles.captureButton, { borderColor: theme.accent }]}
              onPress={handleCapture}
              disabled={isCapturing}
            >
              {isCapturing ? (
                <ActivityIndicator color={theme.accent} size="large" />
              ) : (
                <View style={[styles.captureInner, { backgroundColor: theme.accent }]} />
              )}
            </Pressable>

            <View style={styles.galleryButton} />
          </View>
        </BlurView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing["2xl"],
  },
  permissionTitle: {
    marginTop: Spacing.xl,
    textAlign: "center",
  },
  permissionText: {
    textAlign: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  permissionButton: {
    width: "100%",
  },
  settingsHint: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    zIndex: 10,
  },
  headerButton: {
    width: 44,
    height: 44,
  },
  blurButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  reticle: {
    position: "absolute",
    top: "25%",
    left: "10%",
    right: "10%",
    height: "35%",
  },
  corner: {
    position: "absolute",
    width: 30,
    height: 30,
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: BorderRadius.xs,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: BorderRadius.xs,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: BorderRadius.xs,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: BorderRadius.xs,
  },
  bottomSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomSheetContent: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    paddingTop: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    overflow: "hidden",
  },
  hint: {
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingBottom: Spacing.lg,
  },
  galleryButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  captureInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
});
