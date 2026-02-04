# Consume-Mate Mobile Design Guidelines

Complete design specifications for React Native mobile app matching the consume-mate.com web application.

---

## Color System

### Brand Colors
| Token | Light Mode | Dark Mode | Usage |
|-------|-----------|-----------|-------|
| Primary (Orange) | `#C2410C` | `#C2410C` | Primary CTAs, active states, accent highlights |
| Secondary (Blue) | `#1D4ED8` | `#1D4ED8` | Information, links, secondary actions |
| Destructive (Red) | `#DC2626` | `#DC2626` | Errors, warnings, delete actions |

### Background Colors
| Token | Light Mode | Dark Mode |
|-------|-----------|-----------|
| Background Root | `#FFFFFF` | `#131518` |
| Background Default | `#F9FAFB` | `#181B1F` |
| Background Secondary | `#F5F6F7` | `#22262C` |
| Background Tertiary | `#EEEFF1` | `#282D34` |

### Text Colors
| Token | Light Mode | Dark Mode |
|-------|-----------|-----------|
| Text Primary | `#151617` | `#FAFAFA` |
| Text Secondary | `#6B7280` | `#9CA3AF` |

### Border Colors
| Token | Light Mode | Dark Mode |
|-------|-----------|-----------|
| Border | `#E5E7EB` | `#282D34` |
| Card Border | `#E5E7EB` | `#1F2329` |
| Input Border | `#D1D5DB` | `#353C45` |

### Status Colors
| Status | Color | Usage |
|--------|-------|-------|
| Success/Plenty | `#22C55E` | Stock >= 50% |
| Warning/Reorder Soon | `#C2410C` | Stock 20-49% |
| Error/Urgent | `#DC2626` | Stock < 20% |
| Star Rating | `#F59E0B` | Points, ratings |

---

## Typography

### Font Family
- **Primary**: Inter (system fallback on native: SF Pro iOS, Roboto Android)
- **Fallbacks**: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif

### Text Hierarchy
| Purpose | Size | Weight | Line Height | Letter Spacing |
|---------|------|--------|-------------|----------------|
| Page Title | 30px | 700 | 36px | -0.5 |
| Section Header | 20px | 600 | 28px | 0 |
| Product Name | 18px | 600 | 24px | 0 |
| Data Label | 14px | 500 | 20px | 0 |
| Key Metric | 30px | 700 | 36px | 0 |
| Secondary Value | 16px | 600 | 22px | 0 |
| Body Text | 16px | 400 | 24px | 0 |
| Helper Text | 12px | 400 | 16px | 0 |
| Button Text | 14px | 600 | 20px | 0 |
| Badge Text | 12px | 600 | 16px | 0 |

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
- Card padding: 24px (all sides)
- Card header padding: 24px horizontal, 24px top, 6px bottom
- Card content padding: 24px horizontal, 0 top, 24px bottom
- List item vertical padding: 12px
- Form field vertical spacing: 16px
- Section gaps: 32px
- Screen horizontal padding: 16px (mobile)

---

## Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| sm | 4px | Small badges, chips |
| md | 8px | Buttons, inputs, cards |
| lg | 12px | Cards, modals |
| xl | 16px | Large cards |
| full | 9999px | Circular avatars, pills |

---

## Shadow System

### iOS Shadows
```javascript
sm: { shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 }
md: { shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 6 }
lg: { shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 15 }
```

### Android Elevation
```javascript
sm: 2, md: 4, lg: 8
```

---

## Component Specifications

### Buttons
| Size | Min Height | Padding H | Padding V | Font Size |
|------|------------|-----------|-----------|-----------|
| sm | 32px | 12px | 8px | 12px |
| default | 36px | 16px | 10px | 14px |
| lg | 40px | 32px | 12px | 14px |
| icon | 36x36px | 0 | 0 | - |

- Border radius: 8px
- Primary: Orange background (#C2410C), white text
- Secondary: Blue background (#1D4ED8), white text
- Destructive: Red background (#DC2626), white text
- Outline: Transparent with subtle border
- Ghost: Transparent, no border

### Cards
- Border radius: 12px
- Border: 1px solid (light: #E5E7EB, dark: #1F2329)
- Shadow: subtle drop shadow (sm level)
- Background: #FFFFFF (light), #181B1F (dark)
- Header padding: 24px horizontal, 24px top, 6px bottom
- Content padding: 24px horizontal, 0 top, 24px bottom

### Input Fields
- Standard height: 40px
- Large height: 56px (calibration screens)
- Border radius: 8px
- Border: 1px solid (light: #D1D5DB, dark: #353C45)
- Focus border: Primary orange (#C2410C), 2px width

### Badges
- Padding: 10px horizontal, 2px vertical
- Border radius: 8px
- Font: 12px, weight 600

### Progress Bar (Status Indicator)
- Height: 8px
- Border radius: 4px
- Colors: Plenty (#22C55E), Reorder Soon (#C2410C), Urgent (#DC2626)

---

## Navigation

### Tab Bar (5 tabs)
- Height: 64px + safe area inset
- Background: Card background color
- Active icon: Primary orange (#C2410C)
- Inactive icon: Muted foreground (#6B7280)
- Tab order: Home | Scan | Add Product (center) | Rewards | Profile

### Header Bar
- Height: 64px
- Background: Card background with bottom border
- Title: 20pt bold
- Actions: Right side, icon-based

---

## Touch Targets
- Minimum tap target: 44x44px (iOS HIG)
- Apply to all interactive elements

---

## Interaction States

### Press States
- Opacity: 0.9
- Scale: 0.98
- Duration: 100-150ms

### Disabled State
- Opacity: 0.5
- Pointer events: none

---

## Icons
Use **Feather** icons from @expo/vector-icons

### Common Icons
- Navigation: Home, Package, ShoppingCart, Plus, Search
- Actions: Settings, User, Bell, Calendar, TrendingUp
- Controls: Check, X, ChevronRight, ChevronDown
- Functions: Edit, Trash2, MoreVertical, Filter
- Features: Camera, Scan, RefreshCw

### Sizes
- Small: 16px
- Default: 20px
- Large: 24px
- Hero/Empty State: 48-64px

---

## Animation Guidelines
- Duration: 200-300ms for micro-interactions
- Easing: Use native driver, ease-in-out
- Use spring animations for interactive elements

---

## Platform-Specific

**iOS**: SF Symbols available, swipe-back enabled, bottom sheets with grab handle, haptics throughout
**Android**: Material ripples, hardware back support, FABs for primary actions

---

## Backend Connection

- **Base URL**: https://consume-mate.com
- **Authentication**: JWT Bearer tokens stored in AsyncStorage
- **Token refresh**: On 401, attempt refresh before failing

---

## Important Notes

1. Colors must match exactly - Use the values provided
2. No emoji - Use Feather icons from @expo/vector-icons
3. Preserve affiliate tags in Amazon links (tag=consumemate02-20)
4. JWT auth only - No cookies, use Bearer tokens
5. Safe area insets - Respect notch and home indicator
6. Dark mode - Must support both themes
7. Swipe gestures - Critical for product management UX
