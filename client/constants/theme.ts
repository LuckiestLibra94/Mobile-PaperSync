import { Platform } from "react-native";

const primaryLight = "#C2410C";
const primaryDark = "#C2410C";
const secondaryColor = "#1D4ED8";

export const Colors = {
  light: {
    text: "#151617",
    textSecondary: "#6B7280",
    buttonText: "#FFFFFF",
    tabIconDefault: "#6B7280",
    tabIconSelected: primaryLight,
    link: primaryLight,
    accent: primaryLight,
    accentLight: "#FFF7ED",
    secondary: secondaryColor,
    secondaryLight: "#EFF6FF",
    backgroundRoot: "#FFFFFF",
    backgroundDefault: "#F9FAFB",
    backgroundSecondary: "#F5F6F7",
    backgroundTertiary: "#EEEFF1",
    border: "#E5E7EB",
    borderInput: "#D1D5DB",
    success: "#22C55E",
    warning: "#C2410C",
    error: "#DC2626",
    star: "#F59E0B",
    cardShadow: "rgba(0,0,0,0.05)",
    featureBlue: "#3B82F6",
    featureGreen: "#22C55E",
    featureOrange: "#C2410C",
    featureYellow: "#F59E0B",
  },
  dark: {
    text: "#FAFAFA",
    textSecondary: "#9CA3AF",
    buttonText: "#FFFFFF",
    tabIconDefault: "#6B7280",
    tabIconSelected: primaryDark,
    link: primaryDark,
    accent: primaryDark,
    accentLight: "#431407",
    secondary: secondaryColor,
    secondaryLight: "#1E3A5F",
    backgroundRoot: "#0D0D0D",
    backgroundDefault: "#0D0D0D",
    backgroundSecondary: "#1A1D21",
    backgroundTertiary: "#252A30",
    border: "#2A2F36",
    borderInput: "#353C45",
    success: "#22C55E",
    warning: "#C2410C",
    error: "#DC2626",
    star: "#F59E0B",
    cardShadow: "rgba(0,0,0,0.4)",
    featureBlue: "#3B82F6",
    featureGreen: "#22C55E",
    featureOrange: "#C2410C",
    featureYellow: "#F59E0B",
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
  inputHeight: 40,
  inputHeightLarge: 56,
  buttonHeight: 36,
  buttonHeightLg: 40,
  fabSize: 56,
  iconSmall: 16,
  iconDefault: 20,
  iconLarge: 24,
  iconHero: 64,
  avatarSmall: 40,
  avatarMedium: 64,
  avatarLarge: 80,
  productImageSmall: 80,
  productImageLarge: 128,
};

export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const Typography = {
  pageTitle: {
    fontSize: 30,
    fontWeight: "700" as const,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: "600" as const,
    lineHeight: 28,
  },
  productName: {
    fontSize: 18,
    fontWeight: "600" as const,
    lineHeight: 24,
  },
  dataLabel: {
    fontSize: 14,
    fontWeight: "500" as const,
    lineHeight: 20,
  },
  keyMetric: {
    fontSize: 30,
    fontWeight: "700" as const,
    lineHeight: 36,
  },
  secondaryValue: {
    fontSize: 16,
    fontWeight: "600" as const,
    lineHeight: 22,
  },
  body: {
    fontSize: 16,
    fontWeight: "400" as const,
    lineHeight: 24,
  },
  helper: {
    fontSize: 12,
    fontWeight: "400" as const,
    lineHeight: 16,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    lineHeight: 20,
  },
  badge: {
    fontSize: 12,
    fontWeight: "600" as const,
    lineHeight: 16,
  },
  h1: {
    fontSize: 30,
    fontWeight: "700" as const,
    lineHeight: 36,
  },
  h2: {
    fontSize: 24,
    fontWeight: "700" as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: "600" as const,
    lineHeight: 28,
  },
  h4: {
    fontSize: 18,
    fontWeight: "600" as const,
    lineHeight: 24,
  },
  small: {
    fontSize: 14,
    fontWeight: "400" as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: "500" as const,
    lineHeight: 16,
  },
  button: {
    fontSize: 14,
    fontWeight: "600" as const,
    lineHeight: 20,
  },
  link: {
    fontSize: 16,
    fontWeight: "400" as const,
    lineHeight: 24,
  },
  points: {
    fontSize: 48,
    fontWeight: "700" as const,
    lineHeight: 56,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export const Shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 8,
  },
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  fab: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
};

export const ButtonSizes = {
  sm: {
    minHeight: 32,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
  },
  default: {
    minHeight: 36,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
  },
  lg: {
    minHeight: 40,
    paddingHorizontal: 32,
    paddingVertical: 12,
    fontSize: 14,
  },
  icon: {
    minHeight: 36,
    width: 36,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
};
