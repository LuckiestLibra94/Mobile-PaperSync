import React, { useState } from "react";
import { View, StyleSheet, Switch, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";

interface SettingItemProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  onPress?: () => void;
}

function SettingItem({ icon, title, subtitle, value, onValueChange, onPress }: SettingItemProps) {
  const { theme } = useTheme();

  const content = (
    <>
      <View style={[styles.settingIcon, { backgroundColor: theme.accentLight }]}>
        <Feather name={icon} size={20} color={theme.accent} />
      </View>
      <View style={styles.settingContent}>
        <ThemedText type="body">{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {onValueChange ? (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: theme.border, true: theme.accent }}
        />
      ) : (
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      )}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        style={[styles.settingItem, { borderBottomColor: theme.border }]}
        onPress={onPress}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[styles.settingItem, { borderBottomColor: theme.border }]}>
      {content}
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();

  const [notifications, setNotifications] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [priceDropAlerts, setPriceDropAlerts] = useState(true);
  const [hapticFeedback, setHapticFeedback] = useState(true);

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          NOTIFICATIONS
        </ThemedText>
        <Card elevation={1} style={styles.settingsCard}>
          <SettingItem
            icon="bell"
            title="Push Notifications"
            subtitle="Enable all notifications"
            value={notifications}
            onValueChange={setNotifications}
          />
          <SettingItem
            icon="alert-circle"
            title="Low Stock Alerts"
            subtitle="Get notified when products are running low"
            value={lowStockAlerts}
            onValueChange={setLowStockAlerts}
          />
          <SettingItem
            icon="dollar-sign"
            title="Price Drop Alerts"
            subtitle="Get notified about sales and deals"
            value={priceDropAlerts}
            onValueChange={setPriceDropAlerts}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          APPEARANCE
        </ThemedText>
        <Card elevation={1} style={styles.settingsCard}>
          <SettingItem
            icon="moon"
            title="Theme"
            subtitle="System default"
            onPress={() => {}}
          />
          <SettingItem
            icon="smartphone"
            title="Haptic Feedback"
            value={hapticFeedback}
            onValueChange={setHapticFeedback}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          DATA
        </ThemedText>
        <Card elevation={1} style={styles.settingsCard}>
          <SettingItem
            icon="download"
            title="Export Data"
            subtitle="Download your product data"
            onPress={() => {}}
          />
          <SettingItem
            icon="refresh-cw"
            title="Sync"
            subtitle="Last synced: Just now"
            onPress={() => {}}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText type="caption" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          ABOUT
        </ThemedText>
        <Card elevation={1} style={styles.settingsCard}>
          <SettingItem
            icon="info"
            title="App Version"
            subtitle="1.0.0"
            onPress={() => {}}
          />
          <SettingItem
            icon="star"
            title="Rate App"
            onPress={() => {}}
          />
          <SettingItem
            icon="message-circle"
            title="Send Feedback"
            onPress={() => {}}
          />
        </Card>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
  },
  settingsCard: {
    padding: 0,
    overflow: "hidden",
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  settingContent: {
    flex: 1,
  },
});
