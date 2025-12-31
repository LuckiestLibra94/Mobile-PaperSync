// Core calculation utilities for consumables tracking
import { differenceInDays, addDays, format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

export interface ProductCalculations {
  dailyUseG: number;
  netProductG: number;
  daysToEmpty: number;
  reorderDate: Date;
  reorderDateFormatted: string;
  daysRemaining: number;
  servingsRemaining: number;
  currentRemainingG: number;
  costPerServing?: number;
  totalRemainingValue?: number;
  totalServings?: number;
  // Multi-pack tracking
  packInfo?: {
    unitsPerPack: number;
    activeUnitNumber: number;
    currentUnitDaysRemaining: number; // Days until current jar runs out
    totalPackDaysRemaining: number; // Days until entire pack runs out
    currentUnitReorderDate: Date; // When to reorder based on current jar
    totalPackReorderDate: Date; // When to reorder based on entire pack
    currentUnitReorderDateFormatted: string;
    totalPackReorderDateFormatted: string;
  };
}

export function calculateProductStats(
  servingWeightG: number,
  dailyServings: number,
  fullWeightG: number | null,
  emptyWeightG: number | null,
  reorderLeadDays: number,
  startDateIso: string | null,
  currentWeightG?: number | null,
  purchaseCost?: number | null,
  unitsPerPack?: number,
  activeUnitNumber?: number,
  manualConsumedG?: number,
  userTimezone?: string | null
): ProductCalculations | null {
  const dailyUseG = servingWeightG * dailyServings;

  if (fullWeightG === null || emptyWeightG === null || !startDateIso) {
    return null;
  }

  const netProductG = fullWeightG - emptyWeightG;
  const daysToEmpty = netProductG / dailyUseG;
  
  // If we have a current weight from reweighing, use it to calculate remaining days
  // Otherwise, fall back to time-based calculation
  let daysRemaining: number;
  let reorderDate: Date;
  let currentRemainingG: number;
  
  if (currentWeightG !== undefined && currentWeightG !== null) {
    // Use actual measured weight as baseline, subtract consumption logged since measurement
    // Note: currentWeightG is already NET product weight (empty weight subtracted upstream)
    // manualConsumedG includes only logs AFTER the most recent measurement
    currentRemainingG = Math.max(0, currentWeightG - (manualConsumedG || 0));
    daysRemaining = Math.max(0, Math.ceil(currentRemainingG / dailyUseG));
    
    // Calculate reorder date from today + days remaining - lead time
    const today = new Date();
    const emptyDate = addDays(today, daysRemaining);
    reorderDate = addDays(emptyDate, -reorderLeadDays);
  } else {
    // Fall back to time-based calculation (no reweigh data available)
    const startDate = new Date(startDateIso);
    
    // Use user's timezone for accurate "today" calculation
    const today = userTimezone 
      ? toZonedTime(new Date(), userTimezone)
      : new Date();
    
    const daysSinceStart = differenceInDays(today, startDate);
    
    // Use manual logs as source of truth when available, otherwise fall back to time-based estimate
    // Don't double-count by adding both - manual logs REPLACE the auto-estimate
    let consumedG: number;
    if (manualConsumedG && manualConsumedG > 0) {
      // User has been manually logging - trust their logs over estimates
      consumedG = manualConsumedG;
    } else {
      // No manual logs - use time-based estimate
      consumedG = Math.min(dailyUseG * daysSinceStart, netProductG);
    }
    
    currentRemainingG = Math.max(0, netProductG - consumedG);
    daysRemaining = Math.max(0, Math.ceil(currentRemainingG / dailyUseG));
    
    // Calculate reorder date from today + days remaining - lead time
    // (same logic as measurement branch - manual logs adjust the forecast)
    const emptyDate = addDays(today, daysRemaining);
    reorderDate = addDays(emptyDate, -reorderLeadDays);
  }
  
  // Calculate servings remaining (with guard against zero/invalid serving weight)
  const servingsRemaining = servingWeightG > 0 
    ? Math.max(0, Math.floor(currentRemainingG / servingWeightG))
    : 0;
  
  // Calculate cost-related metrics if purchase cost is available
  let costPerServing: number | undefined;
  let totalRemainingValue: number | undefined;
  let totalServings: number | undefined;
  
  if (purchaseCost && purchaseCost > 0 && servingWeightG > 0 && netProductG > 0) {
    // Use precise division for accurate cost calculations (no flooring)
    totalServings = netProductG / servingWeightG;
    costPerServing = purchaseCost / totalServings;
    totalRemainingValue = (currentRemainingG / servingWeightG) * costPerServing;
  }
  
  // Multi-pack tracking: Calculate dual horizons if this is a multi-pack purchase
  let packInfo;
  if (unitsPerPack && unitsPerPack > 1 && activeUnitNumber) {
    // Defensive: Clamp activeUnitNumber to valid range (1 to unitsPerPack)
    const clampedActiveUnit = Math.max(1, Math.min(activeUnitNumber, unitsPerPack));
    
    // Current unit depletion: Based on current jar/unit
    const currentUnitDaysRemaining = daysRemaining;
    const today = new Date();
    const currentUnitEmptyDate = addDays(today, currentUnitDaysRemaining);
    const currentUnitReorderDate = addDays(currentUnitEmptyDate, -reorderLeadDays);
    
    // Total pack depletion: Based on remaining units in the pack
    const remainingUnits = Math.max(1, unitsPerPack - clampedActiveUnit + 1); // +1 includes current unit
    const totalPackDaysRemaining = Math.max(0, currentUnitDaysRemaining + ((remainingUnits - 1) * daysToEmpty));
    const totalPackEmptyDate = addDays(today, totalPackDaysRemaining);
    const totalPackReorderDate = addDays(totalPackEmptyDate, -reorderLeadDays);
    
    packInfo = {
      unitsPerPack,
      activeUnitNumber: clampedActiveUnit,
      currentUnitDaysRemaining,
      totalPackDaysRemaining,
      currentUnitReorderDate,
      totalPackReorderDate,
      currentUnitReorderDateFormatted: format(currentUnitReorderDate, "MMM d, yyyy"),
      totalPackReorderDateFormatted: format(totalPackReorderDate, "MMM d, yyyy"),
    };
  }
  
  return {
    dailyUseG,
    netProductG,
    daysToEmpty,
    reorderDate,
    reorderDateFormatted: format(reorderDate, "MMM d, yyyy"),
    daysRemaining,
    servingsRemaining,
    currentRemainingG,
    costPerServing,
    totalRemainingValue,
    totalServings,
    packInfo,
  };
}

export function calculateAdaptiveCorrection(
  currentServingWeightG: number,
  dailyServings: number,
  fullWeightG: number,
  emptyWeightG: number,
  startDateIso: string | null
): number {
  if (!startDateIso) return currentServingWeightG;
  
  const dailyUseG = currentServingWeightG * dailyServings;
  const netProductG = fullWeightG - emptyWeightG;
  const expectedDays = netProductG / dailyUseG;
  
  const startDate = new Date(startDateIso);
  const today = new Date();
  const actualDays = differenceInDays(today, startDate);
  
  if (actualDays <= 0) return currentServingWeightG;
  
  const correctionFactor = expectedDays / actualDays;
  const newDailyUse = dailyUseG * correctionFactor;
  const newServingWeightG = newDailyUse / dailyServings;
  
  return newServingWeightG;
}

export function getUrgencyLevel(daysRemaining: number): 'plenty' | 'reorder-soon' | 'urgent' {
  if (daysRemaining > 14) return 'plenty';
  if (daysRemaining > 7) return 'reorder-soon';
  return 'urgent';
}

export function getUrgencyColor(urgency: 'plenty' | 'reorder-soon' | 'urgent'): string {
  switch (urgency) {
    case 'plenty':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'reorder-soon':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'urgent':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
  }
}

// Universal cost calculation for all product types (count, weight, volume)
export interface UniversalProductData {
  purchaseCost?: number | null;
  // Count-based
  totalUnits?: number | null;
  currentUnits?: number | null;
  unitsPerServing?: number | null;
  // Weight-based
  fullWeightG?: number | null;
  emptyWeightG?: number | null;
  currentWeightG?: number | null;
  servingWeightG?: number | null;
  // Volume-based
  totalVolumeMl?: number | null;
  currentVolumeMl?: number | null;
  servingSizeMl?: number | null;
  // Frequency
  dailyServings?: number | null;
}

export interface UniversalCostResult {
  costPerServing: number | null;
  dailyCost: number | null;
  weeklyCost: number | null;
  monthlyCost: number | null;
  annualCost: number | null;
  totalServings: number | null;
  remainingServings: number | null;
  remainingValue: number | null;
  daysSupply: number | null;
}

export function calculateUniversalCosts(data: UniversalProductData): UniversalCostResult {
  const result: UniversalCostResult = {
    costPerServing: null,
    dailyCost: null,
    weeklyCost: null,
    monthlyCost: null,
    annualCost: null,
    totalServings: null,
    remainingServings: null,
    remainingValue: null,
    daysSupply: null,
  };

  if (!data.purchaseCost || data.purchaseCost <= 0) return result;
  
  const dailyServings = data.dailyServings ?? 1;
  if (dailyServings <= 0) return result;

  let totalServings: number | null = null;
  let remainingServings: number | null = null;

  // Count-based products (paper towels, pills, pods)
  if (data.totalUnits && data.totalUnits > 0) {
    const unitsPerServing = data.unitsPerServing ?? 1;
    totalServings = data.totalUnits / unitsPerServing;
    if (data.currentUnits !== null && data.currentUnits !== undefined) {
      remainingServings = data.currentUnits / unitsPerServing;
    } else {
      remainingServings = totalServings;
    }
  }
  // Weight-based products (protein powder, scent beads)
  // Note: currentWeightG is stored as NET weight (container already removed), not gross weight
  else if (data.fullWeightG && data.emptyWeightG !== undefined && data.emptyWeightG !== null && data.servingWeightG && data.servingWeightG > 0) {
    const netWeight = data.fullWeightG - data.emptyWeightG;
    // VALIDATION: Serving size cannot be larger than net weight (data corruption check)
    // If servingWeightG > netWeight, the data is clearly invalid - skip calculation
    if (netWeight > 0 && data.servingWeightG <= netWeight) {
      totalServings = netWeight / data.servingWeightG;
      if (data.currentWeightG !== null && data.currentWeightG !== undefined) {
        // currentWeightG is already net weight - do NOT subtract emptyWeightG again
        remainingServings = Math.max(0, data.currentWeightG) / data.servingWeightG;
      } else {
        remainingServings = totalServings;
      }
    }
  }
  // Volume-based products (detergent, shampoo, cologne)
  // VALIDATION: Serving size cannot be larger than total volume (data corruption check)
  else if (data.totalVolumeMl && data.totalVolumeMl > 0 && data.servingSizeMl && data.servingSizeMl > 0 && data.servingSizeMl <= data.totalVolumeMl) {
    totalServings = data.totalVolumeMl / data.servingSizeMl;
    if (data.currentVolumeMl !== null && data.currentVolumeMl !== undefined) {
      remainingServings = data.currentVolumeMl / data.servingSizeMl;
    } else {
      remainingServings = totalServings;
    }
  }

  if (totalServings === null || totalServings <= 0) return result;
  
  // VALIDATION: Must have at least 1 serving (product should yield at least one use)
  // If totalServings < 1, the serving size is larger than the container - data is invalid
  if (totalServings < 1) return result;
  
  const costPerServing = data.purchaseCost / totalServings;
  
  // VALIDATION: Cost per serving sanity check
  // If costPerServing > $100, likely bad data (serving size too small or container size wrong)
  // Most consumer products cost well under $100 per use
  if (costPerServing > 100) return result;

  result.totalServings = totalServings;
  result.remainingServings = remainingServings;
  result.costPerServing = costPerServing;
  result.dailyCost = result.costPerServing * dailyServings;
  result.weeklyCost = result.dailyCost * 7;
  result.monthlyCost = result.dailyCost * 30;
  result.annualCost = result.dailyCost * 365;
  
  if (remainingServings !== null) {
    result.remainingValue = remainingServings * result.costPerServing;
    result.daysSupply = remainingServings / dailyServings;
  }

  return result;
}
