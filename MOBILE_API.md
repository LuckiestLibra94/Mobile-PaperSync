# Consume-Mate Mobile API Documentation

## API Base URL
```
https://consume-mate.replit.app
```

## Authentication

### Login
```typescript
POST /api/mobile/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response:
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "expiresIn": 3600,
  "user": {
    "id": 1,
    "email": "user@example.com",
    "fullName": "John Doe"
  }
}
```

### Register
```typescript
POST /api/mobile/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "fullName": "John Doe"
}
```

### Refresh Token
```typescript
POST /api/mobile/auth/refresh
Content-Type: application/json

{
  "refreshToken": "refresh_token"
}

Response:
{
  "accessToken": "new_jwt_token",
  "refreshToken": "new_refresh_token",
  "expiresIn": 3600
}
```

### Logout
```typescript
POST /api/mobile/auth/logout
Authorization: Bearer <accessToken>
```

## API Client Implementation

```typescript
// api.ts
const API_BASE_URL = 'https://consume-mate.replit.app';

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

let tokens: AuthTokens | null = null;

export async function login(email: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/api/mobile/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error);
  }
  
  const data = await response.json();
  tokens = {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    expiresIn: data.expiresIn,
  };
  
  // Store tokens securely (use expo-secure-store)
  await SecureStore.setItemAsync('tokens', JSON.stringify(tokens));
  
  return data.user;
}

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  if (!tokens) {
    throw new Error('Not authenticated');
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens.accessToken}`,
      ...options.headers,
    },
  });
  
  // If unauthorized, try to refresh token
  if (response.status === 401) {
    const refreshed = await refreshTokens();
    if (refreshed) {
      // Retry request with new token
      return apiRequest(endpoint, options);
    }
    throw new Error('Session expired');
  }
  
  return response.json();
}

async function refreshTokens() {
  if (!tokens?.refreshToken) return false;
  
  const response = await fetch(`${API_BASE_URL}/api/mobile/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: tokens.refreshToken }),
  });
  
  if (!response.ok) return false;
  
  const data = await response.json();
  tokens = {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    expiresIn: data.expiresIn,
  };
  
  await SecureStore.setItemAsync('tokens', JSON.stringify(tokens));
  return true;
}
```

## Product Endpoints

### Get User Products
```typescript
GET /api/user-products
Authorization: Bearer <accessToken>

Response:
[
  {
    "id": 1,
    "name": "Product Name",
    "brand": "Brand",
    "category": "category",
    "imageUrl": "https://...",
    "purchaseDate": "2025-01-01",
    "estimatedDaysRemaining": 30,
    "status": "plenty" | "reorder_soon" | "urgent"
  }
]
```

### Add Product
```typescript
POST /api/user-products
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "name": "Product Name",
  "brand": "Brand",
  "category": "category",
  "barcode": "123456789",
  "purchaseDate": "2025-01-01"
}
```

### Update Product
```typescript
PATCH /api/user-products/:id
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "name": "Updated Name",
  "estimatedDaysRemaining": 15
}
```

### Delete Product
```typescript
DELETE /api/user-products/:id
Authorization: Bearer <accessToken>
```

## Barcode Lookup
```typescript
GET /api/barcode/lookup?code=123456789
Authorization: Bearer <accessToken>

Response:
{
  "name": "Product Name",
  "brand": "Brand",
  "category": "category",
  "imageUrl": "https://..."
}
```

## Consumption Tracking
```typescript
POST /api/consumption
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "productId": 1,
  "action": "use" | "finish" | "restock"
}
```

## AI Estimation
```typescript
POST /api/estimate
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "productId": 1,
  "usageFrequency": "daily" | "weekly" | "monthly"
}

Response:
{
  "estimatedDaysRemaining": 30,
  "confidence": 0.85
}
```
