import React, { useEffect } from "react";
import { View, StyleSheet, ScrollView, Pressable, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { API } from "@/lib/api";

interface PointsTransaction {
  id: string;
  type: string;
  amount: number;
  description: string | null;
  createdAt: string;
}

interface PointsSummary {
  currentBalance: number;
  lifetimeEarned: number;
  pendingPoints: number;
  cashValue: number;
}

const EARN_OPTIONS = [
  { id: "1", icon: "check-circle" as const, title: "Paid Surveys", description: "Earn points by completing surveys", highlight: true, action: "surveys" },
  { id: "2", icon: "mail" as const, title: "Connect Email", description: "Auto-track purchases from receipts", action: "email" },
  { id: "3", icon: "share-2" as const, title: "Refer Friends", description: "Earn 100 points per referral", action: "referral" },
  { id: "4", icon: "shopping-cart" as const, title: "Shop Partners", description: "Earn up to 2% back in points", action: "shop" },
];

export default function RewardsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { points, refreshPoints } = useAuth();

  const { data: transactions, isLoading: transactionsLoading } = useQuery<PointsTransaction[]>({
    queryKey: ["/api/points/transactions"],
  });

  useEffect(() => {
    refreshPoints();
  }, []);

  const userPoints = points?.currentBalance || 0;
  const cashValue = points?.cashValue || 0;
  const pendingPoints = points?.pendingPoints || 0;

  const getActivityIcon = (type: string): keyof typeof Feather.glyphMap => {
    switch (type) {
      case "purchase_earn": return "shopping-bag";
      case "signup_bonus": return "gift";
      case "referral_earn":
      case "referral_bonus": return "users";
      case "redemption": return "credit-card";
      case "admin_credit":
      case "admin_adjustment": return "settings";
      default: return "star";
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "purchase_earn": return theme.featureGreen;
      case "signup_bonus": return theme.featureYellow;
      case "referral_earn":
      case "referral_bonus": return theme.featureOrange;
      case "redemption": return theme.featureBlue;
      default: return theme.accent;
    }
  };

  const getActivityTitle = (type: string) => {
    switch (type) {
      case "purchase_earn": return "Product Purchase";
      case "signup_bonus": return "Welcome Bonus";
      case "referral_earn": return "Referral Reward";
      case "referral_bonus": return "Referral Bonus";
      case "redemption": return "Points Redeemed";
      case "admin_credit": return "Credit Adjustment";
      case "admin_adjustment": return "Admin Adjustment";
      default: return "Points Activity";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return "Today";
    if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const handleEarnOption = async (action: string) => {
    switch (action) {
      case "surveys":
        try {
          await WebBrowser.openBrowserAsync("https://consume-mate.com/surveys");
        } catch {
          Alert.alert("Surveys", "Complete surveys to earn points. Opening survey platform...");
        }
        break;
      case "email":
        Alert.alert(
          "Connect Email",
          "Link your email to automatically track purchases from digital receipts and earn points.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Connect", onPress: () => {} },
          ]
        );
        break;
      case "referral":
        Alert.alert(
          "Refer Friends",
          "Share your referral link and earn 100 points for each friend who signs up!",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Share Link", onPress: () => {} },
          ]
        );
        break;
      case "shop":
        try {
          await WebBrowser.openBrowserAsync("https://consume-mate.com/partners");
        } catch {
          Alert.alert("Shop Partners", "Browse our partner retailers to earn points on purchases.");
        }
        break;
    }
  };

  const handleRedeem = () => {
    const minRedemption = 10000;
    if (userPoints < minRedemption) {
      Alert.alert(
        "Not Enough Points",
        `You need at least ${minRedemption.toLocaleString()} points ($10) to redeem. You currently have ${userPoints.toLocaleString()} points.`,
        [{ text: "OK" }]
      );
      return;
    }

    Alert.alert(
      "Redeem Points",
      `You have ${userPoints.toLocaleString()} points worth $${cashValue.toFixed(2)}. Choose your redemption method:`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "PayPal", onPress: () => handleRedeemMethod("paypal") },
        { text: "Gift Card", onPress: () => handleRedeemMethod("giftcard") },
      ]
    );
  };

  const handleRedeemMethod = async (method: string) => {
    try {
      const response = await API.points.redeem(userPoints);
      if (response.ok) {
        Alert.alert("Success", "Your redemption request has been submitted. You'll receive your reward within 24-48 hours.");
        refreshPoints();
      } else {
        const error = await response.json().catch(() => ({}));
        Alert.alert("Error", error.message || "Failed to process redemption");
      }
    } catch {
      Alert.alert("Error", "Something went wrong. Please try again.");
    }
  };

  const recentTransactions = (transactions || []).slice(0, 5);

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
              ${cashValue.toFixed(2)}
            </ThemedText>
            <ThemedText style={[Typography.helper, styles.pointsDetailText]}>
              Cash value
            </ThemedText>
          </View>
          <View style={styles.pointsDivider} />
          <View style={styles.pointsDetail}>
            <ThemedText style={[Typography.secondaryValue, styles.pointsDetailLabel]}>
              {pendingPoints.toLocaleString()}
            </ThemedText>
            <ThemedText style={[Typography.helper, styles.pointsDetailText]}>
              Pending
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
            onPress={() => handleEarnOption(option.action)}
          >
            <Card style={option.highlight ? [styles.earnCard, styles.earnCardHighlight, { borderColor: theme.accent }] : styles.earnCard}>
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
          {transactionsLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={theme.accent} />
              <ThemedText style={[Typography.small, { color: theme.textSecondary, marginTop: Spacing.sm }]}>
                Loading activity...
              </ThemedText>
            </View>
          ) : recentTransactions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Feather name="inbox" size={32} color={theme.textSecondary} />
              <ThemedText style={[Typography.small, { color: theme.textSecondary, marginTop: Spacing.sm, textAlign: "center" }]}>
                No activity yet. Start earning points by completing surveys or tracking purchases!
              </ThemedText>
            </View>
          ) : (
            recentTransactions.map((transaction, index) => (
              <View
                key={transaction.id}
                style={[
                  styles.activityItem,
                  index < recentTransactions.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.borderCard },
                ]}
              >
                <View style={[styles.activityIcon, { backgroundColor: getActivityColor(transaction.type) + "20" }]}>
                  <Feather name={getActivityIcon(transaction.type)} size={18} color={getActivityColor(transaction.type)} />
                </View>
                <View style={styles.activityContent}>
                  <ThemedText style={[Typography.dataLabel, { color: theme.text }]}>
                    {getActivityTitle(transaction.type)}
                  </ThemedText>
                  <ThemedText style={[Typography.helper, { color: theme.textSecondary }]}>
                    {transaction.description || "Points activity"}
                  </ThemedText>
                </View>
                <View style={styles.activityPoints}>
                  <ThemedText style={[Typography.dataLabel, { color: transaction.amount >= 0 ? theme.success : theme.error }]}>
                    {transaction.amount >= 0 ? "+" : ""}{transaction.amount}
                  </ThemedText>
                  <ThemedText style={[Typography.helper, { color: theme.textSecondary }]}>
                    {formatDate(transaction.createdAt)}
                  </ThemedText>
                </View>
              </View>
            ))
          )}
        </Card>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.redeemButton,
          { backgroundColor: theme.accent },
          pressed && { opacity: 0.9 },
        ]}
        onPress={handleRedeem}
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
  earnCardHighlight: {
    borderWidth: 2,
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
  loadingContainer: {
    padding: Spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    padding: Spacing.xl,
    alignItems: "center",
    justifyContent: "center",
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
