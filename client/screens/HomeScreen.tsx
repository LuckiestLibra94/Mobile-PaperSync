import React, { useState, useCallback } from "react";
import { FlatList, View, StyleSheet, Pressable, RefreshControl, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, useNavigationState, CommonActions } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";

import { ProductCard } from "@/components/ProductCard";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { TextInput } from "@/components/TextInput";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { HomeStackParamList } from "@/navigation/HomeStackNavigator";
import { API } from "@/lib/api";

type FilterType = "all" | "low" | "plenty";

const filters: { key: FilterType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "low", label: "Running Low" },
  { key: "plenty", label: "Plenty" },
];

interface Product {
  id: string;
  name: string;
  brand?: string;
  category?: string;
  imageUrl?: string;
  currentStock: number;
  estimatedDaysRemaining?: number;
}

interface GettingStartedStep {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  completed: boolean;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [refreshing, setRefreshing] = useState(false);

  const gettingStartedSteps: GettingStartedStep[] = [
    { id: "1", title: "Create Account", description: "Sign up for Consume-Mate", icon: "user", completed: true },
    { id: "2", title: "Add First Product", description: "Scan or add a product", icon: "package", completed: true },
    { id: "3", title: "Connect Email", description: "Link your receipt emails", icon: "mail", completed: false },
    { id: "4", title: "Join a Group", description: "Create or join a product group", icon: "users", completed: false },
    { id: "5", title: "Earn Rewards", description: "Complete surveys or shop", icon: "gift", completed: false },
  ];

  const completedSteps = gettingStartedSteps.filter((s) => s.completed).length;
  const progressPercent = (completedSteps / gettingStartedSteps.length) * 100;

  const { data: products = [], refetch } = useQuery<Product[]>({
    queryKey: ["/api/user-products"],
    queryFn: async () => {
      const response = await API.userProducts.getAll();
      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }
      const data = await response.json();
      return data || [];
    },
    enabled: !!user,
  });

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.brand?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;

    switch (activeFilter) {
      case "low":
        return product.currentStock < 30;
      case "plenty":
        return product.currentStock >= 50;
      default:
        return true;
    }
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleProductPress = (productId: string) => {
    navigation.navigate("ProductDetail", { productId });
  };

  const handleAddProduct = () => {
    navigation.navigate("AddProduct", {});
  };

  const handleStepPress = async (stepId: string) => {
    switch (stepId) {
      case "1":
        break;
      case "2":
        navigation.navigate("AddProduct", {});
        break;
      case "3":
        Alert.alert(
          "Connect Email",
          "Link your email to automatically track purchases from digital receipts.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Learn More", onPress: () => WebBrowser.openBrowserAsync("https://consume-mate.com/email-receipts") },
          ]
        );
        break;
      case "4":
        Alert.alert(
          "Join a Group",
          "Create or join a household group to share product tracking with family members.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Create Group", onPress: () => {} },
          ]
        );
        break;
      case "5":
        navigation.getParent()?.dispatch(
          CommonActions.navigate({ name: "Earn" })
        );
        break;
    }
  };

  const renderGettingStartedCard = () => (
    <Card style={styles.gettingStartedCard}>
      <View style={styles.gettingStartedHeader}>
        <View style={styles.gettingStartedTitleRow}>
          <ThemedText style={[Typography.sectionHeader, { color: theme.text }]}>
            Getting Started
          </ThemedText>
          <View style={[styles.progressBadge, { backgroundColor: theme.accent + "20" }]}>
            <ThemedText style={[Typography.badge, { color: theme.accent }]}>
              {completedSteps}/{gettingStartedSteps.length}
            </ThemedText>
          </View>
        </View>
        <ThemedText style={[Typography.small, { color: theme.textSecondary, marginTop: Spacing.xs }]}>
          Complete these steps to get the most out of Consume-Mate
        </ThemedText>
      </View>

      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBarTrack, { backgroundColor: theme.backgroundMuted }]}>
          <View
            style={[
              styles.progressBarFill,
              { backgroundColor: theme.accent, width: `${progressPercent}%` },
            ]}
          />
        </View>
      </View>

      <View style={styles.stepsList}>
        {gettingStartedSteps.map((step, index) => (
          <Pressable
            key={step.id}
            style={({ pressed }) => [
              styles.stepItem,
              pressed && !step.completed && { opacity: 0.8 },
              index < gettingStartedSteps.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.borderCard },
            ]}
            onPress={() => !step.completed && handleStepPress(step.id)}
            disabled={step.completed}
          >
            <View
              style={[
                styles.stepIcon,
                {
                  backgroundColor: step.completed ? theme.success + "20" : theme.backgroundMuted,
                },
              ]}
            >
              {step.completed ? (
                <Feather name="check" size={16} color={theme.success} />
              ) : (
                <Feather name={step.icon} size={16} color={theme.textSecondary} />
              )}
            </View>
            <View style={styles.stepContent}>
              <ThemedText
                style={[
                  Typography.dataLabel,
                  { color: step.completed ? theme.textSecondary : theme.text },
                  step.completed && { textDecorationLine: "line-through" },
                ]}
              >
                {step.title}
              </ThemedText>
              <ThemedText style={[Typography.helper, { color: theme.textSecondary }]}>
                {step.description}
              </ThemedText>
            </View>
            {!step.completed && (
              <Feather name="chevron-right" size={18} color={theme.textSecondary} />
            )}
          </Pressable>
        ))}
      </View>
    </Card>
  );

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {completedSteps < gettingStartedSteps.length && renderGettingStartedCard()}

      <View style={styles.productsSection}>
        <ThemedText style={[Typography.sectionHeader, { color: theme.text, marginBottom: Spacing.base }]}>
          My Products
        </ThemedText>

        <View style={[styles.searchContainer, { backgroundColor: theme.card, borderColor: theme.borderCard }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search products..."
            style={styles.searchInput}
          />
        </View>

        <View style={styles.filtersContainer}>
          {filters.map((filter) => (
            <Pressable
              key={filter.key}
              style={[
                styles.filterChip,
                {
                  backgroundColor: activeFilter === filter.key ? theme.accent : theme.card,
                  borderColor: activeFilter === filter.key ? theme.accent : theme.borderCard,
                },
              ]}
              onPress={() => setActiveFilter(filter.key)}
            >
              <ThemedText
                type="caption"
                style={{
                  color: activeFilter === filter.key ? "#fff" : theme.text,
                  fontWeight: "600",
                }}
              >
                {filter.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <LinearGradient
        colors={isDark ? ["#7C2D12", "#C2410C"] : ["#C2410C", "#EA580C"]}
        style={styles.emptyIconContainer}
      >
        <Feather name="package" size={48} color="#FFFFFF" />
      </LinearGradient>
      <ThemedText type="h4" style={styles.emptyTitle}>
        No products yet
      </ThemedText>
      <ThemedText type="body" style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        Scan your first product to start tracking
      </ThemedText>
      <Pressable 
        onPress={handleAddProduct}
        style={[styles.emptyButton, { backgroundColor: theme.accent }]}
      >
        <Feather name="plus" size={18} color="#FFFFFF" />
        <ThemedText type="button" style={{ color: "#FFFFFF", marginLeft: Spacing.sm }}>
          Add Product
        </ThemedText>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.backgroundRoot }}>
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl + 80,
          paddingHorizontal: Spacing.base,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() => handleProductPress(item.id)}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.accent}
          />
        }
      />

      <Pressable
        style={[styles.fab, { backgroundColor: theme.accent, bottom: tabBarHeight + Spacing.xl }, Shadows.fab]}
        onPress={handleAddProduct}
      >
        <Feather name="plus" size={24} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    marginBottom: Spacing.lg,
  },
  gettingStartedCard: {
    marginBottom: Spacing["2xl"],
    padding: Spacing.xl,
  },
  gettingStartedHeader: {
    marginBottom: Spacing.base,
  },
  gettingStartedTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
  },
  progressBarContainer: {
    marginBottom: Spacing.lg,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: 8,
    borderRadius: 4,
  },
  stepsList: {
    gap: 0,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  stepIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  stepContent: {
    flex: 1,
  },
  productsSection: {
    marginTop: Spacing.md,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.base,
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  searchInput: {
    flex: 1,
    height: 44,
    marginLeft: Spacing.sm,
    borderWidth: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 0,
  },
  filtersContainer: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  filterChip: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["3xl"],
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  emptyTitle: {
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  fab: {
    position: "absolute",
    right: Spacing.base,
    width: Spacing.fabSize,
    height: Spacing.fabSize,
    borderRadius: Spacing.fabSize / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
