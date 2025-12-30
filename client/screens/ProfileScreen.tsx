import React from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius } from "@/constants/theme";
import { ProfileStackParamList } from "@/navigation/ProfileStackNavigator";

interface MenuItemProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
  showArrow?: boolean;
  destructive?: boolean;
}

function MenuItem({ icon, title, subtitle, onPress, showArrow = true, destructive = false }: MenuItemProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      style={[styles.menuItem, { borderBottomColor: theme.border }]}
      onPress={onPress}
    >
      <View style={[styles.menuIcon, { backgroundColor: destructive ? `${theme.error}20` : theme.accentLight }]}>
        <Feather name={icon} size={20} color={destructive ? theme.error : theme.accent} />
      </View>
      <View style={styles.menuContent}>
        <ThemedText type="body" style={[destructive && { color: theme.error }]}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {showArrow ? (
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user, logout } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();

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

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <Card elevation={1} style={styles.profileCard}>
        <View style={[styles.avatar, { backgroundColor: theme.accentLight }]}>
          {user?.avatarUrl ? (
            <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <ThemedText type="h2" style={{ color: theme.accent }}>
              {user?.displayName?.[0] || user?.username?.[0] || "U"}
            </ThemedText>
          )}
        </View>

        <ThemedText type="h4" style={styles.userName}>
          {user?.displayName || user?.username || "User"}
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {user?.email || "user@example.com"}
        </ThemedText>

        <View style={styles.pointsBadge}>
          <Feather name="award" size={16} color={theme.accent} />
          <ThemedText type="body" style={{ color: theme.accent, marginLeft: Spacing.xs, fontWeight: "600" }}>
            {user?.points?.toLocaleString() || 0} points
          </ThemedText>
        </View>
      </Card>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          ACCOUNT
        </ThemedText>
        <Card elevation={1} style={styles.menuCard}>
          <MenuItem
            icon="user"
            title="Edit Profile"
            onPress={() => {}}
          />
          <MenuItem
            icon="bell"
            title="Notifications"
            subtitle="Manage alerts and reminders"
            onPress={() => {}}
          />
          <MenuItem
            icon="lock"
            title="Privacy & Security"
            onPress={() => {}}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          HOUSEHOLD
        </ThemedText>
        <Card elevation={1} style={styles.menuCard}>
          <MenuItem
            icon="users"
            title="Family Members"
            subtitle="Manage household access"
            onPress={() => {}}
          />
          <MenuItem
            icon="user-plus"
            title="Invite Members"
            onPress={() => {}}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          PREFERENCES
        </ThemedText>
        <Card elevation={1} style={styles.menuCard}>
          <MenuItem
            icon="settings"
            title="Settings"
            onPress={() => navigation.navigate("Settings")}
          />
          <MenuItem
            icon="help-circle"
            title="Help & Support"
            onPress={() => {}}
          />
          <MenuItem
            icon="file-text"
            title="Terms & Privacy"
            onPress={() => {}}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <Card elevation={1} style={styles.menuCard}>
          <MenuItem
            icon="log-out"
            title="Log Out"
            onPress={handleLogout}
            showArrow={false}
            destructive
          />
        </Card>
      </View>

      <ThemedText type="caption" style={[styles.version, { color: theme.textSecondary }]}>
        Version 1.0.0
      </ThemedText>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    alignItems: "center",
    paddingVertical: Spacing["2xl"],
    marginBottom: Spacing.xl,
  },
  avatar: {
    width: Spacing.avatarLarge,
    height: Spacing.avatarLarge,
    borderRadius: Spacing.avatarLarge / 2,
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
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
  },
  menuCard: {
    padding: 0,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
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
  },
});
