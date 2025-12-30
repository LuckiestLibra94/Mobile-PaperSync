import React from "react";
import { View, StyleSheet, FlatList, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius } from "@/constants/theme";

interface Reward {
  id: string;
  name: string;
  pointsCost: number;
  imageUrl?: string;
  category: string;
}

const DEMO_REWARDS: Reward[] = [
  { id: "1", name: "Amazon Gift Card", pointsCost: 500, category: "Gift Cards" },
  { id: "2", name: "Target Gift Card", pointsCost: 500, category: "Gift Cards" },
  { id: "3", name: "Starbucks Gift Card", pointsCost: 300, category: "Gift Cards" },
  { id: "4", name: "Walmart Gift Card", pointsCost: 500, category: "Gift Cards" },
];

const EARN_OPTIONS = [
  { id: "1", icon: "share-2" as const, title: "Refer Friends", description: "Earn 100 points per referral" },
  { id: "2", icon: "check-circle" as const, title: "Complete Surveys", description: "Earn up to 50 points" },
  { id: "3", icon: "shopping-cart" as const, title: "Track Purchases", description: "Earn 2% back in points" },
];

export default function RewardsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { user } = useAuth();

  const userPoints = user?.points || 0;

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={isDark ? ["#134E4A", "#0D9488"] : ["#0D9488", "#14B8A6"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.pointsCard}
      >
        <ThemedText type="body" style={styles.pointsLabel}>
          Your Points Balance
        </ThemedText>
        <ThemedText type="points" style={styles.pointsValue}>
          {userPoints.toLocaleString()}
        </ThemedText>
        <View style={styles.pointsDetails}>
          <View style={styles.pointsDetail}>
            <ThemedText type="small" style={styles.pointsDetailLabel}>
              Up to 2%
            </ThemedText>
            <ThemedText type="caption" style={styles.pointsDetailText}>
              Points back
            </ThemedText>
          </View>
          <View style={styles.pointsDivider} />
          <View style={styles.pointsDetail}>
            <ThemedText type="small" style={styles.pointsDetailLabel}>
              $10
            </ThemedText>
            <ThemedText type="caption" style={styles.pointsDetailText}>
              Min redemption
            </ThemedText>
          </View>
          <View style={styles.pointsDivider} />
          <View style={styles.pointsDetail}>
            <ThemedText type="small" style={styles.pointsDetailLabel}>
              100+
            </ThemedText>
            <ThemedText type="caption" style={styles.pointsDetailText}>
              Partner retailers
            </ThemedText>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.sectionHeader}>
        <ThemedText type="h4">Redeem Points</ThemedText>
      </View>
    </View>
  );

  const renderRewardItem = ({ item }: { item: Reward }) => (
    <Card elevation={1} style={styles.rewardCard}>
      <View style={[styles.rewardImage, { backgroundColor: theme.backgroundSecondary }]}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.rewardImageInner} contentFit="cover" />
        ) : (
          <Feather name="gift" size={32} color={theme.textSecondary} />
        )}
      </View>
      <ThemedText type="body" style={styles.rewardName} numberOfLines={2}>
        {item.name}
      </ThemedText>
      <ThemedText type="small" style={{ color: theme.accent, marginBottom: Spacing.sm }}>
        {item.pointsCost} points
      </ThemedText>
      <Button
        onPress={() => {}}
        disabled={userPoints < item.pointsCost}
        style={styles.redeemButton}
      >
        Redeem
      </Button>
    </Card>
  );

  const renderFooter = () => (
    <View style={styles.earnSection}>
      <View style={styles.sectionHeader}>
        <ThemedText type="h4">How to Earn More</ThemedText>
      </View>

      {EARN_OPTIONS.map((option) => (
        <Pressable
          key={option.id}
          style={[styles.earnCard, { backgroundColor: theme.backgroundDefault }]}
        >
          <View style={[styles.earnIcon, { backgroundColor: theme.accentLight }]}>
            <Feather name={option.icon} size={24} color={theme.accent} />
          </View>
          <View style={styles.earnContent}>
            <ThemedText type="body" style={{ fontWeight: "600" }}>
              {option.title}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {option.description}
            </ThemedText>
          </View>
          <Feather name="chevron-right" size={20} color={theme.textSecondary} />
        </Pressable>
      ))}
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={DEMO_REWARDS}
      keyExtractor={(item) => item.id}
      numColumns={2}
      columnWrapperStyle={styles.rewardsRow}
      ListHeaderComponent={renderHeader}
      ListFooterComponent={renderFooter}
      renderItem={renderRewardItem}
    />
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    marginBottom: Spacing.lg,
  },
  pointsCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  pointsLabel: {
    color: "rgba(255,255,255,0.8)",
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
    fontWeight: "600",
  },
  pointsDetailText: {
    color: "rgba(255,255,255,0.7)",
  },
  pointsDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  sectionHeader: {
    marginBottom: Spacing.lg,
  },
  rewardsRow: {
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  rewardCard: {
    width: "48%",
    alignItems: "center",
  },
  rewardImage: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  rewardImageInner: {
    width: "100%",
    height: "100%",
    borderRadius: BorderRadius.sm,
  },
  rewardName: {
    textAlign: "center",
    marginBottom: Spacing.xs,
    fontWeight: "500",
  },
  redeemButton: {
    width: "100%",
    height: 40,
  },
  earnSection: {
    marginTop: Spacing.xl,
  },
  earnCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  earnIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  earnContent: {
    flex: 1,
  },
});
