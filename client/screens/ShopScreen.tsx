import React from "react";
import { View, ScrollView, StyleSheet, Pressable } from "react-native";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius, Typography } from "@/constants/theme";

export default function ShopScreen() {
  const { theme, isDark } = useTheme();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();

  const affiliateCategories = [
    {
      id: "1",
      title: "Health & Supplements",
      icon: "heart" as const,
      description: "Vitamins, supplements, and wellness products",
      partnerCount: 12,
    },
    {
      id: "2",
      title: "Household Essentials",
      icon: "home" as const,
      description: "Cleaning supplies, paper products, and more",
      partnerCount: 8,
    },
    {
      id: "3",
      title: "Personal Care",
      icon: "user" as const,
      description: "Skincare, haircare, and grooming products",
      partnerCount: 15,
    },
    {
      id: "4",
      title: "Food & Beverages",
      icon: "coffee" as const,
      description: "Pantry staples, snacks, and drinks",
      partnerCount: 10,
    },
    {
      id: "5",
      title: "Pet Supplies",
      icon: "github" as const,
      description: "Food, treats, and accessories for pets",
      partnerCount: 6,
    },
  ];

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing.xl,
          },
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.heroBanner}>
          <View style={styles.heroContent}>
            <View style={[styles.heroIcon, { backgroundColor: theme.accent + "20" }]}>
              <Feather name="shopping-cart" size={32} color={theme.accent} />
            </View>
            <ThemedText style={[Typography.sectionHeader, { color: theme.text, marginBottom: Spacing.sm }]}>
              Shop & Earn Rewards
            </ThemedText>
            <ThemedText style={[Typography.body, { color: theme.textSecondary, textAlign: "center" }]}>
              Shop through our partner links and earn points on every purchase. Track your products automatically!
            </ThemedText>
          </View>
        </Card>

        <View style={styles.section}>
          <ThemedText style={[Typography.sectionHeader, { color: theme.text, marginBottom: Spacing.base }]}>
            Partner Categories
          </ThemedText>
          {affiliateCategories.map((category) => (
            <Pressable
              key={category.id}
              style={({ pressed }) => [
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Card style={styles.categoryCard}>
                <View style={[styles.categoryIcon, { backgroundColor: theme.accent + "20" }]}>
                  <Feather name={category.icon} size={24} color={theme.accent} />
                </View>
                <View style={styles.categoryInfo}>
                  <ThemedText style={[Typography.productName, { color: theme.text }]}>
                    {category.title}
                  </ThemedText>
                  <ThemedText style={[Typography.helper, { color: theme.textSecondary, marginTop: 2 }]}>
                    {category.description}
                  </ThemedText>
                  <ThemedText style={[Typography.badge, { color: theme.accent, marginTop: Spacing.xs }]}>
                    {category.partnerCount} partners
                  </ThemedText>
                </View>
                <Feather name="chevron-right" size={20} color={theme.textSecondary} />
              </Card>
            </Pressable>
          ))}
        </View>

        <Card style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={[styles.infoIcon, { backgroundColor: theme.featureBlue + "20" }]}>
              <Feather name="info" size={20} color={theme.featureBlue} />
            </View>
            <ThemedText style={[Typography.productName, { color: theme.text }]}>
              How It Works
            </ThemedText>
          </View>
          <View style={styles.infoSteps}>
            <View style={styles.infoStep}>
              <View style={[styles.stepNumber, { backgroundColor: theme.accent }]}>
                <ThemedText style={[Typography.badge, { color: "#FFFFFF" }]}>1</ThemedText>
              </View>
              <ThemedText style={[Typography.small, { color: theme.textSecondary, flex: 1 }]}>
                Browse partner stores and find products you need
              </ThemedText>
            </View>
            <View style={styles.infoStep}>
              <View style={[styles.stepNumber, { backgroundColor: theme.accent }]}>
                <ThemedText style={[Typography.badge, { color: "#FFFFFF" }]}>2</ThemedText>
              </View>
              <ThemedText style={[Typography.small, { color: theme.textSecondary, flex: 1 }]}>
                Click through our links and complete your purchase
              </ThemedText>
            </View>
            <View style={styles.infoStep}>
              <View style={[styles.stepNumber, { backgroundColor: theme.accent }]}>
                <ThemedText style={[Typography.badge, { color: "#FFFFFF" }]}>3</ThemedText>
              </View>
              <ThemedText style={[Typography.small, { color: theme.textSecondary, flex: 1 }]}>
                Earn points and get your products tracked automatically
              </ThemedText>
            </View>
          </View>
        </Card>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.base,
  },
  heroBanner: {
    padding: Spacing.xl,
    marginBottom: Spacing["2xl"],
  },
  heroContent: {
    alignItems: "center",
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.base,
  },
  section: {
    marginBottom: Spacing["2xl"],
  },
  categoryCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.base,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryInfo: {
    flex: 1,
  },
  infoCard: {
    padding: Spacing.xl,
    marginBottom: Spacing["2xl"],
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  infoSteps: {
    gap: Spacing.md,
  },
  infoStep: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
