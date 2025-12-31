import React from "react";
import { View, StyleSheet, ScrollView, Image, Pressable, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";

const { width } = Dimensions.get("window");

const STEPS = [
  {
    icon: "camera" as const,
    title: "Scan",
    description: "Point your camera at any product barcode or use AI to identify items instantly",
  },
  {
    icon: "bar-chart-2" as const,
    title: "Track",
    description: "AI predicts when you'll run out based on your consumption patterns",
  },
  {
    icon: "bell" as const,
    title: "Reorder",
    description: "Get smart alerts before you run out, never forget essentials again",
  },
];

const STATS = [
  { value: "50K+", label: "Active Users" },
  { value: "2M+", label: "Products Tracked" },
  { value: "99%", label: "Prediction Accuracy" },
  { value: "$500+", label: "Avg. Savings/Year" },
];

const FEATURES = [
  {
    icon: "cpu" as const,
    title: "AI-Powered Predictions",
    description: "Machine learning analyzes your consumption patterns to predict exactly when you'll need to restock",
    color: "#3B82F6",
  },
  {
    icon: "shield" as const,
    title: "Bank-Level Security",
    description: "Your data is encrypted and protected with enterprise-grade security measures",
    color: "#22C55E",
  },
  {
    icon: "gift" as const,
    title: "Earn Rewards",
    description: "Get points for tracking purchases and redeem them for gift cards and discounts",
    color: "#C2410C",
  },
  {
    icon: "smartphone" as const,
    title: "Works Everywhere",
    description: "Seamless experience across iOS, Android, and web - your data syncs automatically",
    color: "#F59E0B",
  },
];

const SECURITY_BADGES = [
  { icon: "lock" as const, label: "256-bit SSL" },
  { icon: "shield" as const, label: "SOC 2 Compliant" },
  { icon: "check-circle" as const, label: "GDPR Ready" },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useTheme();
  const { completeOnboarding } = useAuth();

  const handleGetStarted = () => {
    completeOnboarding();
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + Spacing.lg, paddingBottom: insets.bottom + Spacing["3xl"] },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/logo-header.png")}
          style={styles.logoHeader}
          resizeMode="contain"
        />
      </View>

      <View style={styles.heroSection}>
        <ThemedText style={[styles.heroTagline, { color: theme.accent }]}>
          TRACK. SAVE. EARN.
        </ThemedText>
        <ThemedText type="h1" style={styles.heroTitle}>
          Never Run Out of{"\n"}Essentials Again
        </ThemedText>
        <ThemedText type="body" style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
          AI-powered household inventory management that predicts when you'll run out and reminds you to restock.
        </ThemedText>
        <Button onPress={handleGetStarted} size="lg" style={styles.heroCta}>
          Get Started Free
        </Button>
        <ThemedText type="helper" style={{ color: theme.textSecondary, textAlign: "center" }}>
          No credit card required
        </ThemedText>
      </View>

      <View style={styles.stepsSection}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          How It Works
        </ThemedText>
        <View style={styles.stepsContainer}>
          {STEPS.map((step, index) => (
            <View key={index} style={styles.stepItem}>
              <View style={[styles.stepIconContainer, { backgroundColor: theme.accent + "15" }]}>
                <Feather name={step.icon} size={24} color={theme.accent} />
              </View>
              <View style={styles.stepNumber}>
                <ThemedText style={[styles.stepNumberText, { color: theme.accent }]}>
                  {index + 1}
                </ThemedText>
              </View>
              <ThemedText type="productName" style={styles.stepTitle}>
                {step.title}
              </ThemedText>
              <ThemedText type="small" style={[styles.stepDescription, { color: theme.textSecondary }]}>
                {step.description}
              </ThemedText>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.statsSection}>
        <View style={[styles.statsGrid, { backgroundColor: theme.card, borderColor: theme.borderCard }]}>
          {STATS.map((stat, index) => (
            <View key={index} style={[styles.statItem, index < 2 && styles.statItemBorderBottom, index % 2 === 0 && styles.statItemBorderRight, { borderColor: theme.border }]}>
              <ThemedText style={[styles.statValue, { color: theme.accent }]}>
                {stat.value}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {stat.label}
              </ThemedText>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.featuresSection}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          Powerful Features
        </ThemedText>
        <View style={styles.featuresGrid}>
          {FEATURES.map((feature, index) => (
            <Card key={index} style={styles.featureCard}>
              <View style={[styles.featureIconContainer, { backgroundColor: feature.color + "15" }]}>
                <Feather name={feature.icon} size={24} color={feature.color} />
              </View>
              <ThemedText type="productName" style={styles.featureTitle}>
                {feature.title}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {feature.description}
              </ThemedText>
            </Card>
          ))}
        </View>
      </View>

      <View style={styles.securitySection}>
        <View style={styles.securityBadges}>
          {SECURITY_BADGES.map((badge, index) => (
            <View key={index} style={[styles.securityBadge, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
              <Feather name={badge.icon} size={16} color={theme.textSecondary} />
              <ThemedText type="helper" style={{ color: theme.textSecondary }}>
                {badge.label}
              </ThemedText>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.ctaSection}>
        <Card style={[styles.ctaCard, { backgroundColor: theme.accent }]}>
          <ThemedText type="h3" style={[styles.ctaTitle, { color: "#FFFFFF" }]}>
            Ready to Get Started?
          </ThemedText>
          <ThemedText type="body" style={[styles.ctaSubtitle, { color: "rgba(255,255,255,0.9)" }]}>
            Join thousands of smart shoppers saving time and money.
          </ThemedText>
          <Pressable
            onPress={handleGetStarted}
            style={[styles.ctaButton, { backgroundColor: "#FFFFFF" }]}
          >
            <ThemedText style={[styles.ctaButtonText, { color: theme.accent }]}>
              Create Free Account
            </ThemedText>
          </Pressable>
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.base,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  logoHeader: {
    width: 200,
    height: 100,
  },
  heroSection: {
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  heroTagline: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: Spacing.md,
  },
  heroTitle: {
    textAlign: "center",
    marginBottom: Spacing.base,
  },
  heroSubtitle: {
    textAlign: "center",
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.base,
  },
  heroCta: {
    width: "100%",
    marginBottom: Spacing.sm,
  },
  stepsSection: {
    marginBottom: Spacing["3xl"],
  },
  sectionTitle: {
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  stepsContainer: {
    gap: Spacing.lg,
  },
  stepItem: {
    alignItems: "center",
    paddingHorizontal: Spacing.base,
  },
  stepIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  stepNumber: {
    position: "absolute",
    top: 0,
    right: "30%",
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#C2410C",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  stepTitle: {
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  stepDescription: {
    textAlign: "center",
    lineHeight: 20,
  },
  statsSection: {
    marginBottom: Spacing["3xl"],
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  statItem: {
    width: "50%",
    paddingVertical: Spacing.lg,
    alignItems: "center",
  },
  statItemBorderBottom: {
    borderBottomWidth: 1,
  },
  statItemBorderRight: {
    borderRightWidth: 1,
  },
  statValue: {
    fontSize: 30,
    fontWeight: "700",
    lineHeight: 36,
    marginBottom: Spacing.xs,
  },
  featuresSection: {
    marginBottom: Spacing["3xl"],
  },
  featuresGrid: {
    gap: Spacing.base,
  },
  featureCard: {
    padding: Spacing.lg,
  },
  featureIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  featureTitle: {
    marginBottom: Spacing.xs,
  },
  securitySection: {
    marginBottom: Spacing["2xl"],
  },
  securityBadges: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  securityBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  ctaSection: {
    marginBottom: Spacing.base,
  },
  ctaCard: {
    padding: Spacing.xl,
    alignItems: "center",
    borderWidth: 0,
  },
  ctaTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  ctaSubtitle: {
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  ctaButton: {
    paddingHorizontal: Spacing["2xl"],
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  ctaButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
