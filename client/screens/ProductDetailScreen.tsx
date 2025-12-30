import React, { useState } from "react";
import { View, StyleSheet, Pressable, Alert, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import { HomeStackParamList } from "@/navigation/HomeStackNavigator";
import { API } from "@/lib/api";

type ProductDetailRouteProp = RouteProp<HomeStackParamList, "ProductDetail">;

interface Product {
  id: string;
  name: string;
  brand?: string;
  category?: string;
  imageUrl?: string;
  currentStock: number;
  estimatedDaysRemaining?: number;
  notes?: string;
}

function getStockColor(stock: number, theme: any) {
  if (stock >= 50) return theme.success;
  if (stock >= 20) return theme.warning;
  return theme.error;
}

export default function ProductDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<ProductDetailRouteProp>();
  const queryClient = useQueryClient();

  const productId = route.params.productId;

  const { data: product, isLoading } = useQuery<Product>({
    queryKey: ["product", productId],
    queryFn: async () => {
      const response = await API.products.getAll();
      if (!response.ok) throw new Error("Failed to fetch product");
      const data = await response.json();
      const products = data.products || data || [];
      return products.find((p: Product) => p.id === productId) || null;
    },
  });

  const [usageAmount, setUsageAmount] = useState(10);

  const logUsageMutation = useMutation({
    mutationFn: async () => {
      const response = await API.consumption.log({
        productId,
        amountUsed: usageAmount,
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || "Failed to log usage");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-products"] });
      queryClient.invalidateQueries({ queryKey: ["product", productId] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Usage logged successfully");
    },
    onError: (error: any) => {
      Alert.alert("Error", error.message || "Failed to log usage");
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async () => {
      const response = await API.products.delete(productId);
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || "Failed to delete product");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-products"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    },
    onError: (error: any) => {
      Alert.alert("Error", error.message || "Failed to delete product");
    },
  });

  const handleDelete = () => {
    Alert.alert(
      "Delete Product",
      "Are you sure you want to delete this product? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => deleteProductMutation.mutate() },
      ]
    );
  };

  if (isLoading || !product) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.backgroundRoot }]}>
        <ThemedText type="body">Loading...</ThemedText>
      </View>
    );
  }

  const stockColor = getStockColor(product.currentStock, theme);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      <View style={[styles.imageContainer, { backgroundColor: theme.backgroundDefault }]}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.productImage}
            contentFit="cover"
          />
        ) : (
          <Feather name="package" size={64} color={theme.textSecondary} />
        )}
      </View>

      <View style={styles.header}>
        <ThemedText type="h3">{product.name}</ThemedText>
        {product.brand ? (
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            {product.brand}
          </ThemedText>
        ) : null}
        {product.category ? (
          <View style={[styles.categoryBadge, { backgroundColor: theme.accentLight }]}>
            <ThemedText type="caption" style={{ color: theme.accent }}>
              {product.category}
            </ThemedText>
          </View>
        ) : null}
      </View>

      <Card elevation={1} style={styles.stockCard}>
        <View style={styles.stockHeader}>
          <ThemedText type="h4">Stock Level</ThemedText>
          <ThemedText type="h2" style={{ color: stockColor }}>
            {product.currentStock}%
          </ThemedText>
        </View>

        <View style={[styles.progressBar, { backgroundColor: theme.backgroundSecondary }]}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: stockColor, width: `${Math.min(100, product.currentStock)}%` },
            ]}
          />
        </View>

        {product.estimatedDaysRemaining !== undefined ? (
          <View style={styles.daysRemaining}>
            <Feather name="clock" size={16} color={theme.textSecondary} />
            <ThemedText type="body" style={{ color: theme.textSecondary, marginLeft: Spacing.xs }}>
              Estimated {product.estimatedDaysRemaining} days remaining
            </ThemedText>
          </View>
        ) : null}
      </Card>

      <Card elevation={1} style={styles.usageCard}>
        <ThemedText type="h4" style={styles.sectionTitle}>Log Usage</ThemedText>

        <View style={styles.usageControls}>
          <Pressable
            style={[styles.usageButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => setUsageAmount(Math.max(5, usageAmount - 5))}
          >
            <Feather name="minus" size={24} color={theme.text} />
          </Pressable>

          <View style={styles.usageAmount}>
            <ThemedText type="h2">{usageAmount}%</ThemedText>
          </View>

          <Pressable
            style={[styles.usageButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => setUsageAmount(Math.min(100, usageAmount + 5))}
          >
            <Feather name="plus" size={24} color={theme.text} />
          </Pressable>
        </View>

        <Button
          onPress={() => logUsageMutation.mutate()}
          disabled={logUsageMutation.isPending}
        >
          Log Usage
        </Button>
      </Card>

      {product.notes ? (
        <Card elevation={1} style={styles.notesCard}>
          <ThemedText type="h4" style={styles.sectionTitle}>Notes</ThemedText>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            {product.notes}
          </ThemedText>
        </Card>
      ) : null}

      <Pressable style={styles.deleteButton} onPress={handleDelete}>
        <Feather name="trash-2" size={20} color={theme.error} />
        <ThemedText type="body" style={{ color: theme.error, marginLeft: Spacing.sm }}>
          Delete Product
        </ThemedText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  imageContainer: {
    width: "100%",
    height: 200,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: Spacing.xl,
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  header: {
    marginBottom: Spacing.xl,
  },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.sm,
  },
  stockCard: {
    marginBottom: Spacing.lg,
  },
  stockHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: Spacing.md,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  daysRemaining: {
    flexDirection: "row",
    alignItems: "center",
  },
  usageCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  usageControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  usageButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  usageAmount: {
    width: 100,
    alignItems: "center",
  },
  notesCard: {
    marginBottom: Spacing.lg,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
  },
});
