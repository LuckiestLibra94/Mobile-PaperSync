import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

interface Product {
  id: string;
  name: string;
  brand?: string;
  category?: string;
  imageUrl?: string;
  currentStock: number;
  estimatedDaysRemaining?: number;
}

interface ProductCardProps {
  product: Product;
  onPress?: () => void;
}

const springConfig: WithSpringConfig = {
  damping: 15,
  mass: 0.3,
  stiffness: 150,
  overshootClamping: true,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function getStockColor(stock: number, theme: any) {
  if (stock >= 50) return theme.success;
  if (stock >= 20) return theme.warning;
  return theme.error;
}

function getStockLabel(stock: number) {
  if (stock >= 50) return "Plenty";
  if (stock >= 20) return "Getting Low";
  return "Running Out";
}

function getStockBgColor(stock: number, isDark: boolean) {
  if (stock >= 50) return isDark ? "rgba(34, 197, 94, 0.15)" : "rgba(34, 197, 94, 0.1)";
  if (stock >= 20) return isDark ? "rgba(194, 65, 12, 0.15)" : "rgba(194, 65, 12, 0.1)";
  return isDark ? "rgba(220, 38, 38, 0.15)" : "rgba(220, 38, 38, 0.1)";
}

export function ProductCard({ product, onPress }: ProductCardProps) {
  const { theme, isDark } = useTheme();
  const scale = useSharedValue(1);

  const stockColor = getStockColor(product.currentStock, theme);
  const stockBgColor = getStockBgColor(product.currentStock, isDark);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, springConfig);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig);
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        Shadows.sm,
        { 
          backgroundColor: theme.backgroundDefault,
          borderColor: isDark ? "#1F2329" : theme.border,
        },
        animatedStyle,
      ]}
    >
      <View style={[styles.imageContainer, { backgroundColor: theme.backgroundSecondary }]}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            contentFit="cover"
          />
        ) : (
          <Feather name="package" size={28} color={theme.textSecondary} />
        )}
      </View>

      <View style={styles.content}>
        <ThemedText type="body" style={styles.name} numberOfLines={1}>
          {product.name}
        </ThemedText>
        {product.brand ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }} numberOfLines={1}>
            {product.brand}
          </ThemedText>
        ) : null}
        
        <View style={styles.stockContainer}>
          <View style={[styles.progressBar, { backgroundColor: theme.backgroundSecondary }]}>
            <View
              style={[
                styles.progressFill,
                { backgroundColor: stockColor, width: `${Math.min(100, product.currentStock)}%` },
              ]}
            />
          </View>
          <View style={[styles.statusBadge, { backgroundColor: stockBgColor }]}>
            <ThemedText type="caption" style={{ color: stockColor, fontWeight: "600" }}>
              {getStockLabel(product.currentStock)}
            </ThemedText>
          </View>
        </View>
      </View>

      <View style={styles.rightContent}>
        {product.estimatedDaysRemaining !== undefined ? (
          <View style={styles.daysContainer}>
            <ThemedText type="h4" style={{ color: stockColor }}>
              {product.estimatedDaysRemaining}
            </ThemedText>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              days
            </ThemedText>
          </View>
        ) : null}
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.base,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  imageContainer: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  content: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  name: {
    fontWeight: "600",
    marginBottom: 2,
  },
  stockContainer: {
    marginTop: Spacing.xs,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    marginBottom: Spacing.xs,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  rightContent: {
    alignItems: "flex-end",
    marginLeft: Spacing.sm,
  },
  daysContainer: {
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
});
