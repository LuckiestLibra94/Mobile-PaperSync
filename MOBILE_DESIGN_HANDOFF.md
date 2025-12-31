# consume-mate Mobile Design Handoff

Complete design specifications for React Native mobile app development to match the web application's look and feel.

---

## Color System

All colors use HSL format. Convert to your platform's color format as needed.

### Brand Colors

| Token | Light Mode | Dark Mode | Usage |
|-------|-----------|-----------|-------|
| Primary (Orange) | `hsl(25, 95%, 39%)` / `#C2410C` | `hsl(25, 95%, 39%)` | Primary CTAs, active states, accent highlights |
| Secondary (Blue) | `hsl(217, 91%, 45%)` / `#1D4ED8` | `hsl(217, 91%, 45%)` | Information, links, secondary actions |
| Destructive (Red) | `hsl(0, 72%, 51%)` / `#DC2626` | `hsl(0, 72%, 51%)` | Errors, warnings, delete actions |

### Background Colors

| Token | Light Mode | Dark Mode |
|-------|-----------|-----------|
| Background | `hsl(0, 0%, 100%)` / `#FFFFFF` | `hsl(220, 13%, 9%)` / `#131518` |
| Card | `hsl(0, 0%, 100%)` / `#FFFFFF` | `hsl(220, 13%, 11%)` / `#181B1F` |
| Sidebar/Surface | `hsl(220, 13%, 98%)` / `#F9FAFB` | `hsl(220, 13%, 11%)` / `#181B1F` |
| Muted | `hsl(220, 13%, 97%)` / `#F5F6F7` | `hsl(220, 13%, 15%)` / `#22262C` |
| Accent | `hsl(220, 13%, 95%)` / `#EEEFF1` | `hsl(220, 13%, 18%)` / `#282D34` |

### Text Colors

| Token | Light Mode | Dark Mode |
|-------|-----------|-----------|
| Foreground (Primary) | `hsl(220, 9%, 9%)` / `#151617` | `hsl(0, 0%, 98%)` / `#FAFAFA` |
| Muted Foreground | `hsl(220, 9%, 46%)` / `#6B7280` | `hsl(220, 9%, 65%)` / `#9CA3AF` |
| Primary Foreground | `hsl(0, 0%, 100%)` / `#FFFFFF` | `hsl(0, 0%, 100%)` / `#FFFFFF` |

### Border Colors

| Token | Light Mode | Dark Mode |
|-------|-----------|-----------|
| Border | `hsl(220, 13%, 91%)` / `#E5E7EB` | `hsl(220, 13%, 18%)` / `#282D34` |
| Card Border | `hsl(220, 13%, 91%)` / `#E5E7EB` | `hsl(220, 13%, 14%)` / `#1F2329` |
| Input Border | `hsl(220, 13%, 87%)` / `#D1D5DB` | `hsl(220, 13%, 25%)` / `#353C45` |

### Status Colors

| Status | Color | Hex |
|--------|-------|-----|
| Plenty/Success | `hsl(142, 71%, 45%)` | `#22C55E` |
| Reorder Soon/Warning | `hsl(25, 95%, 39%)` | `#C2410C` |
| Urgent/Error | `hsl(0, 72%, 51%)` | `#DC2626` |
| Star Rating (Filled) | `hsl(38, 92%, 50%)` | `#F59E0B` |

---

## Typography

### Font Family
- **Primary**: Inter (via Google Fonts)
- **Fallbacks**: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif

### React Native Font Weights
```javascript
const fontWeights = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};
```

### Text Hierarchy

| Purpose | Size (px) | Weight | Line Height | Letter Spacing |
|---------|-----------|--------|-------------|----------------|
| Page Title | 30 | Bold (700) | 36 | -0.5 |
| Section Header | 20 | Semibold (600) | 28 | 0 |
| Product Name | 18 | Semibold (600) | 24 | 0 |
| Data Label | 14 | Medium (500) | 20 | 0 |
| Key Metric (Days Remaining) | 30 | Bold (700) | 36 | 0 |
| Secondary Value | 16 | Semibold (600) | 22 | 0 |
| Body Text | 16 | Normal (400) | 24 | 0 |
| Helper Text | 12 | Normal (400) | 16 | 0 |
| Button Text | 14 | Semibold (600) | 20 | 0 |
| Badge Text | 12 | Semibold (600) | 16 | 0 |

---

## Spacing System

Base unit: **4px**

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Tight inline spacing |
| sm | 8px | Icon margins, small gaps |
| md | 12px | Standard component padding |
| base | 16px | Card padding, section gaps |
| lg | 20px | Large component padding |
| xl | 24px | Section separation |
| 2xl | 32px | Page padding (mobile) |
| 3xl | 48px | Large section breaks |

### Common Patterns
- **Card padding**: 24px (all sides)
- **Card header padding**: 24px horizontal, 24px top, 6px bottom
- **Card content padding**: 24px horizontal, 0 top, 24px bottom
- **List item vertical padding**: 12px
- **Form field vertical spacing**: 16px
- **Section gaps**: 32px
- **Screen horizontal padding**: 16px (mobile)

---

## Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| sm | 4px | Small badges, chips |
| md | 8px | Buttons, inputs, cards |
| lg | 12px | Cards, modals |
| xl | 16px | Large cards |
| full | 9999px | Circular avatars, pills |

**Default radius**: 8px (for most components)

---

## Shadow System

Use platform-native shadows. Approximate values:

### iOS Shadows
```javascript
const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
  },
};
```

### Android Elevation
```javascript
const elevation = {
  sm: 2,
  md: 4,
  lg: 8,
};
```

---

## Component Specifications

### Buttons

#### Primary Button (Default)
```javascript
const primaryButton = {
  backgroundColor: 'hsl(25, 95%, 39%)', // #C2410C
  borderWidth: 1,
  borderColor: 'hsl(25, 95%, 31%)', // Slightly darker
  borderRadius: 8,
  paddingHorizontal: 16,
  paddingVertical: 10,
  minHeight: 36, // 9 * 4px
};
```

#### Secondary Button
```javascript
const secondaryButton = {
  backgroundColor: 'hsl(217, 91%, 45%)', // #1D4ED8
  borderWidth: 1,
  borderColor: 'hsl(217, 91%, 37%)',
  borderRadius: 8,
  paddingHorizontal: 16,
  paddingVertical: 10,
  minHeight: 36,
};
```

#### Outline Button
```javascript
const outlineButton = {
  backgroundColor: 'transparent',
  borderWidth: 1,
  borderColor: 'rgba(0, 0, 0, 0.1)', // Light mode
  // Dark mode: 'rgba(255, 255, 255, 0.1)'
  borderRadius: 8,
  paddingHorizontal: 16,
  paddingVertical: 10,
  minHeight: 36,
};
```

#### Ghost Button
```javascript
const ghostButton = {
  backgroundColor: 'transparent',
  borderWidth: 0,
  borderRadius: 8,
  paddingHorizontal: 16,
  paddingVertical: 10,
  minHeight: 36,
};
```

#### Button Sizes
| Size | Min Height | Padding H | Padding V | Font Size |
|------|------------|-----------|-----------|-----------|
| sm | 32px | 12px | 8px | 12px |
| default | 36px | 16px | 10px | 14px |
| lg | 40px | 32px | 12px | 14px |
| icon | 36x36px | 0 | 0 | - |

### Cards

```javascript
const card = {
  backgroundColor: '#FFFFFF', // Dark: #181B1F
  borderWidth: 1,
  borderColor: '#E5E7EB', // Dark: #1F2329
  borderRadius: 12,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.05,
  shadowRadius: 2,
  elevation: 2,
};

const cardHeader = {
  padding: 24,
  paddingBottom: 6,
  gap: 6,
};

const cardContent = {
  paddingHorizontal: 24,
  paddingTop: 0,
  paddingBottom: 24,
};
```

### Badges

```javascript
const badge = {
  paddingHorizontal: 10,
  paddingVertical: 2,
  borderRadius: 8,
  fontSize: 12,
  fontWeight: '600',
};

const badgeVariants = {
  default: {
    backgroundColor: '#C2410C', // Primary orange
    color: '#FFFFFF',
  },
  secondary: {
    backgroundColor: '#1D4ED8', // Blue
    color: '#FFFFFF',
  },
  destructive: {
    backgroundColor: '#DC2626', // Red
    color: '#FFFFFF',
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    color: 'inherit',
  },
};
```

### Input Fields

```javascript
const input = {
  height: 40, // Standard
  // height: 56, // Large (calibration screens)
  borderWidth: 1,
  borderColor: '#D1D5DB', // Dark: #353C45
  borderRadius: 8,
  paddingHorizontal: 12,
  fontSize: 16,
  backgroundColor: 'transparent',
};

const inputFocus = {
  borderColor: '#C2410C', // Primary orange
  borderWidth: 2,
};
```

### Product Cards (Dashboard)

```javascript
const productCard = {
  ...card,
  flexDirection: 'row',
  padding: 16,
  gap: 16,
};

const productImage = {
  width: 80,
  height: 80,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#E5E7EB',
};

const productImageLarge = {
  width: 128,
  height: 128,
  borderRadius: 8,
};
```

### Progress Bar (Status Indicator)

```javascript
const progressBar = {
  height: 8,
  backgroundColor: '#E5E7EB', // Track
  borderRadius: 4,
};

const progressFill = {
  height: 8,
  borderRadius: 4,
  // Color based on status:
  // Plenty: #22C55E
  // Reorder Soon: #C2410C
  // Urgent: #DC2626
};
```

---

## Navigation Patterns

### Header Bar
```javascript
const header = {
  height: 64,
  backgroundColor: '#FFFFFF', // Dark: #131518
  borderBottomWidth: 1,
  borderBottomColor: '#E5E7EB', // Dark: #282D34
  paddingHorizontal: 16,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
};
```

### Bottom Tab Bar
- Height: 64px + safe area inset
- Background: Card background color
- Active icon: Primary orange (#C2410C)
- Inactive icon: Muted foreground (#6B7280)
- Active label: Primary orange
- Inactive label: Muted foreground

---

## Touch Targets

**Minimum tap target size**: 44x44px (iOS Human Interface Guidelines)

Apply to all interactive elements:
- Buttons
- List items
- Checkboxes (minimum 22x22 visible, 44x44 touchable)
- Icons/icon buttons

---

## Interaction States

### Press States
```javascript
const pressedState = {
  opacity: 0.9,
  transform: [{ scale: 0.98 }],
};
```

### Hover Elevation (for pressable cards)
Use platform-appropriate feedback:
- iOS: Slight scale down + opacity change
- Android: Ripple effect

### Disabled State
```javascript
const disabledState = {
  opacity: 0.5,
  pointerEvents: 'none',
};
```

---

## Empty States

```javascript
const emptyState = {
  alignItems: 'center',
  justifyContent: 'center',
  padding: 48,
};

const emptyIcon = {
  width: 64,
  height: 64,
  tintColor: '#D1D5DB', // Light gray
  marginBottom: 16,
};

const emptyTitle = {
  fontSize: 18,
  fontWeight: '600',
  color: '#6B7280',
  marginBottom: 8,
  textAlign: 'center',
};

const emptyDescription = {
  fontSize: 14,
  color: '#9CA3AF',
  textAlign: 'center',
  marginBottom: 24,
};
```

---

## Dark Mode Implementation

Toggle dark mode by:
1. Switching color values based on theme
2. Store preference in AsyncStorage
3. Sync with system preference (Appearance API)

```javascript
import { useColorScheme } from 'react-native';

const colorScheme = useColorScheme(); // 'light' | 'dark'

const theme = colorScheme === 'dark' ? darkColors : lightColors;
```

---

## Icon Library

Use **Lucide React Native** for consistency with web app.

Common icons used:
- `Home`, `Package`, `ShoppingCart`, `Plus`, `Search`
- `Settings`, `User`, `Bell`, `Calendar`, `TrendingUp`
- `Check`, `X`, `ChevronRight`, `ChevronDown`
- `Edit`, `Trash2`, `MoreVertical`, `Filter`
- `Camera`, `Scan`, `RefreshCw`

Icon sizes:
- Small: 16px
- Default: 20px
- Large: 24px
- Hero/Empty State: 48-64px

---

## Animation Guidelines

Keep animations subtle and functional:
- **Duration**: 200-300ms for micro-interactions
- **Easing**: Use native driver, ease-in-out
- **Use cases**: 
  - List item entry (fade + slide)
  - Modal appear/dismiss
  - Tab transitions
  - Button press feedback

**Avoid**: Excessive spinners, parallax effects, decorative animations

---

## Accessibility

- All inputs must have visible labels
- Status indicators use color + icon + text (never color alone)
- Minimum contrast ratio: 4.5:1 (WCAG AA)
- Support Dynamic Type / accessibility font sizes
- Provide accessibility labels for all touchable elements

---

## API Documentation

See `MOBILE_API.md` for complete authentication and API endpoint documentation.

---

## Quick Reference: React Native Theme Object

```javascript
export const theme = {
  colors: {
    light: {
      primary: '#C2410C',
      secondary: '#1D4ED8',
      background: '#FFFFFF',
      card: '#FFFFFF',
      foreground: '#151617',
      mutedForeground: '#6B7280',
      border: '#E5E7EB',
      destructive: '#DC2626',
      success: '#22C55E',
      warning: '#C2410C',
    },
    dark: {
      primary: '#C2410C',
      secondary: '#1D4ED8',
      background: '#131518',
      card: '#181B1F',
      foreground: '#FAFAFA',
      mutedForeground: '#9CA3AF',
      border: '#282D34',
      destructive: '#DC2626',
      success: '#22C55E',
      warning: '#C2410C',
    },
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    base: 16,
    lg: 20,
    xl: 24,
    '2xl': 32,
    '3xl': 48,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    full: 9999,
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
};
```

---

## Files to Reference

For additional context, refer to these web app files:
- `client/src/index.css` - Complete CSS variables
- `design_guidelines.md` - Design principles
- `shared/schema.ts` - Data models
- `MOBILE_API.md` - API authentication
