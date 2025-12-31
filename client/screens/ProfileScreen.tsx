import React, { useState } from "react";
import { View, StyleSheet, Pressable, Alert, ScrollView, Switch, Linking, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { ProfileStackParamList } from "@/navigation/ProfileStackNavigator";

interface MenuItemProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  showArrow?: boolean;
  destructive?: boolean;
  toggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (value: boolean) => void;
}

function MenuItem({ 
  icon, 
  title, 
  subtitle, 
  onPress, 
  showArrow = true, 
  destructive = false,
  toggle = false,
  toggleValue = false,
  onToggle,
}: MenuItemProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      style={[styles.menuItem, { borderBottomColor: theme.borderCard }]}
      onPress={toggle ? undefined : onPress}
      disabled={toggle}
    >
      <View style={[styles.menuIcon, { backgroundColor: destructive ? `${theme.error}15` : theme.accentLight }]}>
        <Feather name={icon} size={18} color={destructive ? theme.error : theme.accent} />
      </View>
      <View style={styles.menuContent}>
        <ThemedText style={[Typography.body, { fontWeight: "500" }, destructive && { color: theme.error }]}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText style={[Typography.small, { color: theme.textSecondary }]}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {toggle ? (
        <Switch
          value={toggleValue}
          onValueChange={onToggle}
          trackColor={{ false: theme.backgroundMuted, true: theme.accent }}
          thumbColor="#FFFFFF"
        />
      ) : showArrow ? (
        <Feather name="chevron-right" size={18} color={theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark } = useTheme();
  const { user, points, logout } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();

  const [pushNotifications, setPushNotifications] = useState(true);
  const [dataInsights, setDataInsights] = useState(true);

  const isAdmin = user?.isAdmin === true;

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Log Out", style: "destructive", onPress: logout },
      ]
    );
  };

  const openExternalLink = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      Alert.alert("Error", "Could not open link");
    }
  };

  const handleAdminDashboard = () => {
    Alert.alert("Admin Dashboard", "This feature opens the admin analytics dashboard on the web.", [
      { text: "Cancel", style: "cancel" },
      { text: "Open", onPress: () => openExternalLink("https://consume-mate.replit.app/admin") },
    ]);
  };

  const handleAffiliateLinks = () => {
    Alert.alert("Affiliate Management", "Manage partner affiliate links on the web dashboard.", [
      { text: "Cancel", style: "cancel" },
      { text: "Open", onPress: () => openExternalLink("https://consume-mate.replit.app/admin/affiliates") },
    ]);
  };

  const handleFinancials = () => {
    Alert.alert("Financials", "View revenue and expense reports on the web dashboard.", [
      { text: "Cancel", style: "cancel" },
      { text: "Open", onPress: () => openExternalLink("https://consume-mate.replit.app/admin/financials") },
    ]);
  };

  const handleEditProfile = () => {
    Alert.alert(
      "Edit Profile",
      "Update your profile information including name and profile photo.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Open Settings", onPress: () => navigation.navigate("Settings") },
      ]
    );
  };

  const handleHouseholdSettings = () => {
    Alert.alert(
      "Household Settings",
      "Manage your household size and members to get more accurate consumption predictions.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Configure", onPress: () => openExternalLink("https://consume-mate.com/household") },
      ]
    );
  };

  const handlePrivacySecurity = () => {
    Alert.alert(
      "Privacy & Security",
      "Manage your data privacy settings, download your data, or delete your account.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Open Settings", onPress: () => navigation.navigate("Settings") },
      ]
    );
  };

  const handleEmailReceipt = () => {
    Alert.alert(
      "Email Receipt Magic",
      "Connect your email to automatically track purchases from digital receipts. This feature syncs securely with your inbox.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Learn More", onPress: () => openExternalLink("https://consume-mate.com/email-receipts") },
      ]
    );
  };

  const handleLinkedAccounts = () => {
    Alert.alert(
      "Linked Accounts",
      "Connect your retail accounts like Amazon, Target, and Walmart to automatically track purchases.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Connect Account", onPress: () => openExternalLink("https://consume-mate.com/connect") },
      ]
    );
  };

  const handleTerms = () => {
    openExternalLink("https://consume-mate.com/terms");
  };

  const handlePrivacyPolicy = () => {
    openExternalLink("https://consume-mate.com/privacy");
  };

  const handleHelp = () => {
    Alert.alert(
      "Help & Support",
      "How can we help you?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "FAQ", onPress: () => openExternalLink("https://consume-mate.com/faq") },
        { text: "Contact Support", onPress: () => Linking.openURL("mailto:support@consume-mate.com") },
      ]
    );
  };

  const handleNotificationToggle = async (value: boolean) => {
    setPushNotifications(value);
    if (value) {
      Alert.alert("Notifications Enabled", "You will receive product reminders and updates.");
    }
  };

  const handleDataInsightsToggle = async (value: boolean) => {
    setDataInsights(value);
    if (value) {
      Alert.alert(
        "Data Insights Enabled",
        "Your anonymized usage data helps improve product recommendations for everyone."
      );
    }
  };

  const displayName = user?.name || user?.email?.split("@")[0] || "User";
  const displayInitial = displayName[0]?.toUpperCase() || "U";
  const currentPoints = points?.currentBalance || 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.base,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <Card style={styles.profileCard}>
        <LinearGradient
          colors={isDark ? ["#7C2D12", "#C2410C"] : ["#C2410C", "#EA580C"]}
          style={styles.avatar}
        >
          {user?.profileImageUrl ? (
            <Image source={{ uri: user.profileImageUrl }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <ThemedText style={[Typography.h2, { color: "#FFFFFF" }]}>
              {displayInitial}
            </ThemedText>
          )}
        </LinearGradient>

        <ThemedText style={[Typography.h4, styles.userName, { color: theme.text }]}>
          {displayName}
        </ThemedText>
        <ThemedText style={[Typography.small, { color: theme.textSecondary }]}>
          {user?.email || "user@example.com"}
        </ThemedText>

        <View style={[styles.pointsBadge, { backgroundColor: theme.accentLight }]}>
          <Feather name="award" size={16} color={theme.accent} />
          <ThemedText style={[Typography.body, { color: theme.accent, marginLeft: Spacing.xs, fontWeight: "700" }]}>
            {currentPoints.toLocaleString()} points
          </ThemedText>
        </View>
      </Card>

      {isAdmin ? (
        <View style={styles.section}>
          <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            ADMIN
          </ThemedText>
          <Card style={styles.menuCard}>
            <MenuItem
              icon="grid"
              title="Admin Dashboard"
              subtitle="View platform analytics"
              onPress={handleAdminDashboard}
            />
            <MenuItem
              icon="link"
              title="Manage Affiliate Links"
              subtitle="Create and edit partner links"
              onPress={handleAffiliateLinks}
            />
            <MenuItem
              icon="dollar-sign"
              title="Financials P&L"
              subtitle="Revenue and expenses"
              onPress={handleFinancials}
            />
          </Card>
        </View>
      ) : null}

      <View style={styles.section}>
        <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          PUSH NOTIFICATIONS
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuItem
            icon="bell"
            title="Enable Notifications"
            subtitle="Product reminders and updates"
            toggle
            toggleValue={pushNotifications}
            onToggle={handleNotificationToggle}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          PRIVACY SETTINGS
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuItem
            icon="bar-chart-2"
            title="Data Insights Participation"
            subtitle="Help improve product recommendations"
            toggle
            toggleValue={dataInsights}
            onToggle={handleDataInsightsToggle}
          />
          <MenuItem
            icon="shield"
            title="Privacy & Security"
            subtitle="Manage your data and security settings"
            onPress={handlePrivacySecurity}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          DEMOGRAPHIC INFORMATION
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuItem
            icon="user"
            title="Edit Profile"
            subtitle="Update your personal information"
            onPress={handleEditProfile}
          />
          <MenuItem
            icon="home"
            title="Household Settings"
            subtitle="Manage household members"
            onPress={handleHouseholdSettings}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          CONNECTED ACCOUNTS
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuItem
            icon="mail"
            title="Email Receipt Magic"
            subtitle="Auto-track purchases from receipts"
            onPress={handleEmailReceipt}
          />
          <MenuItem
            icon="link-2"
            title="Linked Accounts"
            subtitle="Connect retail accounts"
            onPress={handleLinkedAccounts}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          LEGAL & PRIVACY
        </ThemedText>
        <Card style={styles.menuCard}>
          <MenuItem
            icon="file-text"
            title="Terms of Service"
            onPress={handleTerms}
          />
          <MenuItem
            icon="lock"
            title="Privacy Policy"
            onPress={handlePrivacyPolicy}
          />
          <MenuItem
            icon="help-circle"
            title="Help & Support"
            onPress={handleHelp}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <Card style={styles.menuCard}>
          <MenuItem
            icon="log-out"
            title="Log Out"
            onPress={handleLogout}
            showArrow={false}
            destructive
          />
        </Card>
      </View>

      <ThemedText style={[Typography.helper, styles.version, { color: theme.textSecondary }]}>
        consume-mate v1.0.0
      </ThemedText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  userName: {
    marginBottom: Spacing.xs,
  },
  pointsBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
    fontWeight: "600",
    fontSize: 12,
    letterSpacing: 0.5,
  },
  menuCard: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
    padding: 0,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.base,
    borderBottomWidth: 1,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  menuContent: {
    flex: 1,
  },
  version: {
    textAlign: "center",
    marginTop: Spacing.lg,
    marginBottom: Spacing["2xl"],
  },
});
