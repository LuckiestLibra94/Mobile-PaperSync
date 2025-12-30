# Consume-Mate Mobile Design Guidelines

## Brand & Visual System

### Color Palette
- **Primary**: White (#FFFFFF) backgrounds
- **Accent**: Professional blue/teal for CTAs and active states
- **Text**: Dark gray (#1A1A1A) primary, medium gray (#6B7280) secondary
- **Status Colors**: Green (50-100% stock), Orange (10-49% stock), Red (0-9% stock with pulse)
- **Surface**: Light gray (#F9FAFB) cards, dividers (#E5E7EB)

### Typography (SF Pro iOS / Roboto Android)
- **H1**: 28-32pt, weight 700 | **H2**: 24pt, 600 | **H3**: 20pt, 600
- **Body**: 16pt primary, 14pt secondary | **Labels**: 12-14pt medium
- **Buttons**: 16-18pt, weight 600, sentence case
- **Line height**: 1.5x body, 1.2x headings

### Icons & Images
- Feather icons (@expo/vector-icons): 24px standard, 20px small, 32px featured
- Product images: 8px border radius, 1:1 or 4:3 aspect ratio
- NO emojis—maintain professional appearance

## Navigation

### Tab Bar (5 tabs, 50px + safe area)
Left to right: **Home** | **Scan** | **Add Product (CENTER)** | **Rewards** | **Profile**
- Icons: 24px, active with accent color
- Labels: 11pt, iOS shows on active only
- Background: White with subtle top border

### Headers
- Title: 20pt bold, centered (iOS) or left (Android)
- Back: Always left with chevron/arrow
- Actions: Right side, icon-based
- Search bar: 40px height, rounded, below header when needed
- Padding: Safe area + 16px

## Core Screens

### 1. Home/Inventory
- Search bar (persistent, 40px)
- Filter chips: All, Running Low, Plenty, Categories (horizontal scroll)
- Product cards: White background, 8px radius, subtle shadow
  - Left: Product image | Center: Name, brand | Right: Depletion indicator
  - Progress bar with color coding (green/orange/red)
- FAB (bottom-right): "+" add product, shadow (0,2,0.10,2)
- Safe area insets: top (header + 16px), bottom (tabBar + 16px)

### 2. Scan/Add Product
- Full-screen camera with center reticle
- Transparent header: "X" close (left), flashlight (right)
- Bottom action sheet (16px top radius):
  - Primary: "Capture Photo" button (56px height, accent)
  - Secondary: "Choose from Gallery" (text button)
  - Tips: "Center the product label in frame"
- Post-capture: Loading overlay → slide-up results modal with editable fields
- Camera: 3:4 or 9:16 ratio, haptic on capture

### 3. Product Detail
- Hero: Product image (200px), gradient overlay, back button on image
- Scrollable content:
  - Name (editable on tap), brand, category, size
  - Depletion status card: Visual indicator + "X days remaining"
  - Usage history: Chart/list
  - "Log Usage" button: Full-width minus 32px margin
  - "Reorder" button: Secondary style if low stock
  - Delete: Nested in overflow menu (⋯)

### 4. Rewards
- Hero card: Points balance (48pt number), 160px height, 12px radius, gradient/accent
- "Redeem Points" section: Grid of gift card options (image, brand, points, button)
- "How to Earn More": Small action cards
- Transaction history: Collapsible list/separate tab

### 5. Profile/Settings
- User card: 80px circle avatar, name (editable), points summary
- Grouped lists:
  - **Account**: Email, password, notifications
  - **Household**: Family members, invite, permissions
  - **Preferences**: Theme, units, reminder frequency
  - **Support**: Help, privacy, terms
  - **Actions**: Log out (red text), delete account (nested)

## Authentication

**Login Screen**:
- Logo top-center
- SSO: Apple Sign-In (iOS required), Google
- Divider: "or"
- Email/password fields
- "Forgot password?" link
- "Sign up" CTA bottom

**Sign Up**: Match login style, add privacy/terms checkboxes  
**Account Actions**: Log out (confirmation alert), delete (double confirmation)

## Components

### Buttons
- **Primary**: Full-width minus 32px, 48-52px height, 8px radius, accent background, white text, press shadow
- **Secondary**: Same size, white background, accent border/text
- **Text**: No background, accent text, 44px min touch target
- **FAB**: 56px circle, accent, white icon, shadow (0,2,0.10,2)
- All: 0.6 opacity on press, haptic feedback

### Cards
- White background, 8-12px radius
- Shadow: (0,1,0.05,3) non-floating
- Padding: 16px internal
- Dividers: 1px light gray between list items

### Forms
- Inputs: 48px height, 8px radius, 1px gray border, accent on focus
- Labels: Above field, 12pt medium, secondary color
- Errors: Red border + helper text
- Actions: Cancel (header left) + Submit (header right) OR both below form (primary + secondary)

### Lists
- Items: 64-72px height
- Left: Icon/image (40px) | Center: Primary (16pt) + secondary (14pt gray) | Right: Chevron
- Dividers: 1px gray, inset left

## Interactions

### Animations (all platform-specific)
- Screens: Slide right (iOS), fade/slide up (Android), 300ms
- Modals: Slide up, 250ms spring
- Buttons: Scale 0.95, 100ms
- Success: Checkmark + haptic
- Loading: Skeleton screens or pulse
- Pull-to-refresh: Native behavior

### Gestures
- Swipe back (iOS standard)
- Swipe actions: Delete (red), Edit (blue) on left swipe
- Long-press: Context menus
- Pinch-to-zoom: Product images
- Pull-down: Refresh

### Feedback
- Haptic: Light (taps), medium (success), heavy (errors)
- Toasts: Bottom (above tabBar + 16px), 4s auto-dismiss
- Alerts: System-style for destructive actions
- Loading: Spinner with message if >1s

## Onboarding

1. Welcome: Value prop "Track. Reorder. Get Rewarded."
2. Features (3-4 screens): AI Scanning, Smart Predictions, Earn Rewards
3. Permissions: Camera, notifications (with context)
4. Sign up/login

**Style**: Full-screen illustrations, minimal text, swipe-next, skip (top-right), progress dots (bottom)

## Accessibility

- Touch targets: 44x44pt (iOS), 48x48dp (Android) minimum
- Contrast: WCAG AA (4.5:1 text)
- Dynamic type: Support system text scaling
- VoiceOver/TalkBack: Label all interactive elements, logical focus order
- Reduce motion: Respect system preference
- Spacing: 8px minimum between interactive elements

## Platform-Specific

**iOS**: SF Symbols, swipe-back enabled, bottom sheets with grab handle, haptics throughout  
**Android**: Material ripples, hardware back support, FABs for primary actions, optional nav drawer