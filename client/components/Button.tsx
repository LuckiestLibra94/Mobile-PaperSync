import React, { ReactNode } from "react";
import { StyleSheet, Pressable, ViewStyle, StyleProp, TextStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { BorderRadius, ButtonSizes } from "@/constants/theme";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";
type ButtonSize = "sm" | "default" | "lg" | "icon";

interface ButtonProps {
  onPress?: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const springConfig: WithSpringConfig = {
  damping: 15,
  mass: 0.3,
  stiffness: 150,
  overshootClamping: true,
  energyThreshold: 0.001,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  onPress,
  children,
  style,
  textStyle,
  disabled = false,
  variant = "primary",
  size = "default",
}: ButtonProps) {
  const { theme, isDark } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (!disabled) {
      scale.value = withSpring(0.98, springConfig);
    }
  };

  const handlePressOut = () => {
    if (!disabled) {
      scale.value = withSpring(1, springConfig);
    }
  };

  const getVariantStyles = (): { container: ViewStyle; textColor: string } => {
    switch (variant) {
      case "primary":
        return {
          container: {
            backgroundColor: theme.accent,
            borderWidth: 1,
            borderColor: "#9A3409",
          },
          textColor: "#FFFFFF",
        };
      case "secondary":
        return {
          container: {
            backgroundColor: theme.secondary,
            borderWidth: 1,
            borderColor: "#1E40AF",
          },
          textColor: "#FFFFFF",
        };
      case "destructive":
        return {
          container: {
            backgroundColor: theme.error,
            borderWidth: 1,
            borderColor: "#B91C1C",
          },
          textColor: "#FFFFFF",
        };
      case "outline":
        return {
          container: {
            backgroundColor: "transparent",
            borderWidth: 1,
            borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
          },
          textColor: theme.text,
        };
      case "ghost":
        return {
          container: {
            backgroundColor: "transparent",
            borderWidth: 0,
          },
          textColor: theme.text,
        };
      default:
        return {
          container: {
            backgroundColor: theme.accent,
            borderWidth: 1,
            borderColor: "#9A3409",
          },
          textColor: "#FFFFFF",
        };
    }
  };

  const getSizeStyles = (): ViewStyle => {
    const sizeConfig = ButtonSizes[size];
    if (size === "icon") {
      return {
        minHeight: sizeConfig.minHeight,
        width: sizeConfig.width,
        paddingHorizontal: 0,
        paddingVertical: 0,
      };
    }
    return {
      minHeight: sizeConfig.minHeight,
      paddingHorizontal: sizeConfig.paddingHorizontal,
      paddingVertical: sizeConfig.paddingVertical,
    };
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();

  return (
    <AnimatedPressable
      onPress={disabled ? undefined : onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={[
        styles.button,
        sizeStyles,
        variantStyles.container,
        { opacity: disabled ? 0.5 : 1 },
        style,
        animatedStyle,
      ]}
    >
      <ThemedText
        type="button"
        style={[
          styles.buttonText,
          { color: variantStyles.textColor, fontSize: ButtonSizes[size].fontSize || 14 },
          textStyle,
        ]}
      >
        {children}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  buttonText: {
    fontWeight: "600",
  },
});
