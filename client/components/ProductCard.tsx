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
import { Spacing, BorderRadius } from "@/constants/theme";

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

export function ProductCard({ product, onPress }: ProductCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const stockColor = getStockColor(product.currentStock, theme);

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
        { backgroundColor: theme.backgroundDefault },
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
          <Feather name="package" size={32} color={theme.textSecondary} />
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
          <ThemedText type="caption" style={{ color: stockColor }}>
            {getStockLabel(product.currentStock)}
          </ThemedText>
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
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  imageContainer: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.xs,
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
    height: 4,
    borderRadius: 2,
    marginBottom: Spacing.xs,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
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
