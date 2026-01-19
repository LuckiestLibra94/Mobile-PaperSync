# Consume-Mate Mobile

## Overview

Consume-Mate Mobile is the React Native (Expo) mobile client for the Consume-Mate household product tracking platform. This app connects to the main Consume-Mate web application's backend API at `https://consume-mate.replit.app` for all data and authentication. Users can scan products, track usage, and earn rewards - all synced with the web app.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Shared Backend (Web App)
- **API URL**: `https://consume-mate.replit.app`
- **Authentication**: JWT-based with access/refresh tokens, shared between web and mobile
- **Database**: Managed by the web application
- **Email Verification**: Handled by the web app's backend

### Mobile Frontend Architecture
- **Framework**: React Native with Expo SDK 54
- **Navigation**: React Navigation v7 with native stack navigators and bottom tabs
- **State Management**: TanStack React Query for server state, React Context for auth
- **Styling**: StyleSheet API with a centralized theme system supporting light/dark modes
- **API Client**: `client/lib/api.ts` - connects to web app backend
- **Key Libraries**: 
  - expo-camera for barcode/product scanning
  - expo-image-picker for photo selection
  - react-native-reanimated for animations
  - expo-blur and expo-glass-effect for UI effects

### Local Express Server (Development Only)
- This project includes a local Express server for static file serving and development
- The mobile app does NOT use this server for authentication or data - it connects directly to the web app's API
- **Note**: The local database in this project is NOT used for user data

### Code Organization
```
client/           # React Native app code
  ├── components/ # Reusable UI components
  ├── screens/    # Screen components
  ├── navigation/ # Navigation configuration
  ├── hooks/      # Custom React hooks
  ├── lib/        # API client, query client
  └── constants/  # Theme, colors, typography
server/           # Express backend
  ├── routes.ts   # API route definitions
  ├── storage.ts  # Database access layer
  ├── db.ts       # Drizzle database connection
  └── gemini.ts   # AI product identification
shared/           # Shared code between client/server
  └── schema.ts   # Drizzle database schema
```

### Authentication
- JWT-based authentication with access and refresh tokens
- Tokens stored in AsyncStorage on mobile
- Auth state managed via React Context (`useAuth` hook)

### Design System
- Centralized in `client/constants/theme.ts`
- Brand color: Orange (#C2410C)
- Full light/dark mode support
- Consistent spacing, typography, and border radius tokens

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries and migrations

### AI/ML Services
- **Google Gemini API**: Product identification from camera images
  - Environment variable: `GEMINI_API_KEY`
  - Model: gemini-2.5-flash

### Mobile Platform
- **Expo**: Managed workflow for React Native
- **Expo Camera**: Product scanning
- **Expo Image Picker**: Photo library access

### Key npm Dependencies
- `@tanstack/react-query`: Data fetching and caching
- `react-native-reanimated`: Animations
- `expo-camera`, `expo-image-picker`: Camera features
- `@react-navigation/*`: Navigation stack
- `drizzle-orm`, `drizzle-zod`: Database ORM and validation

## Mobile App Configuration

### API Connection
The mobile app connects directly to the web app at `https://consume-mate.replit.app`. All authentication, data fetching, and product management goes through the web app's API.

### Required Web App Endpoints
The mobile app expects these endpoints on the web app:

**Authentication (Mobile-specific):**
- POST `/api/mobile/auth/login` - JWT login
- POST `/api/mobile/auth/signup` - JWT registration
- POST `/api/mobile/auth/refresh` - Token refresh
- GET `/api/mobile/auth/me` - Get current user
- POST `/api/auth/google` - Google OAuth

**Products:**
- GET `/api/user-products` - List user's products
- POST `/api/user-products` - Add product
- GET/PATCH/DELETE `/api/user-products/:id` - Product CRUD
- POST `/api/products/identify` - AI product identification

**Points/Rewards:**
- GET `/api/points/summary` - Points balance
- GET `/api/points/transactions` - Points history
- POST `/api/points/redeem` - Redeem points

### Testing
- Scan QR code from Replit URL bar to test on physical device via Expo Go
- Web version available at port 8081 for quick testing
- The Express server on port 5000 serves static files and landing page only