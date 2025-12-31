import React, { useState } from "react";
import { View, StyleSheet, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";

interface RecentActivity {
  id: string;
  type: "survey" | "purchase" | "referral" | "bonus";
  title: string;
  description: string;
  points: number;
  date: string;
}

interface RecentPurchase {
  id: string;
  productName: string;
  brand: string;
  pointsEarned: number;
  date: string;
}

const RECENT_ACTIVITIES: RecentActivity[] = [
  { id: "1", type: "survey", title: "Completed Survey", description: "BitLabs Survey #1284", points: 45, date: "Today" },
  { id: "2", type: "purchase", title: "Product Purchase", description: "Tracked via email receipt", points: 12, date: "Yesterday" },
  { id: "3", type: "bonus", title: "Welcome Bonus", description: "Account created", points: 100, date: "Dec 28" },
];

const RECENT_PURCHASES: RecentPurchase[] = [
  { id: "1", productName: "No Flush Niacin", brand: "Life Extension", pointsEarned: 8, date: "Dec 30" },
  { id: "2", productName: "Vitamin D3", brand: "Nature Made", pointsEarned: 5, date: "Dec 28" },
  { id: "3", productName: "Omega-3 Fish Oil", brand: "Nordic Naturals", pointsEarned: 12, date: "Dec 25" },
];

const EARN_OPTIONS = [
  { id: "1", icon: "check-circle" as const, title: "Paid Surveys", description: "Earn points by completing surveys", highlight: true },
  { id: "2", icon: "mail" as const, title: "Connect Email", description: "Auto-track purchases from receipts" },
  { id: "3", icon: "share-2" as const, title: "Refer Friends", description: "Earn 100 points per referral" },
  { id: "4", icon: "shopping-cart" as const, title: "Shop Partners", description: "Earn up to 2% back in points" },
];

export default function RewardsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { user } = useAuth();

  const userPoints = user?.points || 0;

  const getActivityIcon = (type: RecentActivity["type"]): keyof typeof Feather.glyphMap => {
    switch (type) {
      case "survey": return "clipboard";
      case "purchase": return "shopping-bag";
      case "referral": return "users";
      case "bonus": return "gift";
      default: return "star";
    }
  };

  const getActivityColor = (type: RecentActivity["type"]) => {
    switch (type) {
      case "survey": return theme.featureBlue;
      case "purchase": return theme.featureGreen;
      case "referral": return theme.featureOrange;
      case "bonus": return theme.featureYellow;
      default: return theme.accent;
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.base,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={isDark ? ["#7C2D12", "#C2410C"] : ["#C2410C", "#EA580C"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.pointsCard}
      >
        <ThemedText style={[Typography.body, styles.pointsLabel]}>
          Your Points Balance
        </ThemedText>
        <ThemedText style={[Typography.points, styles.pointsValue]}>
          {userPoints.toLocaleString()}
        </ThemedText>
        <View style={styles.pointsDetails}>
          <View style={styles.pointsDetail}>
            <ThemedText style={[Typography.secondaryValue, styles.pointsDetailLabel]}>
              Up to 2%
            </ThemedText>
            <ThemedText style={[Typography.helper, styles.pointsDetailText]}>
              Points back
            </ThemedText>
          </View>
          <View style={styles.pointsDivider} />
          <View style={styles.pointsDetail}>
            <ThemedText style={[Typography.secondaryValue, styles.pointsDetailLabel]}>
              $10
            </ThemedText>
            <ThemedText style={[Typography.helper, styles.pointsDetailText]}>
              Min redemption
            </ThemedText>
          </View>
          <View style={styles.pointsDivider} />
          <View style={styles.pointsDetail}>
            <ThemedText style={[Typography.secondaryValue, styles.pointsDetailLabel]}>
              100+
            </ThemedText>
            <ThemedText style={[Typography.helper, styles.pointsDetailText]}>
              Partner retailers
            </ThemedText>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <ThemedText style={[Typography.sectionHeader, { color: theme.text, marginBottom: Spacing.base }]}>
          Ways to Earn
        </ThemedText>
        {EARN_OPTIONS.map((option) => (
          <Pressable
            key={option.id}
            style={({ pressed }) => [
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Card style={[styles.earnCard, option.highlight && { borderColor: theme.accent, borderWidth: 2 }]}>
              <View style={[styles.earnIcon, { backgroundColor: option.highlight ? theme.accent + "20" : theme.backgroundMuted }]}>
                <Feather name={option.icon} size={22} color={option.highlight ? theme.accent : theme.textSecondary} />
              </View>
              <View style={styles.earnContent}>
                <ThemedText style={[Typography.productName, { color: theme.text }]}>
                  {option.title}
                </ThemedText>
                <ThemedText style={[Typography.small, { color: theme.textSecondary }]}>
                  {option.description}
                </ThemedText>
              </View>
              <Feather name="chevron-right" size={20} color={theme.textSecondary} />
            </Card>
          </Pressable>
        ))}
      </View>

      <View style={styles.section}>
        <ThemedText style={[Typography.sectionHeader, { color: theme.text, marginBottom: Spacing.base }]}>
          Recent Activity
        </ThemedText>
        <Card style={styles.activityCard}>
          {RECENT_ACTIVITIES.map((activity, index) => (
            <View
              key={activity.id}
              style={[
                styles.activityItem,
                index < RECENT_ACTIVITIES.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.borderCard },
              ]}
            >
              <View style={[styles.activityIcon, { backgroundColor: getActivityColor(activity.type) + "20" }]}>
                <Feather name={getActivityIcon(activity.type)} size={18} color={getActivityColor(activity.type)} />
              </View>
              <View style={styles.activityContent}>
                <ThemedText style={[Typography.dataLabel, { color: theme.text }]}>
                  {activity.title}
                </ThemedText>
                <ThemedText style={[Typography.helper, { color: theme.textSecondary }]}>
                  {activity.description}
                </ThemedText>
              </View>
              <View style={styles.activityPoints}>
                <ThemedText style={[Typography.dataLabel, { color: theme.success }]}>
                  +{activity.points}
                </ThemedText>
                <ThemedText style={[Typography.helper, { color: theme.textSecondary }]}>
                  {activity.date}
                </ThemedText>
              </View>
            </View>
          ))}
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText style={[Typography.sectionHeader, { color: theme.text, marginBottom: Spacing.base }]}>
          Recent Purchases
        </ThemedText>
        <Card style={styles.purchasesCard}>
          {RECENT_PURCHASES.map((purchase, index) => (
            <View
              key={purchase.id}
              style={[
                styles.purchaseItem,
                index < RECENT_PURCHASES.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.borderCard },
              ]}
            >
              <View style={[styles.purchaseIcon, { backgroundColor: theme.backgroundMuted }]}>
                <Feather name="package" size={18} color={theme.textSecondary} />
              </View>
              <View style={styles.purchaseContent}>
                <ThemedText style={[Typography.dataLabel, { color: theme.text }]}>
                  {purchase.productName}
                </ThemedText>
                <ThemedText style={[Typography.helper, { color: theme.textSecondary }]}>
                  {purchase.brand}
                </ThemedText>
              </View>
              <View style={styles.purchasePoints}>
                <ThemedText style={[Typography.dataLabel, { color: theme.success }]}>
                  +{purchase.pointsEarned} pts
                </ThemedText>
                <ThemedText style={[Typography.helper, { color: theme.textSecondary }]}>
                  {purchase.date}
                </ThemedText>
              </View>
            </View>
          ))}
        </Card>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.redeemButton,
          { backgroundColor: theme.accent },
          pressed && { opacity: 0.9 },
        ]}
      >
        <Feather name="gift" size={20} color="#FFFFFF" />
        <ThemedText style={[Typography.buttonText, { color: "#FFFFFF", marginLeft: Spacing.sm }]}>
          Redeem Points
        </ThemedText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pointsCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    marginBottom: Spacing["2xl"],
  },
  pointsLabel: {
    color: "rgba(255,255,255,0.9)",
    marginBottom: Spacing.xs,
  },
  pointsValue: {
    color: "#fff",
    marginBottom: Spacing.lg,
  },
  pointsDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  pointsDetail: {
    flex: 1,
    alignItems: "center",
  },
  pointsDetailLabel: {
    color: "#fff",
  },
  pointsDetailText: {
    color: "rgba(255,255,255,0.8)",
  },
  pointsDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  section: {
    marginBottom: Spacing["2xl"],
  },
  earnCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.base,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  earnIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  earnContent: {
    flex: 1,
  },
  activityCard: {
    padding: 0,
    overflow: "hidden",
  },
  activityItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.base,
    gap: Spacing.md,
  },
  activityIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  activityContent: {
    flex: 1,
  },
  activityPoints: {
    alignItems: "flex-end",
  },
  purchasesCard: {
    padding: 0,
    overflow: "hidden",
  },
  purchaseItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.base,
    gap: Spacing.md,
  },
  purchaseIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  purchaseContent: {
    flex: 1,
  },
  purchasePoints: {
    alignItems: "flex-end",
  },
  redeemButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.base,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
  },
});
