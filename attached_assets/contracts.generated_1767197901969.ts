/**
 * Generated Contracts - Machine-Readable Schema Registry
 * 
 * AUTO-GENERATED FILE - DO NOT EDIT MANUALLY
 * Generated: December 17, 2025
 * Source: shared/schema.ts
 * 
 * This file provides type-safe contracts for API responses and
 * mappings between UI fields, API fields, and DB columns.
 */

import { z } from 'zod';

// =============================================================================
// CORE ENTITY SCHEMAS
// =============================================================================

/**
 * Product schema - Master product catalog
 */
export const ProductSchema = z.object({
  id: z.string(),
  category: z.string(),
  brand: z.string(),
  name: z.string(),
  variant: z.string().nullable(),
  upc: z.string().nullable(),
  imageUrl: z.string().nullable(),
  declaredSize: z.number().nullable(),
  declaredUnits: z.string().nullable(),
  consumptionType: z.enum(['weight', 'count', 'volume']).nullable(),
  unitsPerPack: z.number().int().nullable(),
  servingUnit: z.string().nullable(),
  servingSize: z.number().nullable(),
  servingSizeUnit: z.string().nullable(),
  totalVolume: z.number().nullable(),
  totalVolumeUnit: z.string().nullable(),
  totalWeight: z.number().nullable(),
  totalWeightUnit: z.string().nullable(),
  densityGPerMl: z.number().nullable(),
  fullWeightG: z.number().nullable(),
  emptyWeightG: z.number().nullable(),
  servingDesc: z.string().nullable(),
  servingWeightG: z.number().nullable(),
  dailyServings: z.number().nullable(),
  reorderLeadDays: z.number().int().nullable(),
  notes: z.string().nullable(),
  naturalUnitLabel: z.string().nullable(),
  naturalUnitFrequency: z.string().nullable(),
  conversionFactor: z.number().nullable(),
  conversionToUnit: z.string().nullable(),
  createdAt: z.string().nullable(),
});

export type ProductContract = z.infer<typeof ProductSchema>;

/**
 * UserProduct schema - User's tracked products
 */
export const UserProductSchema = z.object({
  id: z.string(),
  userId: z.string(),
  productId: z.string(),
  householdId: z.string().nullable(),
  groupId: z.string().nullable(),
  nickname: z.string().nullable(),
  status: z.enum(['active', 'empty', 'archived']),
  purchaseDate: z.string().nullable(),
  purchasePrice: z.number().nullable(), // Stored in dollars
  purchaseLocation: z.string().nullable(),
  currentAmountG: z.number().nullable(),
  consumptionMode: z.enum(['weight', 'count', 'volume']),
  remainingCount: z.number().int().nullable(),
  currentVolumeMl: z.number().nullable(),
  dailyUsageG: z.number().nullable(),
  predictedEmptyDate: z.string().nullable(),
  reorderDate: z.string().nullable(),
  reorderLeadDays: z.number().int().nullable(),
  isAutoReorderEnabled: z.boolean(),
  notes: z.string().nullable(),
  isCalibrated: z.boolean(),
  calibrationData: z.unknown().nullable(),
  servingSize: z.number().nullable(),
  servingUnit: z.string().nullable(),
  usagePerDay: z.number().nullable(),
  daysSupply: z.number().nullable(), // Computed or stored
  naturalUnitLabel: z.string().nullable(),
  naturalUnitFrequency: z.string().nullable(),
  conversionFactor: z.number().nullable(),
  conversionToUnit: z.string().nullable(),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

export type UserProductContract = z.infer<typeof UserProductSchema>;

/**
 * UserProduct with joined Product
 */
export const UserProductWithProductSchema = UserProductSchema.extend({
  product: ProductSchema,
});

export type UserProductWithProductContract = z.infer<typeof UserProductWithProductSchema>;

/**
 * UserPoints schema - Points balance
 */
export const UserPointsSchema = z.object({
  id: z.string(),
  userId: z.string(),
  currentBalance: z.number().int(), // 1000 points = $1
  lifetimeEarned: z.number().int(),
  lifetimeRedeemed: z.number().int(),
  lifetimeExpired: z.number().int(),
  pendingPoints: z.number().int(),
  lastEarnedAt: z.string().nullable(),
  lastRedeemedAt: z.string().nullable(),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

export type UserPointsContract = z.infer<typeof UserPointsSchema>;

/**
 * Points Summary - API response shape
 */
export const PointsSummarySchema = z.object({
  currentBalance: z.number().int(),
  lifetimeEarned: z.number().int(),
  lifetimeRedeemed: z.number().int(),
  pendingPoints: z.number().int(),
  cashValue: z.number(), // Computed: currentBalance / 1000
  pendingCashValue: z.number(), // Computed: pendingPoints / 1000
});

export type PointsSummaryContract = z.infer<typeof PointsSummarySchema>;

/**
 * Points Transaction schema
 */
export const PointsTransactionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  type: z.enum([
    'purchase_earn',
    'signup_bonus',
    'referral_earn',
    'referral_bonus',
    'admin_adjustment',
    'admin_credit',
    'redemption',
    'expiration',
    'hold_release',
    'clawback'
  ]),
  amount: z.number().int(),
  balanceBefore: z.number().int(),
  balanceAfter: z.number().int(),
  description: z.string().nullable(),
  holdStatus: z.enum(['pending', 'available', 'clawed_back']).nullable(),
  holdUntil: z.string().nullable(),
  expiresAt: z.string().nullable(),
  isExpired: z.boolean(),
  createdAt: z.string().nullable(),
});

export type PointsTransactionContract = z.infer<typeof PointsTransactionSchema>;

// =============================================================================
// FIELD MAPPINGS
// =============================================================================

/**
 * UI → API → DB field mappings for Cost Overview page
 */
export const CostOverviewFieldMap = {
  // UI Field: { api: API field name, db: DB column name }
  purchasePrice: { api: 'purchasePrice', db: 'purchase_price' },
  daysSupply: { api: 'daysSupply', db: 'days_supply' },
  productName: { api: 'product.name', db: 'products.name' },
  productBrand: { api: 'product.brand', db: 'products.brand' },
  servingSize: { api: 'servingSize', db: 'serving_size' },
  usagePerDay: { api: 'usagePerDay', db: 'usage_per_day' },
  status: { api: 'status', db: 'status' },
  isCalibrated: { api: 'isCalibrated', db: 'is_calibrated' },
} as const;

/**
 * UI → API → DB field mappings for Points page
 */
export const PointsFieldMap = {
  currentBalance: { api: 'currentBalance', db: 'current_balance' },
  pendingPoints: { api: 'pendingPoints', db: 'pending_points' },
  lifetimeEarned: { api: 'lifetimeEarned', db: 'lifetime_earned' },
  lifetimeRedeemed: { api: 'lifetimeRedeemed', db: 'lifetime_redeemed' },
  // Computed fields (not in DB)
  cashValue: { api: 'cashValue', db: null, computed: 'currentBalance / 1000' },
  pendingCashValue: { api: 'pendingCashValue', db: null, computed: 'pendingPoints / 1000' },
} as const;

/**
 * UI → API → DB field mappings for Dashboard page
 */
export const DashboardFieldMap = {
  id: { api: 'id', db: 'id' },
  productId: { api: 'productId', db: 'product_id' },
  status: { api: 'status', db: 'status' },
  predictedEmptyDate: { api: 'predictedEmptyDate', db: 'predicted_empty_date' },
  reorderDate: { api: 'reorderDate', db: 'reorder_date' },
  currentAmountG: { api: 'currentAmountG', db: 'current_amount_g' },
  remainingCount: { api: 'remainingCount', db: 'remaining_count' },
  consumptionMode: { api: 'consumptionMode', db: 'consumption_mode' },
  isCalibrated: { api: 'isCalibrated', db: 'is_calibrated' },
} as const;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validate UserProduct API response
 */
export function validateUserProductResponse(data: unknown): UserProductWithProductContract {
  return UserProductWithProductSchema.parse(data);
}

/**
 * Validate Points Summary API response
 */
export function validatePointsSummaryResponse(data: unknown): PointsSummaryContract {
  return PointsSummarySchema.parse(data);
}

/**
 * Validate array of UserProducts
 */
export function validateUserProductsArray(data: unknown): UserProductWithProductContract[] {
  return z.array(UserProductWithProductSchema).parse(data);
}

// =============================================================================
// COMPUTED FIELD UTILITIES
// =============================================================================

/**
 * Calculate cost per day from purchasePrice and daysSupply
 */
export function computeCostPerDay(
  purchasePrice: number | null,
  daysSupply: number | null
): number | null {
  if (purchasePrice === null || daysSupply === null || daysSupply <= 0) {
    return null;
  }
  return purchasePrice / daysSupply;
}

/**
 * Calculate cost per serving
 */
export function computeCostPerServing(
  purchasePrice: number | null,
  daysSupply: number | null,
  usagePerDay: number | null
): number | null {
  if (purchasePrice === null || daysSupply === null || usagePerDay === null) {
    return null;
  }
  if (daysSupply <= 0 || usagePerDay <= 0) {
    return null;
  }
  const totalServings = daysSupply * usagePerDay;
  return purchasePrice / totalServings;
}

/**
 * Calculate annual cost
 */
export function computeAnnualCost(costPerDay: number | null): number | null {
  if (costPerDay === null) return null;
  return costPerDay * 365;
}

/**
 * Calculate monthly cost
 */
export function computeMonthlyCost(annualCost: number | null): number | null {
  if (annualCost === null) return null;
  return annualCost / 12;
}

/**
 * Convert points to cash value
 */
export function pointsToCash(points: number): number {
  return points / 1000;
}

/**
 * Convert cash to points
 */
export function cashToPoints(cash: number): number {
  return Math.round(cash * 1000);
}

// =============================================================================
// CONTRACT VERIFICATION
// =============================================================================

export interface ContractVerificationResult {
  valid: boolean;
  mismatches: Array<{
    field: string;
    expected: string;
    actual: string;
    severity: 'critical' | 'warning' | 'info';
  }>;
}

/**
 * Verify that an object matches expected contract shape
 */
export function verifyContract(
  data: Record<string, unknown>,
  expectedFields: Record<string, { api: string; db: string | null }>
): ContractVerificationResult {
  const mismatches: ContractVerificationResult['mismatches'] = [];
  
  for (const [uiField, mapping] of Object.entries(expectedFields)) {
    const apiField = mapping.api;
    
    // Check if field exists (handle nested fields like 'product.name')
    const parts = apiField.split('.');
    let value: unknown = data;
    for (const part of parts) {
      if (value && typeof value === 'object' && part in value) {
        value = (value as Record<string, unknown>)[part];
      } else {
        value = undefined;
        break;
      }
    }
    
    if (value === undefined && mapping.db !== null) {
      mismatches.push({
        field: uiField,
        expected: `Field '${apiField}' to exist`,
        actual: 'undefined',
        severity: 'critical',
      });
    }
  }
  
  return {
    valid: mismatches.filter(m => m.severity === 'critical').length === 0,
    mismatches,
  };
}
