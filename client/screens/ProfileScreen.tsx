import React from "react";
import { View, StyleSheet, Pressable, Alert, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";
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
  const { theme, isDark } = useTheme();

  return (
    <Pressable
      style={[styles.menuItem, { borderBottomColor: isDark ? "#1F2329" : theme.border }]}
      onPress={onPress}
    >
      <View style={[styles.menuIcon, { backgroundColor: destructive ? `${theme.error}15` : theme.accentLight }]}>
        <Feather name={icon} size={18} color={destructive ? theme.error : theme.accent} />
      </View>
      <View style={styles.menuContent}>
        <ThemedText type="body" style={[{ fontWeight: "500" }, destructive && { color: theme.error }]}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {showArrow ? (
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
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.base,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <View style={[styles.profileCard, Shadows.sm, { backgroundColor: theme.backgroundDefault, borderColor: isDark ? "#1F2329" : theme.border }]}>
        <LinearGradient
          colors={isDark ? ["#7C2D12", "#C2410C"] : ["#C2410C", "#EA580C"]}
          style={styles.avatar}
        >
          {user?.avatarUrl ? (
            <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <ThemedText type="h2" style={{ color: "#FFFFFF" }}>
              {user?.displayName?.[0] || user?.username?.[0] || "U"}
            </ThemedText>
          )}
        </LinearGradient>

        <ThemedText type="h4" style={styles.userName}>
          {user?.displayName || user?.username || "User"}
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {user?.email || "user@example.com"}
        </ThemedText>

        <View style={[styles.pointsBadge, { backgroundColor: theme.accentLight }]}>
          <Feather name="award" size={16} color={theme.accent} />
          <ThemedText type="body" style={{ color: theme.accent, marginLeft: Spacing.xs, fontWeight: "700" }}>
            {user?.points?.toLocaleString() || 0} points
          </ThemedText>
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          ACCOUNT
        </ThemedText>
        <View style={[styles.menuCard, Shadows.sm, { backgroundColor: theme.backgroundDefault, borderColor: isDark ? "#1F2329" : theme.border }]}>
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
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          HOUSEHOLD
        </ThemedText>
        <View style={[styles.menuCard, Shadows.sm, { backgroundColor: theme.backgroundDefault, borderColor: isDark ? "#1F2329" : theme.border }]}>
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
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          PREFERENCES
        </ThemedText>
        <View style={[styles.menuCard, Shadows.sm, { backgroundColor: theme.backgroundDefault, borderColor: isDark ? "#1F2329" : theme.border }]}>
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
        </View>
      </View>

      <View style={styles.section}>
        <View style={[styles.menuCard, Shadows.sm, { backgroundColor: theme.backgroundDefault, borderColor: isDark ? "#1F2329" : theme.border }]}>
          <MenuItem
            icon="log-out"
            title="Log Out"
            onPress={handleLogout}
            showArrow={false}
            destructive
          />
        </View>
      </View>

      <ThemedText type="caption" style={[styles.version, { color: theme.textSecondary }]}>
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
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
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
    letterSpacing: 0.5,
  },
  menuCard: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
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
  },
});
