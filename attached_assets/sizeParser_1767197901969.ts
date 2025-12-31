/**
 * Smart Size Parser
 * Recognizes various measurement formats and converts to canonical units.
 * Supports: fluid ounces, milliliters, liters, grams, ounces, pounds, kilograms, counts
 */

export interface ParsedSize {
  value: number;
  unit: string;
  canonicalValue: number;
  canonicalUnit: 'ml' | 'g' | 'units';
  measurementType: 'volume' | 'weight' | 'count';
  displayText: string;
}

// Unit conversion factors to canonical units
const VOLUME_TO_ML: Record<string, number> = {
  'ml': 1,
  'milliliter': 1,
  'milliliters': 1,
  'millilitre': 1,
  'millilitres': 1,
  'l': 1000,
  'liter': 1000,
  'liters': 1000,
  'litre': 1000,
  'litres': 1000,
  'fl oz': 29.5735,
  'fl. oz': 29.5735,
  'fl.oz': 29.5735,
  'floz': 29.5735,
  'fluid oz': 29.5735,
  'fluid ounce': 29.5735,
  'fluid ounces': 29.5735,
  'oz fl': 29.5735,
  'cup': 236.588,
  'cups': 236.588,
  'tbsp': 14.787,
  'tablespoon': 14.787,
  'tablespoons': 14.787,
  'tsp': 4.929,
  'teaspoon': 4.929,
  'teaspoons': 4.929,
  'gal': 3785.41,
  'gallon': 3785.41,
  'gallons': 3785.41,
  'pt': 473.176,
  'pint': 473.176,
  'pints': 473.176,
  'qt': 946.353,
  'quart': 946.353,
  'quarts': 946.353,
};

const WEIGHT_TO_GRAMS: Record<string, number> = {
  'g': 1,
  'gram': 1,
  'grams': 1,
  'gramme': 1,
  'grammes': 1,
  'kg': 1000,
  'kilogram': 1000,
  'kilograms': 1000,
  'kilo': 1000,
  'kilos': 1000,
  'oz': 28.3495,
  'ounce': 28.3495,
  'ounces': 28.3495,
  'lb': 453.592,
  'lbs': 453.592,
  'pound': 453.592,
  'pounds': 453.592,
  'mg': 0.001,
  'milligram': 0.001,
  'milligrams': 0.001,
};

const _COUNT_UNITS: Set<string> = new Set([
  'count', 'counts', 'ct', 'ea', 'each', 'pc', 'pcs', 'piece', 'pieces',
  'unit', 'units', 'tablet', 'tablets', 'tab', 'tabs', 'pill', 'pills',
  'capsule', 'capsules', 'cap', 'caps', 'roll', 'rolls', 'sheet', 'sheets',
  'pod', 'pods', 'packet', 'packets', 'sachet', 'sachets', 'serving', 'servings',
  'scoop', 'scoops', 'dose', 'doses', 'application', 'applications',
  'wipe', 'wipes', 'pad', 'pads', 'strip', 'strips', 'bar', 'bars',
]);

// Patterns to match various input formats
const SIZE_PATTERNS = [
  // Volume patterns - fl oz first to avoid confusion with weight oz
  { pattern: /^([\d.,]+)\s*(fl\.?\s*oz\.?|fluid\s*oz\.?|fluid\s*ounces?)$/i, type: 'volume' as const, unit: 'fl oz' },
  { pattern: /^([\d.,]+)\s*(ml|milliliters?|millilitres?)$/i, type: 'volume' as const, unit: 'ml' },
  { pattern: /^([\d.,]+)\s*(l|liters?|litres?)$/i, type: 'volume' as const, unit: 'l' },
  { pattern: /^([\d.,]+)\s*(cups?|c)$/i, type: 'volume' as const, unit: 'cup' },
  { pattern: /^([\d.,]+)\s*(tbsp|tablespoons?)$/i, type: 'volume' as const, unit: 'tbsp' },
  { pattern: /^([\d.,]+)\s*(tsp|teaspoons?)$/i, type: 'volume' as const, unit: 'tsp' },
  { pattern: /^([\d.,]+)\s*(gal|gallons?)$/i, type: 'volume' as const, unit: 'gal' },
  { pattern: /^([\d.,]+)\s*(pt|pints?)$/i, type: 'volume' as const, unit: 'pt' },
  { pattern: /^([\d.,]+)\s*(qt|quarts?)$/i, type: 'volume' as const, unit: 'qt' },
  
  // Weight patterns
  { pattern: /^([\d.,]+)\s*(g|grams?|grammes?)$/i, type: 'weight' as const, unit: 'g' },
  { pattern: /^([\d.,]+)\s*(kg|kilos?|kilograms?)$/i, type: 'weight' as const, unit: 'kg' },
  { pattern: /^([\d.,]+)\s*(oz|ounces?)$/i, type: 'weight' as const, unit: 'oz' },
  { pattern: /^([\d.,]+)\s*(lbs?|pounds?)$/i, type: 'weight' as const, unit: 'lb' },
  { pattern: /^([\d.,]+)\s*(mg|milligrams?)$/i, type: 'weight' as const, unit: 'mg' },
  
  // Count patterns
  { pattern: /^([\d.,]+)\s*(ct|count|counts|ea|each)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(tablets?|tabs?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(pills?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(capsules?|caps?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(rolls?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(sheets?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(pods?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(pcs?|pieces?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(servings?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(scoops?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(wipes?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(pads?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(strips?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(bars?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(packets?|sachets?)$/i, type: 'count' as const, unit: 'units' },
  { pattern: /^([\d.,]+)\s*(units?)$/i, type: 'count' as const, unit: 'units' },
];

/**
 * Parse a size string and convert to canonical units
 */
export function parseSize(input: string): ParsedSize | null {
  if (!input || typeof input !== 'string') {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  // Try to match against known patterns
  for (const { pattern, type, unit } of SIZE_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match) {
      const numStr = match[1].replace(',', '.');
      const value = parseFloat(numStr);
      
      if (isNaN(value) || value < 0) {
        continue;
      }

      let canonicalValue: number;
      let canonicalUnit: 'ml' | 'g' | 'units';
      let displayText: string;

      if (type === 'volume') {
        const factor = VOLUME_TO_ML[unit.toLowerCase()] || 1;
        canonicalValue = Math.round(value * factor * 100) / 100;
        canonicalUnit = 'ml';
        displayText = `${value} ${unit} → ${canonicalValue}ml`;
      } else if (type === 'weight') {
        const factor = WEIGHT_TO_GRAMS[unit.toLowerCase()] || 1;
        canonicalValue = Math.round(value * factor * 100) / 100;
        canonicalUnit = 'g';
        displayText = `${value} ${unit} → ${canonicalValue}g`;
      } else {
        canonicalValue = value;
        canonicalUnit = 'units';
        displayText = `${value} ${unit}`;
      }

      return {
        value,
        unit,
        canonicalValue,
        canonicalUnit,
        measurementType: type,
        displayText,
      };
    }
  }

  // Try parsing as just a number (returns null to let caller decide based on context)
  const numericValue = parseFloat(trimmed.replace(',', '.'));
  if (!isNaN(numericValue) && numericValue >= 0) {
    // Return null for bare numbers - let the caller decide the type based on context
    // This prevents misclassifying volumes/weights as counts
    return null;
  }

  return null;
}

/**
 * Parse a size string with a hint about expected measurement type
 * Falls back to the expected type for bare numbers
 */
export function parseSizeWithHint(
  input: string, 
  expectedType: 'volume' | 'weight' | 'count'
): ParsedSize | null {
  if (!input || typeof input !== 'string') {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  // First try the standard parser
  const standardResult = parseSize(trimmed);
  if (standardResult) {
    return standardResult;
  }

  // For bare numbers, apply the expected type
  const numericValue = parseFloat(trimmed.replace(',', '.'));
  if (!isNaN(numericValue) && numericValue >= 0) {
    const canonicalUnit = expectedType === 'volume' ? 'ml' : expectedType === 'weight' ? 'g' : 'units';
    const unitLabel = expectedType === 'volume' ? 'ml' : expectedType === 'weight' ? 'g' : 'units';
    
    return {
      value: numericValue,
      unit: unitLabel,
      canonicalValue: numericValue,
      canonicalUnit,
      measurementType: expectedType,
      displayText: `${numericValue} ${unitLabel}`,
    };
  }

  return null;
}

/**
 * Determine the expected measurement type for a product category
 */
export function getMeasurementTypeForCategory(category?: string): 'volume' | 'weight' | 'count' {
  if (!category) return 'count';

  const lower = category.toLowerCase();

  // Volume-based products
  if (
    lower.includes('liquid') ||
    lower.includes('beverage') ||
    lower.includes('juice') ||
    lower.includes('oil') ||
    lower.includes('shampoo') ||
    lower.includes('conditioner') ||
    lower.includes('lotion') ||
    lower.includes('soap') ||
    lower.includes('cleanser') ||
    lower.includes('body wash') ||
    lower.includes('hand wash') ||
    lower.includes('mouthwash') ||
    lower.includes('milk') ||
    lower.includes('cream') ||
    lower.includes('serum') ||
    lower.includes('detergent') ||
    lower.includes('softener') ||
    lower.includes('spray')
  ) {
    return 'volume';
  }

  // Weight-based products
  if (
    lower.includes('powder') ||
    lower.includes('protein') ||
    lower.includes('flour') ||
    lower.includes('sugar') ||
    lower.includes('coffee') ||
    lower.includes('tea') ||
    lower.includes('spice') ||
    lower.includes('butter') ||
    lower.includes('cheese') ||
    lower.includes('meat')
  ) {
    return 'weight';
  }

  // Count-based products
  return 'count';
}

/**
 * Get the appropriate unit label for display based on measurement type
 */
export function getUnitLabelForType(type: 'volume' | 'weight' | 'count'): { label: string; unit: string; placeholder: string } {
  switch (type) {
    case 'volume':
      return {
        label: 'Total volume',
        unit: 'ml or fl oz',
        placeholder: 'e.g., 33.8 fl oz or 1000ml',
      };
    case 'weight':
      return {
        label: 'Total weight',
        unit: 'g or oz',
        placeholder: 'e.g., 2lb or 908g',
      };
    case 'count':
      return {
        label: 'Total quantity',
        unit: 'units',
        placeholder: 'e.g., 100 tablets or 24 rolls',
      };
  }
}

/**
 * Format a canonical value for display
 */
export function formatCanonicalValue(value: number, unit: 'ml' | 'g' | 'units'): string {
  if (unit === 'ml') {
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}L`;
    }
    return `${Math.round(value)}ml`;
  }
  if (unit === 'g') {
    if (value >= 1000) {
      return `${(value / 1000).toFixed(2)}kg`;
    }
    return `${Math.round(value)}g`;
  }
  return `${Math.round(value)} units`;
}
