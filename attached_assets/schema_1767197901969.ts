import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  doublePrecision,
  boolean,
  pgEnum,
  unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { sql, relations } from "drizzle-orm";

// Consumption mode enum for type-safe consumption tracking
export const consumptionModeEnum = pgEnum('consumption_mode', ['weight', 'count', 'volume']);

// Product group type enum for distinguishing location vs custom groups
export const groupTypeEnum = pgEnum('group_type', ['location', 'custom']);

// Auth provider enum for multi-provider authentication
// Note: 'replit' kept for backward compatibility but no longer used
export const authProviderEnum = pgEnum('auth_provider', ['email', 'google', 'replit']);

// Sponsored ad media type enum
export const mediaTypeEnum = pgEnum('media_type', ['image', 'video']);

// Sponsored ad aspect ratio enum
export const aspectRatioEnum = pgEnum('aspect_ratio', ['16:9', '1:1', '9:16']);

// Household member role enum for collaboration system
export const householdRoleEnum = pgEnum('household_role', ['owner', 'member']);

// Session storage table for authentication (used by express-session with PostgreSQL store)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table - supports multiple auth providers
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: varchar("password"), // Nullable for Google OAuth users
  googleId: varchar("google_id").unique(), // Nullable for email/password users
  authProvider: authProviderEnum("auth_provider").notNull().default('email'),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  timezone: varchar("timezone"), // IANA timezone (e.g., "America/New_York", "Asia/Tokyo")
  isAdmin: boolean("is_admin").notNull().default(false),
  // Bot prevention and account security fields
  isEmailVerified: boolean("is_email_verified").notNull().default(false),
  emailVerificationToken: varchar("email_verification_token"),
  emailVerificationExpires: timestamp("email_verification_expires"),
  signupIp: varchar("signup_ip"),
  signupUserAgent: varchar("signup_user_agent"),
  lastLoginAt: timestamp("last_login_at"),
  loginCount: integer("login_count").notNull().default(0),
  isSuspicious: boolean("is_suspicious").notNull().default(false),
  isDisabled: boolean("is_disabled").notNull().default(false),
  disabledReason: varchar("disabled_reason"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// User onboarding tracking table
export const userOnboarding = pgTable("user_onboarding", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  hasSeenSamples: boolean("has_seen_samples").notNull().default(false),
  hasCalibrated: boolean("has_calibrated").notNull().default(false),
  hasCompletedSmartImport: boolean("has_completed_smart_import").notNull().default(false),
  dismissedWelcomeAt: timestamp("dismissed_welcome_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserOnboardingSchema = createInsertSchema(userOnboarding).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserOnboarding = z.infer<typeof insertUserOnboardingSchema>;
export type UserOnboarding = typeof userOnboarding.$inferSelect;

// User demographics table - optional data for insights
export const userDemographics = pgTable("user_demographics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  householdSize: integer("household_size"), // 1, 2, 3, 4, 5+
  ageRange: varchar("age_range"), // "18-24", "25-34", "35-44", "45-54", "55-64", "65+"
  incomeRange: varchar("income_range"), // "<25k", "25-50k", "50-75k", "75-100k", "100-150k", "150k+"
  region: varchar("region"), // Auto-detected from IP or user-provided
  hasConsentedToDataSales: boolean("has_consented_to_data_sales").notNull().default(false),
  consentedAt: timestamp("consented_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserDemographicsSchema = createInsertSchema(userDemographics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserDemographics = z.infer<typeof insertUserDemographicsSchema>;
export type UserDemographics = typeof userDemographics.$inferSelect;

// User calibrations table - stores personalized measurement calibrations (STEP 5 of Question Optimizer)
// e.g., "handful" = 30g, "wad" = 6 squares - never ask same question again
export const userCalibrations = pgTable("user_calibrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  calibrationKey: varchar("calibration_key").notNull(), // e.g., "handful_scent_beads", "wad_toilet_paper"
  calibrationValue: doublePrecision("calibration_value").notNull(), // e.g., 30 (for grams)
  calibrationUnit: varchar("calibration_unit").notNull(), // e.g., "g", "count", "ml"
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_user_calibrations_user_key").on(table.userId, table.calibrationKey),
  unique("user_calibrations_unique").on(table.userId, table.calibrationKey),
]);

export const insertUserCalibrationSchema = createInsertSchema(userCalibrations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserCalibration = z.infer<typeof insertUserCalibrationSchema>;
export type UserCalibration = typeof userCalibrations.$inferSelect;

// Consent ledger - verifiable consent tracking for anonymized users
export const consentLedger = pgTable("consent_ledger", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  anonymousUserId: varchar("anonymous_user_id").notNull(), // Hashed userId
  version: varchar("version").notNull(), // Consent version (e.g., timestamp or UUID)
  grantedAt: timestamp("granted_at").notNull(),
  revokedAt: timestamp("revoked_at"), // null if still active
  status: varchar("status").notNull().default("active"), // "active" or "revoked"
  // Demographic snapshot captured at time of consent (for purchase behavior bucketing)
  householdSize: integer("household_size"),
  ageRange: varchar("age_range"),
  incomeRange: varchar("income_range"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("consent_ledger_anonymous_user_idx").on(table.anonymousUserId),
  index("consent_ledger_status_idx").on(table.status)
]);

export const insertConsentLedgerSchema = createInsertSchema(consentLedger).omit({
  id: true,
  createdAt: true,
});

export type InsertConsentLedger = z.infer<typeof insertConsentLedgerSchema>;
export type ConsentLedger = typeof consentLedger.$inferSelect;

// Sponsored Ads table - Native content sponsorship system
export const sponsoredAds = pgTable("sponsored_ads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  headline: varchar("headline", { length: 200 }).notNull(),
  body: text("body").notNull(),
  mediaType: mediaTypeEnum("media_type").notNull().default('image'),
  imageUrl: varchar("image_url"), // Nullable - required only for image type
  videoUrl: varchar("video_url"), // Nullable - required only for video type
  aspectRatio: aspectRatioEnum("aspect_ratio").notNull().default('16:9'),
  ctaUrl: varchar("cta_url").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  impressions: integer("impressions").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  // Composite index: WHERE is_active = true ORDER BY created_at DESC (prevents filesort)
  index("sponsored_ads_active_created_idx").on(table.isActive, table.createdAt.desc()),
]);

export const insertSponsoredAdSchema = createInsertSchema(sponsoredAds).omit({
  id: true,
  impressions: true,
  clicks: true,
  createdAt: true,
  updatedAt: true,
}).refine(
  (data) => {
    // If mediaType is 'image', imageUrl is required
    if (data.mediaType === 'image') {
      return !!data.imageUrl;
    }
    // If mediaType is 'video', videoUrl is required
    if (data.mediaType === 'video') {
      return !!data.videoUrl;
    }
    return true;
  },
  {
    message: "Image URL is required for image ads, Video URL is required for video ads",
  }
);

export type InsertSponsoredAd = z.infer<typeof insertSponsoredAdSchema>;
export type SponsoredAd = typeof sponsoredAds.$inferSelect;

// Advertiser Analytics Tokens - Shareable links for advertiser performance tracking
export const advertiserTokens = pgTable("advertiser_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: varchar("token").notNull().unique(), // Secure random token for URL
  advertiserName: varchar("advertiser_name").notNull(), // Display name for the advertiser
  sponsoredAdIds: text("sponsored_ad_ids").array().notNull(), // Array of ad IDs this token can access
  createdBy: varchar("created_by").notNull(), // Admin email who created it
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at"), // Optional expiration date
  isActive: boolean("is_active").notNull().default(true),
}, (table) => [
  index("advertiser_tokens_token_idx").on(table.token),
  index("advertiser_tokens_active_idx").on(table.isActive)
]);

export const insertAdvertiserTokenSchema = createInsertSchema(advertiserTokens).omit({
  id: true,
  createdAt: true,
});

export type InsertAdvertiserToken = z.infer<typeof insertAdvertiserTokenSchema>;
export type AdvertiserToken = typeof advertiserTokens.$inferSelect;

// Purchase behavior tracking table - anonymized for data monetization
export const purchaseBehavior = pgTable("purchase_behavior", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  anonymousUserId: varchar("anonymous_user_id").notNull(), // Hashed userId, no direct link
  consentLedgerId: varchar("consent_ledger_id").notNull(), // FK to active consent ledger entry
  demographicBucket: varchar("demographic_bucket"), // e.g., "Female_25-34_Urban_50-75k"
  productCategory: varchar("product_category").notNull(),
  brand: varchar("brand"),
  pricePoint: varchar("price_point"), // "budget", "mid", "premium"
  purchasedAt: timestamp("purchased_at").notNull().defaultNow(),
  clickedAffiliateLink: boolean("clicked_affiliate_link").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("purchase_behavior_bucket_category_idx").on(table.demographicBucket, table.productCategory),
  index("purchase_behavior_consent_ledger_idx").on(table.consentLedgerId)
]);

export const insertPurchaseBehaviorSchema = createInsertSchema(purchaseBehavior).omit({
  id: true,
  createdAt: true,
});

export type InsertPurchaseBehavior = z.infer<typeof insertPurchaseBehaviorSchema>;
export type PurchaseBehavior = typeof purchaseBehavior.$inferSelect;

// ============================================
// B2B DATA INTELLIGENCE PLATFORM TABLES
// ============================================

// Partner tier enum for B2B API access
export const partnerTierEnum = pgEnum('partner_tier', ['core_insights', 'advanced_cohorts', 'reorder_api', 'enterprise']);

// Household profiles - detailed demographic data for consumption prediction
export const householdProfiles = pgTable("household_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  totalMembers: integer("total_members").notNull().default(1),
  adults: integer("adults").notNull().default(1),
  children: integer("children").notNull().default(0),
  infants: integer("infants").notNull().default(0),
  pets: integer("pets").notNull().default(0),
  petTypes: text("pet_types").array().default(sql`'{}'::text[]`),
  washerCapacityLbs: doublePrecision("washer_capacity_lbs"),
  washerType: varchar("washer_type"), // "top_load", "front_load", "he"
  dishwasherCapacity: varchar("dishwasher_capacity"), // "compact", "standard", "large"
  homeSqFt: integer("home_sq_ft"),
  homeType: varchar("home_type"), // "apartment", "townhouse", "house"
  bathrooms: integer("bathrooms"),
  region: varchar("region"), // "northeast", "midwest", "south", "west"
  state: varchar("state"),
  workFromHome: boolean("work_from_home").notNull().default(false),
  frequentEntertaining: boolean("frequent_entertaining").notNull().default(false),
  healthConscious: boolean("health_conscious").notNull().default(false),
  budgetConscious: boolean("budget_conscious").notNull().default(false),
  ecoConscious: boolean("eco_conscious").notNull().default(false),
  completenessScore: integer("completeness_score").notNull().default(0), // 0-100
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("household_profiles_user_idx").on(table.userId),
  index("household_profiles_region_idx").on(table.region),
]);

export const insertHouseholdProfileSchema = createInsertSchema(householdProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertHouseholdProfile = z.infer<typeof insertHouseholdProfileSchema>;
export type HouseholdProfile = typeof householdProfiles.$inferSelect;

// Event hub - central telemetry for all user interactions
export const eventHub = pgTable("event_hub", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  anonymousUserId: varchar("anonymous_user_id").notNull(), // SHA-256 hashed userId
  eventType: varchar("event_type").notNull(), // "product_add", "usage_log", "prediction", "runout", "reorder"
  eventData: jsonb("event_data").notNull(), // Flexible payload based on eventType
  productCategory: varchar("product_category"),
  productBrand: varchar("product_brand"),
  sessionId: varchar("session_id"),
  consentVersion: varchar("consent_version"), // FK to consent ledger version
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("event_hub_user_idx").on(table.userId),
  index("event_hub_type_idx").on(table.eventType),
  index("event_hub_category_idx").on(table.productCategory),
  index("event_hub_created_idx").on(table.createdAt),
]);

export const insertEventHubSchema = createInsertSchema(eventHub).omit({
  id: true,
  createdAt: true,
});

export type InsertEventHub = z.infer<typeof insertEventHubSchema>;
export type EventHub = typeof eventHub.$inferSelect;

// Prediction feedback - capture accuracy for Bayesian learning
export const predictionFeedback = pgTable("prediction_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  userProductId: varchar("user_product_id").notNull(),
  predictedRunoutDate: timestamp("predicted_runout_date"),
  actualRunoutDate: timestamp("actual_runout_date").notNull(),
  daysDifference: integer("days_difference"), // Positive = ran out later, negative = earlier
  accuracy: varchar("accuracy").notNull(), // "accurate", "early", "late"
  inferenceTier: varchar("inference_tier"), // "cache", "heuristics", "community", "ai"
  productCategory: varchar("product_category"),
  householdSize: integer("household_size"),
  userComment: text("user_comment"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("prediction_feedback_user_idx").on(table.userId),
  index("prediction_feedback_accuracy_idx").on(table.accuracy),
  index("prediction_feedback_tier_idx").on(table.inferenceTier),
  index("prediction_feedback_category_idx").on(table.productCategory),
]);

export const insertPredictionFeedbackSchema = createInsertSchema(predictionFeedback).omit({
  id: true,
  createdAt: true,
});

export type InsertPredictionFeedback = z.infer<typeof insertPredictionFeedbackSchema>;
export type PredictionFeedback = typeof predictionFeedback.$inferSelect;

// B2B partners - partner accounts with subscription tiers
export const b2bPartners = pgTable("b2b_partners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: varchar("company_name").notNull(),
  contactEmail: varchar("contact_email").notNull(),
  contactName: varchar("contact_name"),
  tier: partnerTierEnum("tier").notNull().default('core_insights'),
  isActive: boolean("is_active").notNull().default(true),
  billingEmail: varchar("billing_email"),
  monthlyBudgetCents: integer("monthly_budget_cents"), // API call budget
  usageThisMonth: integer("usage_this_month").notNull().default(0),
  lastBillingReset: timestamp("last_billing_reset").defaultNow(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("b2b_partners_email_idx").on(table.contactEmail),
  index("b2b_partners_tier_idx").on(table.tier),
  index("b2b_partners_active_idx").on(table.isActive),
]);

export const insertB2bPartnerSchema = createInsertSchema(b2bPartners).omit({
  id: true,
  usageThisMonth: true,
  lastBillingReset: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertB2bPartner = z.infer<typeof insertB2bPartnerSchema>;
export type B2bPartner = typeof b2bPartners.$inferSelect;

// B2B order status enum
export const b2bOrderStatusEnum = pgEnum('b2b_order_status', ['pending', 'completed', 'failed', 'refunded']);

// B2B orders - track partner subscription payments via PayPal
export const b2bOrders = pgTable("b2b_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").references(() => b2bPartners.id, { onDelete: 'set null' }),
  paypalOrderId: varchar("paypal_order_id"),
  tier: partnerTierEnum("tier").notNull(),
  billingPeriod: varchar("billing_period").notNull(), // 'monthly' or 'annual'
  amountCents: integer("amount_cents").notNull(),
  currency: varchar("currency").notNull().default('USD'),
  status: b2bOrderStatusEnum("status").notNull().default('pending'),
  companyName: varchar("company_name").notNull(),
  contactEmail: varchar("contact_email").notNull(),
  contactName: varchar("contact_name"),
  paypalPayerEmail: varchar("paypal_payer_email"),
  capturedAt: timestamp("captured_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("b2b_orders_partner_idx").on(table.partnerId),
  index("b2b_orders_paypal_idx").on(table.paypalOrderId),
  index("b2b_orders_status_idx").on(table.status),
]);

export const insertB2bOrderSchema = createInsertSchema(b2bOrders).omit({
  id: true,
  capturedAt: true,
  createdAt: true,
});

export type InsertB2bOrder = z.infer<typeof insertB2bOrderSchema>;
export type B2bOrder = typeof b2bOrders.$inferSelect;

// Partner API keys - secure API access with rate limiting
export const partnerApiKeys = pgTable("partner_api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull().references(() => b2bPartners.id, { onDelete: 'cascade' }),
  apiKeyHash: varchar("api_key_hash").notNull(), // SHA-256 hash of the key
  keyPrefix: varchar("key_prefix").notNull(), // First 8 chars for identification
  name: varchar("name").notNull(), // Descriptive name for the key
  isActive: boolean("is_active").notNull().default(true),
  rateLimit: integer("rate_limit").notNull().default(1000), // Requests per hour
  lastUsedAt: timestamp("last_used_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("partner_api_keys_partner_idx").on(table.partnerId),
  index("partner_api_keys_hash_idx").on(table.apiKeyHash),
  index("partner_api_keys_prefix_idx").on(table.keyPrefix),
]);

export const insertPartnerApiKeySchema = createInsertSchema(partnerApiKeys).omit({
  id: true,
  lastUsedAt: true,
  createdAt: true,
});

export type InsertPartnerApiKey = z.infer<typeof insertPartnerApiKeySchema>;
export type PartnerApiKey = typeof partnerApiKeys.$inferSelect;

// Aggregated cohorts - pre-computed anonymized data for B2B
export const aggregatedCohorts = pgTable("aggregated_cohorts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cohortKey: varchar("cohort_key").notNull(), // e.g., "laundry_detergent_household_4_west"
  productCategory: varchar("product_category").notNull(),
  householdSizeMin: integer("household_size_min"),
  householdSizeMax: integer("household_size_max"),
  region: varchar("region"),
  seasonalPeriod: varchar("seasonal_period"), // "Q1", "Q2", "summer", "winter"
  householdCount: integer("household_count").notNull(), // Must be 50+ for privacy
  avgDaysToDepletion: doublePrecision("avg_days_to_depletion"),
  stdDevDays: doublePrecision("std_dev_days"),
  avgServingsPerDay: doublePrecision("avg_servings_per_day"),
  avgCostPerServing: doublePrecision("avg_cost_per_serving"),
  topBrands: text("top_brands").array().default(sql`'{}'::text[]`),
  reorderRate: doublePrecision("reorder_rate"), // Percentage that reorder
  avgReorderLeadDays: doublePrecision("avg_reorder_lead_days"),
  aggregatedAt: timestamp("aggregated_at").defaultNow(),
  expiresAt: timestamp("expires_at"), // Cohorts should be refreshed periodically
}, (table) => [
  index("aggregated_cohorts_key_idx").on(table.cohortKey),
  index("aggregated_cohorts_category_idx").on(table.productCategory),
  index("aggregated_cohorts_region_idx").on(table.region),
]);

export const insertAggregatedCohortSchema = createInsertSchema(aggregatedCohorts).omit({
  id: true,
  aggregatedAt: true,
});

export type InsertAggregatedCohort = z.infer<typeof insertAggregatedCohortSchema>;
export type AggregatedCohort = typeof aggregatedCohorts.$inferSelect;

// Partner API access logs - audit trail for all data access
export const partnerApiLogs = pgTable("partner_api_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull().references(() => b2bPartners.id),
  apiKeyId: varchar("api_key_id").notNull(),
  endpoint: varchar("endpoint").notNull(),
  method: varchar("method").notNull(),
  responseStatus: integer("response_status").notNull(),
  responseTimeMs: integer("response_time_ms"),
  dataPointsReturned: integer("data_points_returned"),
  ipAddress: varchar("ip_address"),
  userAgent: varchar("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("partner_api_logs_partner_idx").on(table.partnerId),
  index("partner_api_logs_endpoint_idx").on(table.endpoint),
  index("partner_api_logs_created_idx").on(table.createdAt),
]);

export const insertPartnerApiLogSchema = createInsertSchema(partnerApiLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertPartnerApiLog = z.infer<typeof insertPartnerApiLogSchema>;
export type PartnerApiLog = typeof partnerApiLogs.$inferSelect;

// ============================================
// END B2B DATA INTELLIGENCE PLATFORM TABLES
// ============================================

// Barcode cache table - cache external API responses
export const barcodeCache = pgTable("barcode_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  upc: varchar("upc").notNull().unique(),
  source: varchar("source").notNull(), // "openfoodfacts", "upcitemdb", "go-upc"
  productData: jsonb("product_data").notNull(), // Cached response
  expiresAt: timestamp("expires_at").notNull(), // Cache for 30 days
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("barcode_cache_upc_idx").on(table.upc),
  index("barcode_cache_expires_idx").on(table.expiresAt)
]);

export const insertBarcodeCacheSchema = createInsertSchema(barcodeCache).omit({
  id: true,
  createdAt: true,
});

export type InsertBarcodeCache = z.infer<typeof insertBarcodeCacheSchema>;
export type BarcodeCache = typeof barcodeCache.$inferSelect;

// Product templates table - learned product patterns for auto-fill
export const productTemplates = pgTable("product_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  normalizedName: varchar("normalized_name").notNull(), // Lowercase brand + name for matching
  category: varchar("category").notNull(),
  
  // Learned consumption intelligence
  consumptionType: consumptionModeEnum("consumption_type").notNull(),
  unitsPerPack: integer("units_per_pack"), // Typical pack size (4 blades, 60 pills)
  servingSize: doublePrecision("serving_size"), // Typical serving size (50ml cap)
  servingUnit: varchar("serving_unit"), // Typical unit (cap, blade, pill)
  
  // Learning metrics
  confirmationCount: integer("confirmation_count").notNull().default(1), // Times users confirmed
  rejectionCount: integer("rejection_count").notNull().default(0), // Times users rejected
  confidence: doublePrecision("confidence").notNull().default(0.5), // 0-1 confidence score
  
  lastConfirmedAt: timestamp("last_confirmed_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("product_templates_normalized_idx").on(table.normalizedName),
  index("product_templates_category_idx").on(table.category)
]);

export const insertProductTemplateSchema = createInsertSchema(productTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProductTemplate = z.infer<typeof insertProductTemplateSchema>;
export type ProductTemplate = typeof productTemplates.$inferSelect;

// Products table - master product catalog
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: varchar("category").notNull(),
  brand: varchar("brand").notNull(),
  name: varchar("name").notNull(),
  variant: varchar("variant"),
  upc: varchar("upc"),
  imageUrl: text("image_url"),
  declaredSize: doublePrecision("declared_size"),
  declaredUnits: varchar("declared_units"), // ml, g, oz, fl_oz
  
  // Product intelligence fields (extracted from barcode/vision, inherited by userProducts)
  // Nullable to support backfill; immutability enforced at storage layer
  consumptionType: consumptionModeEnum("consumption_type"),
  unitsPerPack: integer("units_per_pack"), // For count-based: 4 blades, 60 pills
  servingUnit: varchar("serving_unit"), // cap, blade, pill, pump, scoop, serving
  servingSize: doublePrecision("serving_size"), // 50ml per cap, 2g per pill
  servingSizeUnit: varchar("serving_size_unit"), // ml, g, oz, fl_oz
  totalVolume: doublePrecision("total_volume"), // Total package volume (e.g., 500ml bottle)
  totalVolumeUnit: varchar("total_volume_unit"), // ml, l, fl_oz
  totalWeight: doublePrecision("total_weight"), // Total package weight (e.g., 340g jar)
  totalWeightUnit: varchar("total_weight_unit"), // g, kg, oz, lb
  
  densityGPerMl: doublePrecision("density_g_per_ml"),
  fullWeightG: doublePrecision("full_weight_g"),
  emptyWeightG: doublePrecision("empty_weight_g"),
  servingDesc: text("serving_desc"),
  servingWeightG: doublePrecision("serving_weight_g"),
  dailyServings: doublePrecision("daily_servings").default(1),
  reorderLeadDays: integer("reorder_lead_days").default(5),
  notes: text("notes"),
  
  // Natural units system for flexible calibration
  naturalUnitLabel: varchar("natural_unit_label"), // "scoops", "loads", "rolls", "tablets"
  naturalUnitFrequency: varchar("natural_unit_frequency"), // "per day", "per week"
  conversionFactor: doublePrecision("conversion_factor"), // e.g., 62 (grams per scoop), 50 (ml per cap)
  conversionToUnit: varchar("conversion_to_unit"), // "g", "ml", "units" - what conversionFactor converts to
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

// Subscription Providers table - companies offering subscription services
export const subscriptionProviders = pgTable("subscription_providers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(), // "Dollar Shave Club", "Native", etc.
  slug: varchar("slug").notNull().unique(), // URL-friendly: "dollar-shave-club"
  websiteUrl: varchar("website_url"),
  logoUrl: varchar("logo_url"),
  category: varchar("category").notNull(), // "Personal Care", "Household", "Pet Care"
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("subscription_providers_slug_idx").on(table.slug),
  index("subscription_providers_category_idx").on(table.category),
  index("subscription_providers_active_idx").on(table.isActive)
]);

export const insertSubscriptionProviderSchema = createInsertSchema(subscriptionProviders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSubscriptionProvider = z.infer<typeof insertSubscriptionProviderSchema>;
export type SubscriptionProvider = typeof subscriptionProviders.$inferSelect;

// Subscription Plans table - specific subscription offerings
export const subscriptionPlans = pgTable("subscription_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  providerId: varchar("provider_id").notNull().references(() => subscriptionProviders.id, { onDelete: 'cascade' }),
  planName: varchar("plan_name").notNull(), // "The Executive", "Starter Set", "Monthly Refill"
  slug: varchar("slug").notNull(), // URL-friendly: "dollar-shave-club-executive"
  description: text("description"),
  
  // Delivery cadence
  cadenceDays: integer("cadence_days").notNull(), // 30, 60, 90 (days between deliveries)
  
  // Product information
  productCategory: varchar("product_category").notNull(), // "Razors", "Deodorant", "Toothpaste"
  unitsPerDelivery: integer("units_per_delivery"), // 4 cartridges, 1 stick, etc.
  unitType: varchar("unit_type"), // "cartridge", "stick", "tube", "bottle"
  
  // Consumable tracking - what's actually being tracked/consumed
  consumableUnit: varchar("consumable_unit"), // "blade", "application", "use", "oz", "tablet", "sheet"
  consumableQtyPerUnit: integer("consumable_qty_per_unit"), // e.g., 6 blades per cartridge, 60 applications per stick
  
  // Pricing
  basePriceUsd: doublePrecision("base_price_usd"),
  
  // Metadata for tracking suitability
  skuAlias: varchar("sku_alias"), // Optional product SKU or reference
  isPopular: boolean("is_popular").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("subscription_plans_provider_idx").on(table.providerId),
  index("subscription_plans_slug_idx").on(table.slug),
  index("subscription_plans_category_idx").on(table.productCategory),
  index("subscription_plans_active_idx").on(table.isActive)
]);

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;
export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;

// Subscription Plan Price History table - audit trail for all price changes
export const subscriptionPriceHistory = pgTable("subscription_price_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  planId: varchar("plan_id").notNull().references(() => subscriptionPlans.id, { onDelete: 'cascade' }),
  providerId: varchar("provider_id").notNull().references(() => subscriptionProviders.id, { onDelete: 'cascade' }),
  providerSlug: varchar("provider_slug").notNull(), // Denormalized for quick audit queries
  planSlug: varchar("plan_slug").notNull(), // Denormalized for quick audit queries
  oldPrice: doublePrecision("old_price"), // null for initial creation
  newPrice: doublePrecision("new_price").notNull(),
  changeAmount: doublePrecision("change_amount"), // newPrice - oldPrice (computed)
  changePercent: doublePrecision("change_percent"), // ((newPrice - oldPrice) / oldPrice) * 100 (computed)
  batchId: varchar("batch_id"), // Group related updates from same batch job
  source: varchar("source").notNull(), // 'api', 'manual', 'amazon', 'admin', 'fallback'
  updatedBy: varchar("updated_by").references(() => users.id, { onDelete: 'set null' }), // null for automated updates
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("subscription_price_history_plan_idx").on(table.planId),
  index("subscription_price_history_provider_idx").on(table.providerId),
  index("subscription_price_history_created_idx").on(table.createdAt),
  index("subscription_price_history_source_idx").on(table.source),
  index("subscription_price_history_batch_idx").on(table.batchId)
]);

export const insertSubscriptionPriceHistorySchema = createInsertSchema(subscriptionPriceHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertSubscriptionPriceHistory = z.infer<typeof insertSubscriptionPriceHistorySchema>;
export type SubscriptionPriceHistory = typeof subscriptionPriceHistory.$inferSelect;

// NutritionFacts table - nutritional information per serving (1:1 with products)
export const nutritionFacts = pgTable("nutrition_facts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().unique().references(() => products.id, { onDelete: 'cascade' }),
  
  // Per-serving macronutrients (all nullable to support partial data)
  calories: doublePrecision("calories"), // kcal per serving
  protein: doublePrecision("protein"), // grams per serving
  carbohydrates: doublePrecision("carbohydrates"), // grams per serving
  fat: doublePrecision("fat"), // grams per serving
  fiber: doublePrecision("fiber"), // grams per serving
  sugar: doublePrecision("sugar"), // grams per serving
  
  // Optional micronutrients
  sodium: doublePrecision("sodium"), // mg per serving
  cholesterol: doublePrecision("cholesterol"), // mg per serving
  saturatedFat: doublePrecision("saturated_fat"), // grams per serving
  transFat: doublePrecision("trans_fat"), // grams per serving
  
  // Provenance metadata
  source: varchar("source"), // "openfoodfacts", "upcitemdb", "ai_vision", "manual"
  confidence: doublePrecision("confidence"), // 0.0-1.0 confidence score
  lastVerifiedAt: timestamp("last_verified_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertNutritionFactsSchema = createInsertSchema(nutritionFacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertNutritionFacts = z.infer<typeof insertNutritionFactsSchema>;
export type NutritionFacts = typeof nutritionFacts.$inferSelect;

// Product Groups table - organize products by location or custom categories
export const productGroups = pgTable("product_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  type: groupTypeEnum("type").notNull().default('custom'),
  icon: varchar("icon"), // Optional icon name for UI (e.g., "utensils", "bath", "pill")
  color: varchar("color"), // Optional color for UI (e.g., "#FF6B6B")
  sortOrder: integer("sort_order").notNull().default(0),
  isArchived: boolean("is_archived").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("product_groups_user_idx").on(table.userId),
  index("product_groups_archived_idx").on(table.isArchived)
]);

export const insertProductGroupSchema = createInsertSchema(productGroups).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateProductGroupSchema = insertProductGroupSchema.partial().required({ userId: true });

export type InsertProductGroup = z.infer<typeof insertProductGroupSchema>;
export type UpdateProductGroup = z.infer<typeof updateProductGroupSchema>;
export type ProductGroup = typeof productGroups.$inferSelect;

// UserProducts table - user's pantry
export const userProducts = pgTable("user_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  householdId: varchar("household_id").references(() => households.id, { onDelete: 'set null' }), // Nullable - enables household-shared inventory
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: 'cascade' }),
  groupId: varchar("group_id").references(() => productGroups.id, { onDelete: 'set null' }), // Nullable for backward compatibility
  nickname: varchar("nickname"),
  
  // Immutable consumption tracking mode (inherited from product, set at creation, never changed)
  // Nullable to support backfill; immutability enforced at storage layer
  consumptionType: consumptionModeEnum("consumption_type"),
  
  // Weight-based tracking (required when consumptionType='weight')
  fullWeightG: doublePrecision("full_weight_g"),
  emptyWeightG: doublePrecision("empty_weight_g"),
  servingWeightG: doublePrecision("serving_weight_g"), // Must be > 0 for weight mode
  
  // Count-based tracking (required when consumptionType='count')
  totalUnits: doublePrecision("total_units"), // Total units when full (4 blades, 60 pills, 1.5 servings)
  currentUnits: doublePrecision("current_units"), // Units remaining (0 allowed for empty)
  unitsPerServing: doublePrecision("units_per_serving").default(1), // How many units consumed per use
  
  // Volume-based tracking (required when consumptionType='volume')
  totalVolumeMl: doublePrecision("total_volume_ml"), // Total ml when full  
  currentVolumeMl: doublePrecision("current_volume_ml"), // ml remaining (0 allowed for empty)
  servingSizeMl: doublePrecision("serving_size_ml"), // ml per serving (e.g., 50ml cap)
  
  dailyServings: doublePrecision("daily_servings").notNull().default(1),
  usageFrequency: varchar("usage_frequency").notNull().default('daily'), // 'daily', 'every_2_days', 'weekly', 'biweekly', 'monthly'
  preferredServingUnit: varchar("preferred_serving_unit"), // grams, scoops, tablets, pumps, sprays, caps, servings
  purchaseCost: doublePrecision("purchase_cost"), // Optional: cost of product when purchased
  startDateIso: varchar("start_date_iso"), // Nullable - only set when product is activated (not for awaiting_delivery drafts)
  lastUpdatedIso: varchar("last_updated_iso").notNull().default(sql`to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`),
  reorderLeadDays: integer("reorder_lead_days").default(5),
  isSample: boolean("is_sample").notNull().default(false), // Marks onboarding sample products
  
  // Natural units system for flexible calibration (user customizations override product defaults)
  naturalUnitLabel: varchar("natural_unit_label"), // User's preferred unit label
  naturalUnitFrequency: varchar("natural_unit_frequency"), // User's preferred frequency
  conversionFactor: doublePrecision("conversion_factor"), // User's measured conversion factor
  conversionToUnit: varchar("conversion_to_unit"), // What the conversion factor converts to
  
  // Multi-pack tracking (for bulk purchases like 3-pack hair gel, 6-pack deodorant)
  unitsPerPack: integer("units_per_pack").default(1), // How many units in the pack (1=single, 3=3-pack, etc.)
  activeUnitNumber: integer("active_unit_number").default(1), // Which unit they're currently using (1, 2, or 3)
  
  // Discovery Mode flag (hides placeholder products from main pantry view)
  discoveryPending: boolean("discovery_pending").default(false).notNull(), // True if product is placeholder for Discovery Mode
  
  // Archive support (soft delete - products still exist but hidden from pantry)
  isArchived: boolean("is_archived").default(false).notNull(),
  archivedAt: timestamp("archived_at"),
  
  // Pause support (temporarily stop tracking - product not being used regularly)
  isPaused: boolean("is_paused").default(false).notNull(),
  pausedAt: timestamp("paused_at"),
  
  // Product lifecycle status for reorder flow
  // 'awaiting_delivery' = user purchased but product hasn't arrived yet (draft)
  // 'active' = product is being tracked (default - null treated as active for backwards compatibility)
  productStatus: varchar("product_status"), // 'awaiting_delivery' | 'active' | null (null = active)
  orderedAt: timestamp("ordered_at"), // When the user clicked to purchase
  affiliateLinkClickId: varchar("affiliate_link_click_id"), // Reference to the click that generated this draft
  
  // Brand Loyalty Intelligence - B2B valuable metrics for advertisers/subscription services
  // Tracked per user-product to measure brand affinity at individual product level
  brandLoyaltyScore: integer("brand_loyalty_score"), // 1-5 scale: 1=Never switch, 5=Definitely would switch
  brandLoyaltyAskedAt: timestamp("brand_loyalty_asked_at"), // When we last asked about brand loyalty
  wouldSwitchBrands: boolean("would_switch_brands"), // Derived from score: true if score >= 3
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  // CRITICAL PRODUCTION INDEXES - Composite indexes for optimal query performance
  // Dashboard query: WHERE user_id = ? AND is_archived = false ORDER BY created_at DESC
  index("user_products_user_created_idx").on(table.userId, table.createdAt.desc()),
  // Household inventory: WHERE household_id = ? ORDER BY created_at DESC
  index("user_products_household_created_idx").on(table.householdId, table.createdAt.desc()),
  // Product reverse lookup
  index("user_products_product_idx").on(table.productId),
  // Archive filtering - helps filter out archived products quickly
  index("user_products_archived_idx").on(table.userId, table.isArchived),
]);

export const insertUserProductSchema = createInsertSchema(userProducts)
  .omit({
    id: true,
    createdAt: true,
    discoveryPending: true, // Use database default (false)
  })
  .refine(
    (data) => {
      // Weight-based: require servingWeightG > 0
      if (data.consumptionType === 'weight') {
        return data.servingWeightG != null && data.servingWeightG > 0;
      }
      // Count-based: require totalUnits > 0, currentUnits >= 0 (allow empty)
      if (data.consumptionType === 'count') {
        const totalValid = (data.totalUnits ?? 0) > 0;
        const currentValid = (data.currentUnits ?? -1) >= 0;
        const currentInRange = (data.currentUnits ?? 0) <= (data.totalUnits ?? 0);
        return totalValid && currentValid && currentInRange;
      }
      // Volume-based: require totalVolumeMl > 0, servingSizeMl > 0, currentVolumeMl >= 0 (allow empty)
      if (data.consumptionType === 'volume') {
        const totalValid = (data.totalVolumeMl ?? 0) > 0;
        const servingValid = (data.servingSizeMl ?? 0) > 0;
        const currentValid = (data.currentVolumeMl ?? -1) >= 0;
        const currentInRange = (data.currentVolumeMl ?? 0) <= (data.totalVolumeMl ?? 0);
        return totalValid && servingValid && currentValid && currentInRange;
      }
      return true;
    },
    {
      message: "Required fields validation failed: totals must be > 0, remaining can be 0-total",
    }
  );

// Update schema - doesn't allow changing consumptionType or discoveryPending
export const updateUserProductSchema = createInsertSchema(userProducts)
  .omit({
    id: true,
    createdAt: true,
    consumptionType: true, // Immutable - can't be changed after creation
    discoveryPending: true, // Immutable - managed by Discovery Mode system only
  })
  .partial();

export type InsertUserProduct = z.infer<typeof insertUserProductSchema>;
export type UserProduct = typeof userProducts.$inferSelect;

// Measurements table - calibration trials
export const measurements = pgTable("measurements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: 'cascade' }),
  dateIso: varchar("date_iso").notNull(),
  trialNum: integer("trial_num").notNull(),
  plateWeightG: doublePrecision("plate_weight_g"),
  beforeWeightG: doublePrecision("before_weight_g").notNull(),
  afterWeightG: doublePrecision("after_weight_g").notNull(),
  servingWeightG: doublePrecision("serving_weight_g").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMeasurementSchema = createInsertSchema(measurements).omit({
  id: true,
  createdAt: true,
});

export type InsertMeasurement = z.infer<typeof insertMeasurementSchema>;
export type Measurement = typeof measurements.$inferSelect;

// Densities table - reference data
export const densities = pgTable("densities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  material: varchar("material").notNull().unique(),
  densityGPerMl: doublePrecision("density_g_per_ml").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertDensitySchema = createInsertSchema(densities).omit({
  id: true,
  createdAt: true,
});

export type InsertDensity = z.infer<typeof insertDensitySchema>;
export type Density = typeof densities.$inferSelect;

// Vendors table - retailer/vendor information
export const vendors = pgTable("vendors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(), // "Amazon", "Walmart", "Target"
  slug: varchar("slug").notNull().unique(), // "amazon", "walmart", "target"
  integrationType: varchar("integration_type").notNull(), // "api", "scrape", "affiliate_network"
  programMeta: jsonb("program_meta"), // API keys, affiliate program IDs, etc.
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertVendorSchema = createInsertSchema(vendors).omit({
  id: true,
  createdAt: true,
});

export type InsertVendor = z.infer<typeof insertVendorSchema>;
export type Vendor = typeof vendors.$inferSelect;

// ProductVendors table - maps products to vendor SKUs and URLs
export const productVendors = pgTable("product_vendors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: 'cascade' }),
  vendorId: varchar("vendor_id").notNull().references(() => vendors.id, { onDelete: 'cascade' }),
  remoteSku: varchar("remote_sku"), // Vendor's SKU/ASIN/product ID
  canonicalUrl: text("canonical_url").notNull(), // Clean product URL
  lastSyncedAt: timestamp("last_synced_at"),
  nextRefreshAt: timestamp("next_refresh_at"),
  status: varchar("status").notNull().default('active'), // active, inactive, out_of_stock
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("product_vendors_product_vendor_idx").on(table.productId, table.vendorId)
]);

export const insertProductVendorSchema = createInsertSchema(productVendors).omit({
  id: true,
  createdAt: true,
});

export type InsertProductVendor = z.infer<typeof insertProductVendorSchema>;
export type ProductVendor = typeof productVendors.$inferSelect;

// PriceSnapshots table - historical price tracking
export const priceSnapshots = pgTable("price_snapshots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productVendorId: varchar("product_vendor_id").notNull().references(() => productVendors.id, { onDelete: 'cascade' }),
  collectedAt: timestamp("collected_at").notNull().defaultNow(),
  priceCents: integer("price_cents").notNull(), // Store price in cents to avoid floating point issues
  currency: varchar("currency").notNull().default('USD'),
  availability: varchar("availability"), // "in_stock", "out_of_stock", "limited"
  shippingInfo: text("shipping_info"),
  rawPayload: jsonb("raw_payload"), // Store full API response for debugging
  affiliateLinkId: varchar("affiliate_link_id").references(() => affiliateLinks.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("price_snapshots_product_vendor_collected_idx").on(table.productVendorId, table.collectedAt)
]);

export const insertPriceSnapshotSchema = createInsertSchema(priceSnapshots).omit({
  id: true,
  createdAt: true,
});

export type InsertPriceSnapshot = z.infer<typeof insertPriceSnapshotSchema>;
export type PriceSnapshot = typeof priceSnapshots.$inferSelect;

// AffiliateLinks table - hybrid vendor-centric model with priority and ownership
export const affiliateLinks = pgTable("affiliate_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: 'cascade' }),
  vendorId: varchar("vendor_id").references(() => vendors.id, { onDelete: 'cascade' }),
  displayLabel: varchar("display_label"),
  url: text("url").notNull(),
  externalId: varchar("external_id"),
  program: varchar("program"),
  commissionRateBps: integer("commission_rate_bps"),
  priorityRank: integer("priority_rank").notNull().default(0), // Higher = shows first (1,2,3...)
  isFallback: boolean("is_fallback").notNull().default(false), // Fallback links show only if no priority links
  isActive: boolean("is_active").notNull().default(true), // Enable/disable without deleting
  ownerUserId: varchar("owner_user_id").references(() => users.id, { onDelete: 'cascade' }), // null = global link for all users
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("affiliate_links_product_priority_idx").on(table.productId, table.priorityRank),
  index("affiliate_links_active_idx").on(table.isActive)
]);

export const insertAffiliateLinkSchema = createInsertSchema(affiliateLinks)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    url: z.string()
      .trim()
      .min(1, "URL is required")
      .max(2000, "URL must be less than 2000 characters")
      .url("Must be a valid URL")
      .refine((url) => url.startsWith("https://"), "URL must use HTTPS")
      .refine((url) => !url.startsWith("javascript:") && !url.startsWith("file:"), "Invalid URL protocol"),
    program: z.string().trim().max(100).optional(),
    commissionRateBps: z.number().int().min(0).max(10000).optional(),
    displayLabel: z.string().trim().min(1).max(200).optional(),
    priorityRank: z.number().int().min(0).max(100).optional(),
  })
  .refine(
    (data) => data.vendorId || data.displayLabel,
    { message: "Either vendorId or displayLabel must be provided" }
  );

export type InsertAffiliateLink = z.infer<typeof insertAffiliateLinkSchema>;
export type AffiliateLink = typeof affiliateLinks.$inferSelect;

// AffiliateLinkClicks table - click tracking for revenue attribution and analytics
export const affiliateLinkClicks = pgTable("affiliate_link_clicks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  linkId: varchar("link_id").notNull().references(() => affiliateLinks.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }), // null for anonymous
  productId: varchar("product_id").references(() => products.id, { onDelete: 'set null' }),
  ipAddress: varchar("ip_address"), // For abuse detection
  userAgent: text("user_agent"),
  referer: text("referer"),
  clickedAt: timestamp("clicked_at").notNull().defaultNow(),
}, (table) => [
  index("affiliate_link_clicks_link_idx").on(table.linkId),
  index("affiliate_link_clicks_user_idx").on(table.userId),
  index("affiliate_link_clicks_product_idx").on(table.productId),
  index("affiliate_link_clicks_timestamp_idx").on(table.clickedAt)
]);

export const insertAffiliateLinkClickSchema = createInsertSchema(affiliateLinkClicks).omit({
  id: true,
  clickedAt: true,
});

export type InsertAffiliateLinkClick = z.infer<typeof insertAffiliateLinkClickSchema>;
export type AffiliateLinkClick = typeof affiliateLinkClicks.$inferSelect;

// Scans table - camera-captured serving estimates from mobile app
export const scans = pgTable("scans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId: varchar("product_id").references(() => products.id, { onDelete: 'set null' }),
  imageUrl: text("image_url"),
  imageBase64: text("image_base64"),
  
  // Legacy fields (keep for backward compatibility)
  volumeMl: doublePrecision("volume_ml"),
  categoryGuess: varchar("category_guess"),
  confidence: doublePrecision("confidence"),
  
  // New comprehensive vision result fields (nullable - null when isAmbiguous=true)
  consumptionType: consumptionModeEnum("consumption_type"),
  unitsPerPack: integer("units_per_pack"),
  servingUnit: varchar("serving_unit"),
  servingSize: doublePrecision("serving_size"),
  servingSizeUnit: varchar("serving_size_unit"),
  totalVolume: doublePrecision("total_volume"),
  totalVolumeUnit: varchar("total_volume_unit"),
  totalWeight: doublePrecision("total_weight"),
  totalWeightUnit: varchar("total_weight_unit"),
  visionNotes: text("vision_notes"), // Packaging text observed by AI
  overallConfidence: doublePrecision("overall_confidence"),
  
  processingStatus: varchar("processing_status").notNull().default('pending'), // pending, processing, completed, failed
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("scans_user_id_created_at_idx").on(table.userId, table.createdAt)
]);

export const insertScanSchema = createInsertSchema(scans).omit({
  id: true,
  createdAt: true,
});

export type InsertScan = z.infer<typeof insertScanSchema>;
export type Scan = typeof scans.$inferSelect;

// UsageHistory table - track consumption over time for charting
export const usageHistory = pgTable("usage_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userProductId: varchar("user_product_id").notNull().references(() => userProducts.id, { onDelete: 'cascade' }),
  dateIso: varchar("date_iso").notNull(),
  remainingWeightG: doublePrecision("remaining_weight_g").notNull(),
  servingsConsumed: doublePrecision("servings_consumed"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("usage_history_user_product_date_idx").on(table.userProductId, table.dateIso)
]);

export const insertUsageHistorySchema = createInsertSchema(usageHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertUsageHistory = z.infer<typeof insertUsageHistorySchema>;
export type UsageHistory = typeof usageHistory.$inferSelect;

// ConsumptionLogs table - track individual consumption events (better UX than forced reweighing)
export const consumptionLogs = pgTable("consumption_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userProductId: varchar("user_product_id").notNull().references(() => userProducts.id, { onDelete: 'cascade' }),
  gramsConsumed: doublePrecision("grams_consumed").notNull(),
  servingsConsumed: doublePrecision("servings_consumed").notNull().default(1),
  source: varchar("source").notNull().default('manual_log'), // 'auto_estimate', 'manual_log', 'reweigh', 'just_this_once'
  notes: text("notes"),
  loggedAt: timestamp("logged_at").notNull().defaultNow(),
  // "Just This Once" fields for one-off consumption events
  eventType: varchar("event_type").default('normal'), // 'normal', 'spike', 'spill', 'guests', 'reweigh'
  isOneOff: boolean("is_one_off").default(false), // Bayesian model should down-weight this
  reason: varchar("reason"), // optional reason tag: 'party', 'cleaning_day', 'accident', etc.
  peopleCount: integer("people_count"), // for 'guests' event type
  wastedAmount: doublePrecision("wasted_amount"), // for 'spill' - amount wasted (not consumed)
  previousRemainingG: doublePrecision("previous_remaining_g"), // snapshot before this event
  newRemainingG: doublePrecision("new_remaining_g"), // snapshot after this event
  previousDepletionDate: varchar("previous_depletion_date"), // for showing delta
  newDepletionDate: varchar("new_depletion_date"), // for showing delta
}, (table) => [
  index("consumption_logs_user_product_logged_at_idx").on(table.userProductId, table.loggedAt)
]);

export const insertConsumptionLogSchema = createInsertSchema(consumptionLogs).omit({
  id: true,
  loggedAt: true,
});

export type InsertConsumptionLog = z.infer<typeof insertConsumptionLogSchema>;
export type ConsumptionLog = typeof consumptionLogs.$inferSelect;

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  userProducts: many(userProducts),
  scans: many(scans),
}));

export const productsRelations = relations(products, ({ many }) => ({
  userProducts: many(userProducts),
  measurements: many(measurements),
  affiliateLinks: many(affiliateLinks),
  productVendors: many(productVendors),
}));

export const vendorsRelations = relations(vendors, ({ many }) => ({
  productVendors: many(productVendors),
}));

export const productVendorsRelations = relations(productVendors, ({ one, many }) => ({
  product: one(products, {
    fields: [productVendors.productId],
    references: [products.id],
  }),
  vendor: one(vendors, {
    fields: [productVendors.vendorId],
    references: [vendors.id],
  }),
  priceSnapshots: many(priceSnapshots),
}));

export const priceSnapshotsRelations = relations(priceSnapshots, ({ one }) => ({
  productVendor: one(productVendors, {
    fields: [priceSnapshots.productVendorId],
    references: [productVendors.id],
  }),
  affiliateLink: one(affiliateLinks, {
    fields: [priceSnapshots.affiliateLinkId],
    references: [affiliateLinks.id],
  }),
}));

export const userProductsRelations = relations(userProducts, ({ one, many }) => ({
  user: one(users, {
    fields: [userProducts.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [userProducts.productId],
    references: [products.id],
  }),
  usageHistory: many(usageHistory),
  consumptionLogs: many(consumptionLogs),
}));

export const measurementsRelations = relations(measurements, ({ one }) => ({
  product: one(products, {
    fields: [measurements.productId],
    references: [products.id],
  }),
}));

export const affiliateLinksRelations = relations(affiliateLinks, ({ one }) => ({
  product: one(products, {
    fields: [affiliateLinks.productId],
    references: [products.id],
  }),
}));

export const scansRelations = relations(scans, ({ one }) => ({
  user: one(users, {
    fields: [scans.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [scans.productId],
    references: [products.id],
  }),
}));

export const usageHistoryRelations = relations(usageHistory, ({ one }) => ({
  userProduct: one(userProducts, {
    fields: [usageHistory.userProductId],
    references: [userProducts.id],
  }),
}));

// Error logging table - captures frontend and backend errors
export const errorLogs = pgTable("error_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }), // null for unauthenticated errors
  errorType: varchar("error_type").notNull(), // "frontend", "backend", "api"
  severity: varchar("severity").notNull(), // "info", "warning", "error", "critical"
  message: text("message").notNull(),
  stack: text("stack"),
  url: text("url"), // Page URL where error occurred
  userAgent: text("user_agent"),
  metadata: jsonb("metadata"), // Additional context (component name, API endpoint, etc.)
  resolved: boolean("resolved").notNull().default(false),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by"),
  resolutionMethod: varchar("resolution_method"), // "manual", "auto_stale", "auto_verified" - tracks how error was resolved
  errorSignature: text("error_signature"), // Hash of message + errorType for grouping similar errors
  verifiedFixed: boolean("verified_fixed").default(false), // True if verified the fix by checking no recurrence
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("error_logs_user_idx").on(table.userId),
  index("error_logs_type_severity_idx").on(table.errorType, table.severity),
  index("error_logs_created_idx").on(table.createdAt),
  index("error_logs_resolved_idx").on(table.resolved),
  index("error_logs_signature_idx").on(table.errorSignature)
]);

export const insertErrorLogSchema = createInsertSchema(errorLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertErrorLog = z.infer<typeof insertErrorLogSchema>;
export type ErrorLog = typeof errorLogs.$inferSelect;

// Policy check results table - tracks code health/policy violations
export const policyCheckResults = pgTable("policy_check_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  runType: varchar("run_type").notNull(), // "scheduled", "manual", "pre-publish"
  passed: boolean("passed").notNull(),
  filesChecked: integer("files_checked").notNull().default(0),
  summary: jsonb("summary").notNull(), // { critical, error, warning, info }
  violations: jsonb("violations"), // Array of PolicyViolation objects
  triggeredBy: varchar("triggered_by"), // User ID for manual runs
  duration: integer("duration_ms"), // Time taken to run
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("policy_check_results_created_idx").on(table.createdAt),
  index("policy_check_results_passed_idx").on(table.passed)
]);

export const insertPolicyCheckResultSchema = createInsertSchema(policyCheckResults).omit({
  id: true,
  createdAt: true,
});

export type InsertPolicyCheckResult = z.infer<typeof insertPolicyCheckResultSchema>;
export type PolicyCheckResult = typeof policyCheckResults.$inferSelect;

// User actions table - tracks user interactions for debugging
export const userActions = pgTable("user_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }),
  sessionId: varchar("session_id"), // Track actions within a session
  actionType: varchar("action_type").notNull(), // "click", "navigate", "submit", "api_call"
  actionTarget: varchar("action_target"), // Button ID, page route, API endpoint
  metadata: jsonb("metadata"), // Additional context
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("user_actions_user_idx").on(table.userId),
  index("user_actions_session_idx").on(table.sessionId),
  index("user_actions_created_idx").on(table.createdAt)
]);

export const insertUserActionSchema = createInsertSchema(userActions).omit({
  id: true,
  createdAt: true,
});

export type InsertUserAction = z.infer<typeof insertUserActionSchema>;
export type UserAction = typeof userActions.$inferSelect;

// =============================================================================
// PHASE 1: Email Receipt Intelligence - Connected Accounts & Smart Import
// =============================================================================

// Account provider enum for standardized connection types
export const accountProviderEnum = pgEnum('account_provider', [
  'gmail',
  'yahoo',
  'aol',
  'outlook',
  'amazon',      // Future: Direct API integration
  'walmart',     // Future: Direct API integration
  'sams_club',   // Future: Direct API integration
  'instacart',   // Future: Direct API integration
]);

// Scan status enum for receipt scanning job tracking
export const scanStatusEnum = pgEnum('scan_status', [
  'pending',     // Job created, not yet started
  'scanning',    // Actively scanning emails
  'processing',  // AI extracting products from receipts
  'review',      // Products ready for user review
  'importing',   // User importing selected products
  'completed',   // All products imported
  'failed',      // Job failed with error
  'cancelled',   // User cancelled job
]);

// Connected accounts - OAuth connections to Gmail/Yahoo for receipt scanning
export const connectedAccounts = pgTable("connected_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  provider: accountProviderEnum("provider").notNull(), // gmail, yahoo, etc.
  providerAccountId: varchar("provider_account_id"), // Email address or external account ID
  providerAccountName: varchar("provider_account_name"), // Display name (e.g., "john@gmail.com")
  
  // OAuth credentials (encrypted at rest via database-level encryption)
  accessToken: text("access_token"), // OAuth access token
  refreshToken: text("refresh_token"), // OAuth refresh token for token renewal
  tokenExpiresAt: timestamp("token_expires_at"), // Token expiration
  
  // Connection metadata
  scope: text("scope"), // OAuth scopes granted
  isActive: boolean("is_active").notNull().default(true), // User can disable without deleting
  autoImportEnabled: boolean("auto_import_enabled").notNull().default(false), // Auto-scan for new receipts
  lastSyncedAt: timestamp("last_synced_at"), // Last successful receipt scan
  lastAutoScanAt: timestamp("last_auto_scan_at"), // Last auto-import scan timestamp
  lastAutoScanCursor: text("last_auto_scan_cursor"), // Gmail message ID for incremental scanning
  syncErrorCount: integer("sync_error_count").notNull().default(0), // Track failures
  lastSyncError: text("last_sync_error"), // Error message for debugging
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("connected_accounts_user_idx").on(table.userId),
  index("connected_accounts_provider_idx").on(table.provider),
  index("connected_accounts_active_idx").on(table.isActive),
]);

export const insertConnectedAccountSchema = createInsertSchema(connectedAccounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertConnectedAccount = z.infer<typeof insertConnectedAccountSchema>;
export type ConnectedAccount = typeof connectedAccounts.$inferSelect;

// Receipt scan jobs - tracks email scanning operations
export const receiptScanJobs = pgTable("receipt_scan_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  connectedAccountId: varchar("connected_account_id").references(() => connectedAccounts.id, { onDelete: 'set null' }),
  
  // Scan parameters
  timeframeMonths: integer("timeframe_months").notNull(), // 3, 6, or 12
  startDate: timestamp("start_date").notNull(), // Calculated from timeframe
  endDate: timestamp("end_date").notNull(), // Usually now()
  isAutoImport: boolean("is_auto_import").notNull().default(false), // True if triggered by auto-import
  
  // Job status tracking
  status: scanStatusEnum("status").notNull().default('pending'),
  progress: integer("progress").notNull().default(0), // 0-100 percentage
  
  // Results
  emailsScanned: integer("emails_scanned").notNull().default(0),
  receiptsFound: integer("receipts_found").notNull().default(0),
  productsExtracted: integer("products_extracted").notNull().default(0),
  productsImported: integer("products_imported").notNull().default(0),
  
  // Error tracking
  errorMessage: text("error_message"),
  errorStack: text("error_stack"),
  
  // Timing
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("receipt_scan_jobs_user_idx").on(table.userId),
  index("receipt_scan_jobs_status_idx").on(table.status),
  index("receipt_scan_jobs_created_idx").on(table.createdAt),
]);

export const insertReceiptScanJobSchema = createInsertSchema(receiptScanJobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertReceiptScanJob = z.infer<typeof insertReceiptScanJobSchema>;
export type ReceiptScanJob = typeof receiptScanJobs.$inferSelect;

// Extracted products - products found in receipts, pending user review/import
export const extractedProducts = pgTable("extracted_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  scanJobId: varchar("scan_job_id").notNull().references(() => receiptScanJobs.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  
  // Receipt metadata
  receiptDate: timestamp("receipt_date"), // Purchase date from receipt
  receiptSource: varchar("receipt_source"), // "Amazon", "Walmart", etc.
  receiptEmailId: varchar("receipt_email_id"), // Gmail message ID for reference
  
  // Extracted product data (AI-generated, pending review)
  productName: text("product_name").notNull(),
  brand: varchar("brand"),
  category: varchar("category"),
  quantity: integer("quantity").notNull().default(1), // Items purchased
  unitPrice: doublePrecision("unit_price"), // Price per item
  totalPrice: doublePrecision("total_price"), // Total paid
  
  // Product attributes (AI-extracted)
  declaredSize: varchar("declared_size"), // "16 oz", "500 ml", "3-pack", etc.
  declaredUnits: varchar("declared_units"), // "oz", "ml", "count", etc.
  consumptionType: consumptionModeEnum("consumption_type").default('weight'),
  imageUrl: text("image_url"), // Product image from receipt if available
  
  // Matching & deduplication
  matchedProductId: varchar("matched_product_id").references(() => products.id), // If matched to existing product
  confidence: doublePrecision("confidence").notNull().default(0.95), // AI confidence 0-1
  
  // User review status
  isSelected: boolean("is_selected").notNull().default(true), // User can deselect before import
  isImported: boolean("is_imported").notNull().default(false),
  importedAt: timestamp("imported_at"),
  userProductId: varchar("user_product_id").references(() => userProducts.id), // After import
  assignedLocation: varchar("assigned_location"), // "Bathroom", "Kitchen", etc.
  
  // AI extraction metadata
  aiModel: varchar("ai_model").notNull().default('gpt-4o'), // Track which model was used
  rawReceiptText: text("raw_receipt_text"), // Original receipt snippet for debugging
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("extracted_products_scan_job_idx").on(table.scanJobId),
  index("extracted_products_user_idx").on(table.userId),
  index("extracted_products_selected_idx").on(table.isSelected),
  index("extracted_products_imported_idx").on(table.isImported),
]);

export const insertExtractedProductSchema = createInsertSchema(extractedProducts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertExtractedProduct = z.infer<typeof insertExtractedProductSchema>;
export type ExtractedProduct = typeof extractedProducts.$inferSelect;

// ============================================================================
// POINTS ECONOMY & SHOPPING SYSTEM (20% Point Sharing)
// ============================================================================

// Transaction type enum for points history
export const transactionTypeEnum = pgEnum('transaction_type', [
  'purchase_earn',     // Earned from affiliate purchase (20% of commission)
  'signup_bonus',      // Welcome bonus points
  'referral_earn',     // Earned by referring a friend
  'referral_bonus',    // Bonus for being referred
  'survey_earn',       // Earned from completing BitLabs surveys
  'admin_adjustment',  // Manual admin credit/debit
  'admin_credit',      // Admin credit for refunds/corrections
  'redemption',        // Points redeemed for cash/gift cards
  'expiration',        // Points expired (12-month rule)
  'hold_release',      // Pending points released to available
  'clawback'           // Points clawed back due to return/fraud
]);

// Hold status enum for pending points tracking
export const holdStatusEnum = pgEnum('hold_status', [
  'pending',           // Points are held, not yet available
  'available',         // Hold period passed, points are available
  'clawed_back'        // Points were taken back due to return/issue
]);

// Redemption status enum
export const redemptionStatusEnum = pgEnum('redemption_status', [
  'pending',           // Requested but not processed
  'processing',        // Being fulfilled
  'completed',         // Successfully paid out
  'failed',            // Payment failed
  'cancelled'          // User cancelled request
]);

// Redemption method enum
export const redemptionMethodEnum = pgEnum('redemption_method', [
  'paypal',            // PayPal cashback ($10 minimum)
  'venmo',             // Venmo cashback ($10 minimum)
  'amazon_gift_card',  // Amazon gift card
  'app_premium'        // Premium app features (pure profit)
]);

// Affiliate network credentials - stores API keys for different networks
export const affiliateNetworks = pgTable("affiliate_networks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull().unique(), // "amazon", "shareasale", "flexoffers", "rakuten"
  displayName: varchar("display_name").notNull(), // "Amazon Associates", "ShareASale", etc.
  apiKeySecretName: varchar("api_key_secret_name"), // Name of secret in env (e.g., "AMAZON_AFFILIATE_KEY")
  defaultCommissionRate: doublePrecision("default_commission_rate").notNull().default(0.05), // 5% default
  isActive: boolean("is_active").notNull().default(true),
  logoUrl: text("logo_url"),
  websiteUrl: text("website_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertAffiliateNetworkSchema = createInsertSchema(affiliateNetworks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAffiliateNetwork = z.infer<typeof insertAffiliateNetworkSchema>;
export type AffiliateNetwork = typeof affiliateNetworks.$inferSelect;

// User points balance - one record per user with current balance
export const userPoints = pgTable("user_points", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  currentBalance: integer("current_balance").notNull().default(0), // Current points (1000 pts = $1)
  lifetimeEarned: integer("lifetime_earned").notNull().default(0), // Total earned all-time
  lifetimeRedeemed: integer("lifetime_redeemed").notNull().default(0), // Total redeemed all-time
  lifetimeExpired: integer("lifetime_expired").notNull().default(0), // Total expired all-time
  pendingPoints: integer("pending_points").notNull().default(0), // Unconfirmed purchase points
  lastEarnedAt: timestamp("last_earned_at"),
  lastRedeemedAt: timestamp("last_redeemed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("user_points_user_idx").on(table.userId),
  index("user_points_balance_idx").on(table.currentBalance)
]);

export const insertUserPointsSchema = createInsertSchema(userPoints).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserPoints = z.infer<typeof insertUserPointsSchema>;
export type UserPoints = typeof userPoints.$inferSelect;

// Points transactions - complete history of all point movements
export const pointsTransactions = pgTable("points_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: transactionTypeEnum("type").notNull(),
  amount: integer("amount").notNull(), // Positive for earning, negative for spending/expiring
  balanceBefore: integer("balance_before").notNull(),
  balanceAfter: integer("balance_after").notNull(),
  description: text("description"), // Human-readable description
  
  // Related records (nullable - only set when relevant)
  shoppingTransactionId: varchar("shopping_transaction_id").references(() => shoppingTransactions.id, { onDelete: 'set null' }),
  redemptionId: varchar("redemption_id").references(() => pointRedemptions.id, { onDelete: 'set null' }),
  
  // Pending points hold tracking (for fraud protection)
  holdStatus: holdStatusEnum("hold_status").default('available'), // pending, available, or clawed_back
  holdUntil: timestamp("hold_until"), // When pending points become available
  productCategory: varchar("product_category"), // Amazon category for return policy lookup
  policyDays: integer("policy_days"), // Return policy days used for this transaction
  releasedAt: timestamp("released_at"), // When pending points were released
  
  // Expiration tracking
  expiresAt: timestamp("expires_at"), // When these specific points expire (12 months from earn date)
  isExpired: boolean("is_expired").notNull().default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("points_transactions_user_idx").on(table.userId),
  index("points_transactions_type_idx").on(table.type),
  index("points_transactions_expires_idx").on(table.expiresAt),
  index("points_transactions_created_idx").on(table.createdAt),
  index("points_transactions_hold_status_idx").on(table.holdStatus),
  index("points_transactions_hold_until_idx").on(table.holdUntil)
]);

export const insertPointsTransactionSchema = createInsertSchema(pointsTransactions).omit({
  id: true,
  createdAt: true,
});

export type InsertPointsTransaction = z.infer<typeof insertPointsTransactionSchema>;
export type PointsTransaction = typeof pointsTransactions.$inferSelect;

// Shopping transactions - tracks purchases made through affiliate links
export const shoppingTransactions = pgTable("shopping_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  
  // Affiliate network details
  networkId: varchar("network_id").references(() => affiliateNetworks.id, { onDelete: 'set null' }),
  networkName: varchar("network_name").notNull(), // Denormalized for reporting
  
  // Purchase details
  orderTotal: doublePrecision("order_total").notNull(), // Total purchase amount
  commissionRate: doublePrecision("commission_rate").notNull(), // % commission (0.05 = 5%)
  commissionEarned: doublePrecision("commission_earned").notNull(), // Actual $ earned
  
  // Points awarded (20% of commission)
  pointsAwarded: integer("points_awarded").notNull(), // Points given to user
  pointShareRate: doublePrecision("point_share_rate").notNull().default(0.20), // 20% sharing
  
  // Product details (optional)
  productName: text("product_name"),
  productCategory: varchar("product_category"),
  productId: varchar("product_id").references(() => products.id, { onDelete: 'set null' }),
  
  // Tracking & verification
  affiliateLinkId: varchar("affiliate_link_id").references(() => affiliateLinks.id, { onDelete: 'set null' }),
  externalOrderId: varchar("external_order_id"), // Order ID from affiliate network
  isConfirmed: boolean("is_confirmed").notNull().default(false), // Confirmed by network webhook
  confirmedAt: timestamp("confirmed_at"),
  
  // Referrer revenue share tracking (awarded when product is tracked, not at purchase)
  referrerShareAwarded: boolean("referrer_share_awarded").notNull().default(false),
  referrerShareAwardedAt: timestamp("referrer_share_awarded_at"),
  
  // Metadata
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("shopping_transactions_user_idx").on(table.userId),
  index("shopping_transactions_network_idx").on(table.networkId),
  index("shopping_transactions_confirmed_idx").on(table.isConfirmed),
  index("shopping_transactions_created_idx").on(table.createdAt),
  index("shopping_transactions_referrer_share_idx").on(table.referrerShareAwarded)
]);

export const insertShoppingTransactionSchema = createInsertSchema(shoppingTransactions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertShoppingTransaction = z.infer<typeof insertShoppingTransactionSchema>;
export type ShoppingTransaction = typeof shoppingTransactions.$inferSelect;

// Point redemptions - tracks when users cash out points
export const pointRedemptions = pgTable("point_redemptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  
  // Redemption details
  pointsRedeemed: integer("points_redeemed").notNull(), // Points spent
  cashValue: doublePrecision("cash_value").notNull(), // Dollar value (points/1000)
  method: redemptionMethodEnum("method").notNull(),
  status: redemptionStatusEnum("status").notNull().default('pending'),
  
  // Payment details (varies by method)
  paypalEmail: varchar("paypal_email"), // For PayPal redemptions
  venmoUsername: varchar("venmo_username"), // For Venmo redemptions
  giftCardCode: varchar("gift_card_code"), // For gift card redemptions
  transactionConfirmationId: varchar("transaction_confirmation_id"), // For PayPal/Venmo confirmation
  premiumMonths: integer("premium_months"), // For app premium redemptions
  
  // Processing tracking
  requestedAt: timestamp("requested_at").notNull().defaultNow(),
  processedAt: timestamp("processed_at"),
  completedAt: timestamp("completed_at"),
  failureReason: text("failure_reason"),
  
  // Admin notes
  adminNotes: text("admin_notes"),
  processedByAdminId: varchar("processed_by_admin_id").references(() => users.id, { onDelete: 'set null' }),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("point_redemptions_user_idx").on(table.userId),
  index("point_redemptions_status_idx").on(table.status),
  index("point_redemptions_requested_idx").on(table.requestedAt)
]);

export const insertPointRedemptionSchema = createInsertSchema(pointRedemptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPointRedemption = z.infer<typeof insertPointRedemptionSchema>;
export type PointRedemption = typeof pointRedemptions.$inferSelect;

// Relations for points system
export const userPointsRelations = relations(userPoints, ({ one, many }) => ({
  user: one(users, {
    fields: [userPoints.userId],
    references: [users.id],
  }),
  transactions: many(pointsTransactions),
  redemptions: many(pointRedemptions),
}));

export const pointsTransactionsRelations = relations(pointsTransactions, ({ one }) => ({
  user: one(users, {
    fields: [pointsTransactions.userId],
    references: [users.id],
  }),
  userPoints: one(userPoints, {
    fields: [pointsTransactions.userId],
    references: [userPoints.userId],
  }),
  shoppingTransaction: one(shoppingTransactions, {
    fields: [pointsTransactions.shoppingTransactionId],
    references: [shoppingTransactions.id],
  }),
  redemption: one(pointRedemptions, {
    fields: [pointsTransactions.redemptionId],
    references: [pointRedemptions.id],
  }),
}));

export const shoppingTransactionsRelations = relations(shoppingTransactions, ({ one, many }) => ({
  user: one(users, {
    fields: [shoppingTransactions.userId],
    references: [users.id],
  }),
  network: one(affiliateNetworks, {
    fields: [shoppingTransactions.networkId],
    references: [affiliateNetworks.id],
  }),
  product: one(products, {
    fields: [shoppingTransactions.productId],
    references: [products.id],
  }),
  affiliateLink: one(affiliateLinks, {
    fields: [shoppingTransactions.affiliateLinkId],
    references: [affiliateLinks.id],
  }),
  pointsTransactions: many(pointsTransactions),
}));

export const pointRedemptionsRelations = relations(pointRedemptions, ({ one, many }) => ({
  user: one(users, {
    fields: [pointRedemptions.userId],
    references: [users.id],
  }),
  userPoints: one(userPoints, {
    fields: [pointRedemptions.userId],
    references: [userPoints.userId],
  }),
  processedByAdmin: one(users, {
    fields: [pointRedemptions.processedByAdminId],
    references: [users.id],
  }),
  pointsTransactions: many(pointsTransactions),
}));

export const affiliateNetworksRelations = relations(affiliateNetworks, ({ many }) => ({
  shoppingTransactions: many(shoppingTransactions),
}));

// Survey completions table - tracks BitLabs survey completions for deduplication
export const surveyCompletions = pgTable("survey_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  provider: varchar("provider").notNull().default('bitlabs'), // 'bitlabs', 'pollfish', etc.
  externalSurveyId: varchar("external_survey_id").notNull(), // Survey ID from provider
  externalTransactionId: varchar("external_transaction_id").unique(), // Transaction ID for deduplication
  rewardCents: integer("reward_cents").notNull(), // Reward in cents (e.g., 50 = $0.50)
  pointsAwarded: integer("points_awarded").notNull(), // Points awarded (500 for $0.50 at 1000:$1 rate)
  status: varchar("status").notNull().default('completed'), // 'completed', 'screenout', 'quota_full'
  loi: integer("loi"), // Length of interview in minutes
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  callbackReceivedAt: timestamp("callback_received_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("survey_completions_user_idx").on(table.userId),
  index("survey_completions_provider_idx").on(table.provider),
  index("survey_completions_external_tx_idx").on(table.externalTransactionId),
  index("survey_completions_created_idx").on(table.createdAt),
]);

export const insertSurveyCompletionSchema = createInsertSchema(surveyCompletions).omit({
  id: true,
  createdAt: true,
  callbackReceivedAt: true,
});

export type InsertSurveyCompletion = z.infer<typeof insertSurveyCompletionSchema>;
export type SurveyCompletion = typeof surveyCompletions.$inferSelect;

export const surveyCompletionsRelations = relations(surveyCompletions, ({ one }) => ({
  user: one(users, {
    fields: [surveyCompletions.userId],
    references: [users.id],
  }),
}));

// ========================================
// HOUSEHOLD SYNC SYSTEM
// ========================================

// Households table - shared inventory groups
export const households = pgTable("households", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull(),
  inviteCode: varchar("invite_code", { length: 32 }).unique().notNull(), // Unique invite link identifier
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("households_invite_code_idx").on(table.inviteCode),
]);

export const insertHouseholdSchema = createInsertSchema(households).omit({
  id: true,
  inviteCode: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertHousehold = z.infer<typeof insertHouseholdSchema>;
export type Household = typeof households.$inferSelect;

// Household members junction table - links users to households with roles
export const householdMembers = pgTable("household_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  householdId: varchar("household_id").notNull().references(() => households.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: householdRoleEnum("role").notNull().default('member'), // 'owner' or 'member'
  joinedAt: timestamp("joined_at").defaultNow(),
}, (table) => [
  index("household_members_household_idx").on(table.householdId),
  index("household_members_user_idx").on(table.userId),
]);

export const insertHouseholdMemberSchema = createInsertSchema(householdMembers).omit({
  id: true,
  joinedAt: true,
});

export type InsertHouseholdMember = z.infer<typeof insertHouseholdMemberSchema>;
export type HouseholdMember = typeof householdMembers.$inferSelect;

// Activity logs table - tracks WHO did WHAT (social proof feed)
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  householdId: varchar("household_id").notNull().references(() => households.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  actionType: varchar("action_type", { length: 50 }).notNull(), // 'added', 'updated', 'reordered', 'deleted', 'consumed'
  entityType: varchar("entity_type", { length: 50 }).notNull(), // 'product', 'measurement', 'consumption'
  entityId: varchar("entity_id"), // ID of the affected entity (nullable for batch operations)
  metadata: jsonb("metadata"), // Flexible JSON for action-specific data (e.g., product name, old/new values)
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("activity_logs_household_idx").on(table.householdId),
  index("activity_logs_created_at_idx").on(table.createdAt),
]);

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;

// Relations for Household Sync System
export const householdsRelations = relations(households, ({ many }) => ({
  members: many(householdMembers),
  activityLogs: many(activityLogs),
}));

export const householdMembersRelations = relations(householdMembers, ({ one }) => ({
  household: one(households, {
    fields: [householdMembers.householdId],
    references: [households.id],
  }),
  user: one(users, {
    fields: [householdMembers.userId],
    references: [users.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  household: one(households, {
    fields: [activityLogs.householdId],
    references: [households.id],
  }),
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));

// Discovery Mode status enum - formalize allowed values
export const discoveryModeStatusEnum = z.enum(['active', 'processing', 'completed', 'abandoned']);
export type DiscoveryModeStatus = z.infer<typeof discoveryModeStatusEnum>;

// Discovery Mode - 1-week manual tracking for uncertain consumption patterns
// Example: "Not sure how many paper towel rolls I use per week?" → Track manually for 7 days → Gemini suggests rate
export const discoveryModeSessions = pgTable("discovery_mode_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  userProductId: varchar("user_product_id").notNull().references(() => userProducts.id, { onDelete: 'cascade' }),
  naturalUnitLabel: varchar("natural_unit_label").notNull(), // "scoops", "loads", "rolls", etc.
  targetDays: integer("target_days").notNull().default(7), // Default 7-day tracking period
  startDate: timestamp("start_date").notNull().defaultNow(),
  endDate: timestamp("end_date"), // Set when session completes or is abandoned
  status: varchar("status", { length: 20 }).notNull().default('active'), // Uses discoveryModeStatusEnum for validation
  
  // AI-suggested consumption rate after analysis (populated when status becomes 'completed')
  suggestedDailyUnits: doublePrecision("suggested_daily_units"), // e.g., 0.5 rolls/day
  suggestedFrequency: varchar("suggested_frequency"), // 'daily', 'weekly', 'monthly'
  confidenceScore: doublePrecision("confidence_score"), // 0-1 score from Gemini analysis
  patternConsistency: doublePrecision("pattern_consistency"), // 0-1 consistency score from Gemini
  aiReasoning: text("ai_reasoning"), // Gemini's explanation of the suggested rate
  
  userAccepted: boolean("user_accepted"), // Did user accept AI suggestion?
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("discovery_sessions_user_idx").on(table.userId),
  index("discovery_sessions_user_product_idx").on(table.userProductId),
  index("discovery_sessions_status_idx").on(table.status),
]);

export const insertDiscoveryModeSessionSchema = createInsertSchema(discoveryModeSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertDiscoveryModeSession = z.infer<typeof insertDiscoveryModeSessionSchema>;
export type DiscoveryModeSession = typeof discoveryModeSessions.$inferSelect;

// Discovery Mode daily logs - Simple tap interface for manual tracking
export const discoveryModeLogs = pgTable("discovery_mode_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => discoveryModeSessions.id, { onDelete: 'cascade' }),
  logDate: varchar("log_date_iso").notNull(), // ISO date string (YYYY-MM-DD)
  unitsUsed: doublePrecision("units_used").notNull().default(1), // How many units used that day
  notes: text("notes"), // Optional user notes
  loggedAt: timestamp("logged_at").notNull().defaultNow(),
}, (table) => [
  index("discovery_logs_session_date_idx").on(table.sessionId, table.logDate),
]);

export const insertDiscoveryModeLogSchema = createInsertSchema(discoveryModeLogs).omit({
  id: true,
  loggedAt: true,
});

export type InsertDiscoveryModeLog = z.infer<typeof insertDiscoveryModeLogSchema>;
export type DiscoveryModeLog = typeof discoveryModeLogs.$inferSelect;

// AI Accountability Partner - Opt-in check-ins per product
export const aiCheckInPreferences = pgTable("ai_checkin_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userProductId: varchar("user_product_id").notNull().unique().references(() => userProducts.id, { onDelete: 'cascade' }),
  enabled: boolean("enabled").notNull().default(false), // Per-product toggle
  frequency: varchar("frequency", { length: 20 }).notNull().default('weekly'), // 'daily', 'weekly', 'monthly'
  lastCheckInAt: timestamp("last_check_in_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("ai_checkin_user_product_idx").on(table.userProductId),
  index("ai_checkin_enabled_idx").on(table.enabled),
]);

export const insertAiCheckInPreferenceSchema = createInsertSchema(aiCheckInPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAiCheckInPreference = z.infer<typeof insertAiCheckInPreferenceSchema>;
export type AiCheckInPreference = typeof aiCheckInPreferences.$inferSelect;

// AI Check-in responses - User feedback to accountability questions
export const aiCheckInResponses = pgTable("ai_checkin_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userProductId: varchar("user_product_id").notNull().references(() => userProducts.id, { onDelete: 'cascade' }),
  question: text("question").notNull(), // The AI-generated question
  userResponse: text("user_response").notNull(), // User's answer
  followUpAction: varchar("follow_up_action", { length: 50 }), // 'reweigh', 'adjust_frequency', 'none'
  respondedAt: timestamp("responded_at").notNull().defaultNow(),
}, (table) => [
  index("ai_checkin_responses_user_product_idx").on(table.userProductId),
]);

export const insertAiCheckInResponseSchema = createInsertSchema(aiCheckInResponses).omit({
  id: true,
  respondedAt: true,
});

export type InsertAiCheckInResponse = z.infer<typeof insertAiCheckInResponseSchema>;
export type AiCheckInResponse = typeof aiCheckInResponses.$inferSelect;

// Price Intelligence - Gemini-powered price monitoring for better deals
export const priceIntelligence = pgTable("price_intelligence", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: 'cascade' }),
  
  // Best price found
  bestPrice: doublePrecision("best_price").notNull(),
  bestPriceUrl: text("best_price_url").notNull(),
  bestPriceRetailer: varchar("best_price_retailer").notNull(), // "Amazon", "Walmart", "Target", etc.
  bestPriceAffiliateNetwork: varchar("best_price_affiliate_network"), // Which network to use for commission
  
  // Historical context
  previousBestPrice: doublePrecision("previous_best_price"),
  priceChange: doublePrecision("price_change"), // Percentage change (positive = increase, negative = decrease)
  
  // Sale detection
  isOnSale: boolean("is_on_sale").notNull().default(false),
  saleEndsAt: timestamp("sale_ends_at"),
  
  // Monitoring metadata
  lastCheckedAt: timestamp("last_checked_at").notNull().defaultNow(),
  confidenceScore: doublePrecision("confidence_score"), // 0-1 Gemini confidence in price match
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("price_intelligence_product_idx").on(table.productId),
  index("price_intelligence_sale_idx").on(table.isOnSale),
  index("price_intelligence_last_checked_idx").on(table.lastCheckedAt),
]);

export const insertPriceIntelligenceSchema = createInsertSchema(priceIntelligence).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPriceIntelligence = z.infer<typeof insertPriceIntelligenceSchema>;
export type PriceIntelligence = typeof priceIntelligence.$inferSelect;

// Admin price alerts - Notify admin when better affiliate opportunities exist
export const adminPriceAlerts = pgTable("admin_price_alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: 'cascade' }),
  currentAffiliateNetwork: varchar("current_affiliate_network"), // What we're currently using
  suggestedAffiliateNetwork: varchar("suggested_affiliate_network").notNull(), // Better option found
  priceDifference: doublePrecision("price_difference").notNull(), // How much cheaper
  estimatedCommissionIncrease: doublePrecision("estimated_commission_increase"), // Potential revenue gain
  status: varchar("status", { length: 20 }).notNull().default('pending'), // 'pending', 'reviewed', 'implemented', 'dismissed'
  reviewedBy: varchar("reviewed_by"), // Admin email who reviewed
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("admin_price_alerts_product_idx").on(table.productId),
  index("admin_price_alerts_status_idx").on(table.status),
]);

export const insertAdminPriceAlertSchema = createInsertSchema(adminPriceAlerts).omit({
  id: true,
  createdAt: true,
});

export type InsertAdminPriceAlert = z.infer<typeof insertAdminPriceAlertSchema>;
export type AdminPriceAlert = typeof adminPriceAlerts.$inferSelect;

// Admin To-Do List - Capture ideas, tasks, and action items
export const adminTodos = pgTable("admin_todos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }).notNull().default('general'), // 'affiliate', 'feature', 'bug', 'marketing', 'general'
  priority: varchar("priority", { length: 20 }).notNull().default('medium'), // 'low', 'medium', 'high', 'urgent'
  status: varchar("status", { length: 20 }).notNull().default('pending'), // 'pending', 'in_progress', 'completed', 'cancelled'
  dueDate: timestamp("due_date"),
  url: text("url"), // Optional link to related resource
  createdBy: varchar("created_by").notNull(), // Admin email who created it
  completedBy: varchar("completed_by"), // Admin email who completed it
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("admin_todos_status_idx").on(table.status),
  index("admin_todos_category_idx").on(table.category),
  index("admin_todos_priority_idx").on(table.priority),
]);

export const insertAdminTodoSchema = createInsertSchema(adminTodos).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAdminTodo = z.infer<typeof insertAdminTodoSchema>;
export type AdminTodo = typeof adminTodos.$inferSelect;

// AI Accountability Partner - Optional per-product check-ins with contextual AI questions
export const productCheckIns = pgTable("product_check_ins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  userProductId: varchar("user_product_id").notNull().references(() => userProducts.id, { onDelete: 'cascade' }),
  checkInEnabled: boolean("check_in_enabled").notNull().default(false),
  checkInFrequency: varchar("check_in_frequency", { length: 20 }).notNull().default('weekly'), // 'daily', 'every_2_days', 'weekly', 'biweekly', 'monthly'
  lastCheckInDate: timestamp("last_check_in_date"),
  nextCheckInDate: timestamp("next_check_in_date"),
  currentPendingQuestion: text("current_pending_question"), // AI-generated question currently pending response
  totalCheckIns: integer("total_check_ins").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("product_check_ins_user_idx").on(table.userId),
  index("product_check_ins_user_product_idx").on(table.userProductId),
  index("product_check_ins_next_check_in_idx").on(table.nextCheckInDate),
]);

export const insertProductCheckInSchema = createInsertSchema(productCheckIns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateProductCheckInSchema = z.object({
  checkInEnabled: z.boolean().optional(),
  checkInFrequency: z.enum(['daily', 'every_2_days', 'weekly', 'biweekly', 'monthly']).optional(),
}).refine((data) => data.checkInEnabled !== undefined || data.checkInFrequency !== undefined, {
  message: "At least one field (checkInEnabled or checkInFrequency) must be provided"
});

export type InsertProductCheckIn = z.infer<typeof insertProductCheckInSchema>;
export type UpdateProductCheckIn = z.infer<typeof updateProductCheckInSchema>;
export type ProductCheckIn = typeof productCheckIns.$inferSelect;

// AI Check-In History - Stores Gemini-generated questions and user responses
export const checkInHistory = pgTable("check_in_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productCheckInId: varchar("product_check_in_id").notNull().references(() => productCheckIns.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  userProductId: varchar("user_product_id").notNull().references(() => userProducts.id, { onDelete: 'cascade' }),
  geminiQuestion: text("gemini_question").notNull(), // AI-generated contextual question
  userResponse: text("user_response"), // User's text response (optional)
  wasSkipped: boolean("was_skipped").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("check_in_history_product_check_in_idx").on(table.productCheckInId),
  index("check_in_history_user_idx").on(table.userId),
  index("check_in_history_created_at_idx").on(table.createdAt),
]);

export const insertCheckInHistorySchema = createInsertSchema(checkInHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertCheckInHistory = z.infer<typeof insertCheckInHistorySchema>;
export type CheckInHistory = typeof checkInHistory.$inferSelect;

// Calibration Question Feedback - Self-learning system to reduce AI costs
// Tracks which calibration questions work well for each product category
// When a pattern gets 5+ positive votes, it auto-promotes to hardcoded templates
export const calibrationQuestionFeedback = pgTable("calibration_question_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productCategory: varchar("product_category").notNull(), // e.g., "toilet-paper", "protein-powder"
  questionsAsked: jsonb("questions_asked").notNull(), // Array of question objects: [{type: "number", question: "How many rolls?"}]
  userFeedback: varchar("user_feedback", { length: 20 }).notNull(), // "positive" or "negative"
  suggestedQuestions: text("suggested_questions"), // Optional: User's suggestion for better questions
  positiveVotes: integer("positive_votes").notNull().default(1), // Incremented when same pattern gets positive feedback
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("calibration_feedback_category_idx").on(table.productCategory),
  index("calibration_feedback_votes_idx").on(table.positiveVotes),
  index("calibration_feedback_created_at_idx").on(table.createdAt),
]);

export const insertCalibrationQuestionFeedbackSchema = createInsertSchema(calibrationQuestionFeedback).omit({
  id: true,
  positiveVotes: true,
  createdAt: true,
});

export type InsertCalibrationQuestionFeedback = z.infer<typeof insertCalibrationQuestionFeedbackSchema>;
export type CalibrationQuestionFeedback = typeof calibrationQuestionFeedback.$inferSelect;

// Push Subscriptions - Web Push Notification subscriptions for PWA
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(), // Public key for encryption
  auth: text("auth").notNull(), // Authentication secret
  expirationTime: timestamp("expiration_time"),
  userAgent: text("user_agent"), // Device/browser identification
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("push_subscriptions_user_idx").on(table.userId),
  index("push_subscriptions_active_idx").on(table.isActive),
]);

export const insertPushSubscriptionSchema = createInsertSchema(pushSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPushSubscription = z.infer<typeof insertPushSubscriptionSchema>;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;

// Learned Calibration Strategies - AI-generated calibration questions for unknown product categories
// When AI generates questions for an unknown category, we save them here for future use
export const learnedCalibrationStrategies = pgTable("learned_calibration_strategies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryKey: varchar("category_key").notNull().unique(), // Normalized category key e.g., "cat_food", "air_freshener"
  categoryName: varchar("category_name").notNull(), // Human-readable name e.g., "Cat Food", "Air Freshener"
  packType: varchar("pack_type"), // e.g., "bag", "bottle", "can", "spray"
  questions: jsonb("questions").notNull(), // Array of CalibrationQuestion objects
  calculation: text("calculation"), // How to calculate remaining amount
  measurementType: varchar("measurement_type"), // 'weight', 'volume', 'count'
  naturalUnits: text("natural_units").array(), // e.g., ["scoops", "cups"] for this category
  usageCount: integer("usage_count").notNull().default(1), // How many times this strategy has been used
  averageFeedbackScore: doublePrecision("average_feedback_score"), // Average positive/negative feedback
  isPromoted: boolean("is_promoted").notNull().default(false), // If promoted to hardcoded after enough positive feedback
  generatedFromProduct: varchar("generated_from_product"), // Original product name that triggered generation
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("learned_calibration_category_idx").on(table.categoryKey),
  index("learned_calibration_usage_idx").on(table.usageCount),
]);

export const insertLearnedCalibrationStrategySchema = createInsertSchema(learnedCalibrationStrategies).omit({
  id: true,
  usageCount: true,
  averageFeedbackScore: true,
  isPromoted: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertLearnedCalibrationStrategy = z.infer<typeof insertLearnedCalibrationStrategySchema>;
export type LearnedCalibrationStrategy = typeof learnedCalibrationStrategies.$inferSelect;

// Challenge type enum for gamification system
export const challengeTypeEnum = pgEnum('challenge_type', ['purchase', 'referral', 'streak', 'scan', 'tracking']);

// Challenges - System-defined challenges for earning bonus points
export const challenges = pgTable("challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  type: challengeTypeEnum("type").notNull(),
  pointsReward: integer("points_reward").notNull(),
  targetCount: integer("target_count").notNull().default(1), // e.g., "Complete 2 orders" = target 2
  durationDays: integer("duration_days").notNull().default(7), // How long users have to complete
  isActive: boolean("is_active").notNull().default(true),
  isRecurring: boolean("is_recurring").notNull().default(false), // Can users complete again after cooldown?
  cooldownDays: integer("cooldown_days"), // Days before recurring challenge can be attempted again
  iconName: varchar("icon_name"), // Lucide icon name for display
  priority: integer("priority").notNull().default(0), // Higher = shown first
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("challenges_active_idx").on(table.isActive),
  index("challenges_type_idx").on(table.type),
  index("challenges_priority_idx").on(table.priority),
]);

export const insertChallengeSchema = createInsertSchema(challenges).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertChallenge = z.infer<typeof insertChallengeSchema>;
export type Challenge = typeof challenges.$inferSelect;

// User Challenge Progress - Tracks each user's progress on challenges
export const userChallengeProgress = pgTable("user_challenge_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  challengeId: varchar("challenge_id").notNull().references(() => challenges.id, { onDelete: 'cascade' }),
  progress: integer("progress").notNull().default(0), // Current progress toward target
  isCompleted: boolean("is_completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
  pointsAwarded: integer("points_awarded"), // Points given when completed (null if not completed)
  startedAt: timestamp("started_at").defaultNow(), // When user started this challenge
  expiresAt: timestamp("expires_at").notNull(), // When the challenge window ends
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("user_challenge_user_idx").on(table.userId),
  index("user_challenge_challenge_idx").on(table.challengeId),
  index("user_challenge_expires_idx").on(table.expiresAt),
  index("user_challenge_completed_idx").on(table.isCompleted),
]);

export const insertUserChallengeProgressSchema = createInsertSchema(userChallengeProgress).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserChallengeProgress = z.infer<typeof insertUserChallengeProgressSchema>;
export type UserChallengeProgress = typeof userChallengeProgress.$inferSelect;

// Referral Codes - Unique codes for user referral system
export const referralCodes = pgTable("referral_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  code: varchar("code").notNull().unique(), // Unique referral code like "JOHN123"
  totalReferrals: integer("total_referrals").notNull().default(0),
  totalPointsEarned: integer("total_points_earned").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("referral_codes_user_idx").on(table.userId),
  index("referral_codes_code_idx").on(table.code),
]);

export const insertReferralCodeSchema = createInsertSchema(referralCodes).omit({
  id: true,
  totalReferrals: true,
  totalPointsEarned: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertReferralCode = z.infer<typeof insertReferralCodeSchema>;
export type ReferralCode = typeof referralCodes.$inferSelect;

// Referrals - Track individual referral conversions with ongoing revenue share
export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referrerId: varchar("referrer_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  referredId: varchar("referred_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  referralCodeId: varchar("referral_code_id").notNull().references(() => referralCodes.id, { onDelete: 'cascade' }),
  signupPointsAwarded: integer("signup_points_awarded"), // Points given to referrer for signup
  purchasePointsAwarded: integer("purchase_points_awarded"), // Legacy: Points given when referred user makes first purchase
  hasMadeFirstPurchase: boolean("has_made_first_purchase").notNull().default(false),
  firstPurchaseAt: timestamp("first_purchase_at"),
  lifetimeReferredSpend: doublePrecision("lifetime_referred_spend").notNull().default(0), // Total $ spent by referred user
  lifetimeReferrerEarnings: integer("lifetime_referrer_earnings").notNull().default(0), // Total points earned by referrer from this referral
  createdAt: timestamp("created_at").defaultNow(), // Signup date of referred user
}, (table) => [
  index("referrals_referrer_idx").on(table.referrerId),
  index("referrals_referred_idx").on(table.referredId),
]);

export const insertReferralSchema = createInsertSchema(referrals).omit({
  id: true,
  signupPointsAwarded: true,
  purchasePointsAwarded: true,
  hasMadeFirstPurchase: true,
  firstPurchaseAt: true,
  lifetimeReferredSpend: true,
  lifetimeReferrerEarnings: true,
  createdAt: true,
});

export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type Referral = typeof referrals.$inferSelect;

// Affiliate Products - Products available for cashback purchases (synced from spreadsheet)
export const affiliateProducts = pgTable("affiliate_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  brand: varchar("brand"),
  category: varchar("category"),
  subcategory: varchar("subcategory"), // For hierarchical category tree
  description: text("description"),
  imageUrl: varchar("image_url"), // Product image URL
  price: doublePrecision("price"), // Current price
  originalPrice: doublePrecision("original_price"), // Original/MSRP price for showing discounts
  unitPrice: doublePrecision("unit_price"), // Price per unit (e.g., $0.31/count)
  unitType: varchar("unit_type"), // Unit type (count, oz, fl oz, etc.)
  affiliateUrl: varchar("affiliate_url").notNull(), // The affiliate link
  retailer: varchar("retailer"), // Amazon, Walmart, Target, etc.
  commissionRate: doublePrecision("commission_rate").notNull().default(4.0), // Percentage (e.g., 4.0 = 4%)
  weight: doublePrecision("weight"), // Product weight in grams
  weightUnit: varchar("weight_unit").default('g'), // g, oz, ml, etc.
  servings: integer("servings"), // Number of servings if applicable
  rating: doublePrecision("rating"), // Average customer rating (1-5)
  reviewCount: integer("review_count"), // Number of customer reviews
  deliveryDays: integer("delivery_days"), // Estimated delivery in days (0 = same day, 1 = next day)
  isPrime: boolean("is_prime").notNull().default(false), // Prime/Premium delivery eligible
  isSponsored: boolean("is_sponsored").notNull().default(false), // Sponsored product flag
  isDealOfDay: boolean("is_deal_of_day").notNull().default(false), // Featured in deals section
  dealEndTime: timestamp("deal_end_time"), // When the deal expires
  attributes: jsonb("attributes"), // Dynamic attributes (scent, form, size, etc.)
  upc: varchar("upc"), // UPC/EAN barcode
  asin: varchar("asin"), // Amazon ASIN if applicable
  isActive: boolean("is_active").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false), // Show at top of shop page
  priority: integer("priority").notNull().default(0), // Higher = shown first
  clickCount: integer("click_count").notNull().default(0), // Track clicks for analytics
  spreadsheetRowId: varchar("spreadsheet_row_id"), // Reference to source spreadsheet row
  lastSyncedAt: timestamp("last_synced_at"), // When this was last updated from spreadsheet
  imageVerified: boolean("image_verified").notNull().default(false), // AI verified image matches product
  imageVerifiedAt: timestamp("image_verified_at"), // When AI verification happened
  imageVerificationScore: doublePrecision("image_verification_score"), // Confidence score 0-1
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("affiliate_products_active_idx").on(table.isActive),
  index("affiliate_products_featured_idx").on(table.isFeatured),
  index("affiliate_products_category_idx").on(table.category),
  index("affiliate_products_priority_idx").on(table.priority),
  index("affiliate_products_upc_idx").on(table.upc),
  index("affiliate_products_rating_idx").on(table.rating),
  index("affiliate_products_deal_idx").on(table.isDealOfDay),
]);

export const insertAffiliateProductSchema = createInsertSchema(affiliateProducts).omit({
  id: true,
  clickCount: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAffiliateProduct = z.infer<typeof insertAffiliateProductSchema>;
export type AffiliateProduct = typeof affiliateProducts.$inferSelect;

// Affiliate Spreadsheet Config - Stores the Google Sheet URL for syncing
export const affiliateSpreadsheetConfig = pgTable("affiliate_spreadsheet_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  spreadsheetId: varchar("spreadsheet_id").notNull(), // Google Sheet ID
  sheetName: varchar("sheet_name").default('Sheet1'), // Specific sheet tab name
  lastSyncedAt: timestamp("last_synced_at"),
  syncStatus: varchar("sync_status").default('idle'), // idle, syncing, success, error
  syncError: text("sync_error"), // Last error message if any
  rowCount: integer("row_count"), // Number of products synced
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertAffiliateSpreadsheetConfigSchema = createInsertSchema(affiliateSpreadsheetConfig).omit({
  id: true,
  lastSyncedAt: true,
  syncStatus: true,
  syncError: true,
  rowCount: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAffiliateSpreadsheetConfig = z.infer<typeof insertAffiliateSpreadsheetConfigSchema>;
export type AffiliateSpreadsheetConfig = typeof affiliateSpreadsheetConfig.$inferSelect;

// ============================================
// SMART SEARCH INTELLIGENCE TABLES
// ============================================

// Product relationship type enum for Smart Search
export const productRelationshipTypeEnum = pgEnum('product_relationship_type', [
  'complement',   // Products often bought together (peanut butter + jelly)
  'substitute',   // Alternative products (different protein brands)
  'accessory',    // Accessories for the product (shaker bottle for protein)
  'variant'       // Same product, different flavor/size
]);

// Search Synonyms - Maps search terms to canonical terms for Smart Search
// e.g., "laundry soap" -> "laundry detergent", "peanutbutter" -> "peanut butter"
export const searchSynonyms = pgTable("search_synonyms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  canonicalTerm: varchar("canonical_term").notNull(), // The standard term to search for
  variant: varchar("variant").notNull(), // The alternative spelling/term
  weight: doublePrecision("weight").notNull().default(1.0), // How strongly to boost (1.0 = full match)
  category: varchar("category"), // Optional category restriction
  source: varchar("source").notNull().default('manual'), // 'manual', 'ai', 'analytics'
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("search_synonyms_variant_idx").on(table.variant),
  index("search_synonyms_canonical_idx").on(table.canonicalTerm),
  index("search_synonyms_active_idx").on(table.isActive),
]);

export const insertSearchSynonymSchema = createInsertSchema(searchSynonyms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSearchSynonym = z.infer<typeof insertSearchSynonymSchema>;
export type SearchSynonym = typeof searchSynonyms.$inferSelect;

// Product Relationships - Maps products that go together for Smart Search suggestions
// e.g., "Peanut Butter" <-> "Jelly" as complements
export const productRelationships = pgTable("product_relationships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Can be product-to-product or category-to-category
  sourceType: varchar("source_type").notNull().default('category'), // 'product' or 'category'
  sourceValue: varchar("source_value").notNull(), // Product ID or category name
  targetType: varchar("target_type").notNull().default('category'), // 'product' or 'category'
  targetValue: varchar("target_value").notNull(), // Product ID or category name
  relationshipType: productRelationshipTypeEnum("relationship_type").notNull(),
  confidence: doublePrecision("confidence").notNull().default(1.0), // 0-1, for AI-generated relationships
  bidirectional: boolean("bidirectional").notNull().default(true), // If true, relationship works both ways
  source: varchar("source").notNull().default('manual'), // 'manual', 'ai', 'analytics'
  displayLabel: varchar("display_label"), // "Frequently bought together", "You might also like"
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("product_relationships_source_idx").on(table.sourceType, table.sourceValue),
  index("product_relationships_target_idx").on(table.targetType, table.targetValue),
  index("product_relationships_type_idx").on(table.relationshipType),
  index("product_relationships_active_idx").on(table.isActive),
]);

export const insertProductRelationshipSchema = createInsertSchema(productRelationships).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProductRelationship = z.infer<typeof insertProductRelationshipSchema>;
export type ProductRelationship = typeof productRelationships.$inferSelect;

// Search Query Log - Track search patterns for analytics and AI learning
export const searchQueryLogs = pgTable("search_query_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  query: varchar("query").notNull(),
  normalizedQuery: varchar("normalized_query").notNull(), // Lowercase, trimmed
  resultCount: integer("result_count").notNull().default(0),
  clickedProductId: varchar("clicked_product_id"), // Which product user clicked (if any)
  userId: varchar("user_id"), // Nullable for anonymous searches
  searchDurationMs: integer("search_duration_ms"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("search_query_logs_query_idx").on(table.normalizedQuery),
  index("search_query_logs_created_idx").on(table.createdAt),
]);

export const insertSearchQueryLogSchema = createInsertSchema(searchQueryLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertSearchQueryLog = z.infer<typeof insertSearchQueryLogSchema>;
export type SearchQueryLog = typeof searchQueryLogs.$inferSelect;

// Admin Notification Type enum
export const adminNotificationTypeEnum = pgEnum('admin_notification_type', [
  'broken_link',
  'scraper_failure', 
  'new_provider',
  'price_change',
  'high_failure_rate',
  'system_error',
  'error_alert'
]);

// Admin Notifications - Alerts for admins about system issues
export const adminNotifications = pgTable("admin_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: adminNotificationTypeEnum("type").notNull(),
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  severity: varchar("severity").notNull().default('info'), // info, warning, error, critical
  metadata: text("metadata"), // JSON string with additional context
  isRead: boolean("is_read").notNull().default(false),
  isDismissed: boolean("is_dismissed").notNull().default(false),
  relatedEntityType: varchar("related_entity_type"), // 'affiliate_product', 'subscription_provider', etc.
  relatedEntityId: varchar("related_entity_id"), // ID of the related entity
  createdAt: timestamp("created_at").defaultNow(),
  readAt: timestamp("read_at"),
  dismissedAt: timestamp("dismissed_at"),
}, (table) => [
  index("admin_notifications_type_idx").on(table.type),
  index("admin_notifications_read_idx").on(table.isRead),
  index("admin_notifications_dismissed_idx").on(table.isDismissed),
  index("admin_notifications_created_idx").on(table.createdAt),
]);

export const insertAdminNotificationSchema = createInsertSchema(adminNotifications).omit({
  id: true,
  createdAt: true,
  readAt: true,
  dismissedAt: true,
});

export type InsertAdminNotification = z.infer<typeof insertAdminNotificationSchema>;
export type AdminNotification = typeof adminNotifications.$inferSelect;

// ============================================================================
// RETURN POLICY TRACKING (Fraud Protection for Pending Points)
// ============================================================================

// Return policy categories - Amazon return windows by product category
export const returnPolicyCategories = pgTable("return_policy_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Category identification
  name: varchar("name").notNull(), // Display name (e.g., "Electronics", "Baby Products")
  slug: varchar("slug").notNull().unique(), // URL-safe key (e.g., "electronics", "baby")
  description: text("description"), // Explanation of what's included
  
  // Return policy days
  returnDays: integer("return_days").notNull().default(30), // Amazon's return window
  bufferDays: integer("buffer_days").notNull().default(1), // Extra safety buffer (+1 day)
  totalHoldDays: integer("total_hold_days").notNull().default(31), // returnDays + bufferDays
  
  // Source and verification
  sourceUrl: text("source_url"), // Amazon help page URL for reference
  lastVerifiedAt: timestamp("last_verified_at"), // When policy was last confirmed
  verificationMethod: varchar("verification_method"), // 'manual', 'automated', 'ai_detected'
  
  // Status
  isActive: boolean("is_active").notNull().default(true),
  isHolidayExtended: boolean("is_holiday_extended").notNull().default(false), // Holiday return extension active
  holidayReturnDate: timestamp("holiday_return_date"), // Extended return date during holidays
  
  // Admin notes
  notes: text("notes"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("return_policy_categories_slug_idx").on(table.slug),
  index("return_policy_categories_active_idx").on(table.isActive)
]);

export const insertReturnPolicyCategorySchema = createInsertSchema(returnPolicyCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertReturnPolicyCategory = z.infer<typeof insertReturnPolicyCategorySchema>;
export type ReturnPolicyCategory = typeof returnPolicyCategories.$inferSelect;

// Return policy change history - audit trail for policy modifications
export const returnPolicyHistory = pgTable("return_policy_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Which policy changed
  policyId: varchar("policy_id").notNull().references(() => returnPolicyCategories.id, { onDelete: 'cascade' }),
  categorySlug: varchar("category_slug").notNull(), // Denormalized for easy lookup
  
  // What changed
  previousReturnDays: integer("previous_return_days"),
  newReturnDays: integer("new_return_days").notNull(),
  changeReason: text("change_reason"), // Why the change occurred
  
  // Detection details
  detectedBy: varchar("detected_by").notNull(), // 'admin', 'ai_monitor', 'manual_review'
  detectedAt: timestamp("detected_at").notNull().defaultNow(),
  
  // Source evidence
  sourceSnapshotUrl: text("source_snapshot_url"), // Link to archived version of Amazon page
  sourceContentHash: varchar("source_content_hash"), // Hash of policy text for comparison
  aiAnalysis: text("ai_analysis"), // Gemini's analysis of the change
  
  // Admin handling
  acknowledgedAt: timestamp("acknowledged_at"),
  acknowledgedByAdminId: varchar("acknowledged_by_admin_id").references(() => users.id),
  adminNotes: text("admin_notes"),
  
  // Impact tracking
  pendingPointsAffected: integer("pending_points_affected"), // How many pending transactions affected
  holdDatesUpdated: boolean("hold_dates_updated").notNull().default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("return_policy_history_policy_idx").on(table.policyId),
  index("return_policy_history_detected_idx").on(table.detectedAt),
  index("return_policy_history_acknowledged_idx").on(table.acknowledgedAt)
]);

export const insertReturnPolicyHistorySchema = createInsertSchema(returnPolicyHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertReturnPolicyHistory = z.infer<typeof insertReturnPolicyHistorySchema>;
export type ReturnPolicyHistory = typeof returnPolicyHistory.$inferSelect;

// Policy monitoring state - stores last known state of Amazon's policy page
export const policyMonitoringState = pgTable("policy_monitoring_state", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // What we're monitoring
  monitorName: varchar("monitor_name").notNull().unique(), // 'amazon_return_policy'
  sourceUrl: text("source_url").notNull(), // The URL being monitored
  
  // Last known state
  lastContentHash: varchar("last_content_hash"), // Hash of page content
  lastContentSnapshot: text("last_content_snapshot"), // Relevant extracted text
  lastCheckedAt: timestamp("last_checked_at"),
  lastChangedAt: timestamp("last_changed_at"),
  
  // Check schedule
  checkIntervalHours: integer("check_interval_hours").notNull().default(168), // Weekly (7 days)
  nextCheckAt: timestamp("next_check_at"),
  
  // Status
  isActive: boolean("is_active").notNull().default(true),
  lastCheckStatus: varchar("last_check_status"), // 'success', 'error', 'timeout'
  lastCheckError: text("last_check_error"),
  consecutiveFailures: integer("consecutive_failures").notNull().default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPolicyMonitoringStateSchema = createInsertSchema(policyMonitoringState).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPolicyMonitoringState = z.infer<typeof insertPolicyMonitoringStateSchema>;
export type PolicyMonitoringState = typeof policyMonitoringState.$inferSelect;

// API Cost Tracking - Persists daily costs across server restarts
export const apiCostTracking = pgTable("api_cost_tracking", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dateKey: varchar("date_key").notNull().unique(), // YYYY-MM-DD format for daily tracking
  
  // Cost breakdown by service (in cents)
  apifyCostCents: integer("apify_cost_cents").notNull().default(0),
  geminiCostCents: integer("gemini_cost_cents").notNull().default(0),
  totalCostCents: integer("total_cost_cents").notNull().default(0),
  
  // Request counts by service
  apifyRequestCount: integer("apify_request_count").notNull().default(0),
  geminiRequestCount: integer("gemini_request_count").notNull().default(0),
  
  // Budget limits (overridable per day)
  dailyBudgetCents: integer("daily_budget_cents").notNull().default(100), // $1.00/day default
  budgetExhaustedAt: timestamp("budget_exhausted_at"), // When we hit the limit
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("api_cost_tracking_date_idx").on(table.dateKey),
]);

export type ApiCostTracking = typeof apiCostTracking.$inferSelect;

// User API Rate Limits - Per-user daily limits for expensive operations
export const userApiRateLimits = pgTable("user_api_rate_limits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  dateKey: varchar("date_key").notNull(), // YYYY-MM-DD format
  
  // Gemini AI usage
  geminiScanCount: integer("gemini_scan_count").notNull().default(0), // Smart scans today
  geminiCalibrationCount: integer("gemini_calibration_count").notNull().default(0), // Calibration questions
  geminiCheckInCount: integer("gemini_check_in_count").notNull().default(0), // AI check-ins
  
  // Apify scraping usage  
  apifyScrapingCount: integer("apify_scraping_count").notNull().default(0), // Price discovery requests
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("user_api_rate_limits_user_date_idx").on(table.userId, table.dateKey),
]);

export type UserApiRateLimit = typeof userApiRateLimits.$inferSelect;

// API Kill Switch - Global toggle to disable expensive APIs
export const apiKillSwitch = pgTable("api_kill_switch", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  serviceName: varchar("service_name").notNull().unique(), // 'gemini', 'apify', 'all'
  isDisabled: boolean("is_disabled").notNull().default(false),
  disabledReason: text("disabled_reason"),
  disabledAt: timestamp("disabled_at"),
  disabledByAdminId: varchar("disabled_by_admin_id").references(() => users.id),
  autoDisableThresholdCents: integer("auto_disable_threshold_cents"), // Auto-disable when daily spend exceeds
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type ApiKillSwitch = typeof apiKillSwitch.$inferSelect;

// ============================================================================
// CONSUMPTION INTELLIGENCE LEARNING SYSTEM
// ============================================================================

// Calibration strategy status enum
export const strategyStatusEnum = pgEnum('strategy_status', [
  'active',      // Currently in use
  'testing',     // Being A/B tested
  'deprecated',  // No longer used but kept for history
  'draft'        // Not yet approved
]);

// Calibration Question Strategies - Learned calibration patterns by category
export const calibrationStrategies = pgTable("calibration_strategies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryKey: varchar("category_key").notNull(), // e.g., "vitamins_tablets", "liquid_shampoo"
  archetype: varchar("archetype").notNull(), // dose_liquid, dose_powder, count, roll_sheet, device_replacement
  
  questions: jsonb("questions").notNull(), // Array of 3 question objects with prompts, UI type, options
  calculationFormula: text("calculation_formula").notNull(), // How to compute days remaining
  requiredUnitModels: text("required_unit_models").array(), // What data is needed
  
  confidence: varchar("confidence").notNull().default('medium'), // high, medium, low
  status: strategyStatusEnum("status").notNull().default('active'),
  version: varchar("version").notNull().default('1.0'),
  
  source: varchar("source").notNull().default('ai_generated'), // hardcoded, ai_generated, user_feedback
  validationScore: doublePrecision("validation_score"), // 0-1 confidence from web validation
  webValidationNotes: text("web_validation_notes"), // AI reasoning about web research
  
  usageCount: integer("usage_count").notNull().default(0), // Times this strategy was used
  successCount: integer("success_count").notNull().default(0), // Positive feedback count
  failureCount: integer("failure_count").notNull().default(0), // Negative feedback count
  avgErrorRatio: doublePrecision("avg_error_ratio"), // Average actual/predicted
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("calibration_strategies_category_idx").on(table.categoryKey),
  index("calibration_strategies_archetype_idx").on(table.archetype),
  index("calibration_strategies_status_idx").on(table.status)
]);

export const insertCalibrationStrategySchema = createInsertSchema(calibrationStrategies).omit({
  id: true,
  usageCount: true,
  successCount: true,
  failureCount: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCalibrationStrategy = z.infer<typeof insertCalibrationStrategySchema>;
export type CalibrationStrategy = typeof calibrationStrategies.$inferSelect;

// Calibration Sessions - Track each calibration flow
export const calibrationSessions = pgTable("calibration_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  userProductId: varchar("user_product_id").references(() => userProducts.id, { onDelete: 'set null' }),
  productId: varchar("product_id").references(() => products.id, { onDelete: 'set null' }),
  
  categoryKey: varchar("category_key").notNull(),
  archetype: varchar("archetype").notNull(),
  strategyId: varchar("strategy_id").references(() => calibrationStrategies.id, { onDelete: 'set null' }),
  
  questionsAsked: jsonb("questions_asked"), // The questions shown to user
  userResponses: jsonb("user_responses"), // User's answers
  
  predictedDays: doublePrecision("predicted_days"),
  runoutDate: timestamp("runout_date"),
  confidence: varchar("confidence"),
  
  dataSourcesUsed: text("data_sources_used").array(), // nih_dsld, barcode_db, ai_vision, user_input
  defaultsApplied: text("defaults_applied").array(), // Which category defaults were used
  
  completedAt: timestamp("completed_at"),
  durationMs: integer("duration_ms"), // How long calibration took
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("calibration_sessions_user_idx").on(table.userId),
  index("calibration_sessions_strategy_idx").on(table.strategyId),
  index("calibration_sessions_created_idx").on(table.createdAt)
]);

export const insertCalibrationSessionSchema = createInsertSchema(calibrationSessions).omit({
  id: true,
  createdAt: true,
});

export type InsertCalibrationSession = z.infer<typeof insertCalibrationSessionSchema>;
export type CalibrationSession = typeof calibrationSessions.$inferSelect;

// Calibration Feedback - User feedback on calibration accuracy
export const calibrationFeedback = pgTable("calibration_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => calibrationSessions.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  
  feedbackType: varchar("feedback_type").notNull(), // thumbs_up, thumbs_down, actual_runout
  rating: integer("rating"), // 1-5 if detailed rating
  comment: text("comment"), // Optional text feedback
  
  predictedDays: doublePrecision("predicted_days"), // What we predicted
  actualDays: doublePrecision("actual_days"), // What actually happened (if known)
  errorRatio: doublePrecision("error_ratio"), // actual/predicted
  
  questionFeedback: jsonb("question_feedback"), // Feedback on specific questions (confusing, clear, etc.)
  
  processedByOverwatch: boolean("processed_by_overwatch").notNull().default(false),
  overwatchProcessedAt: timestamp("overwatch_processed_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("calibration_feedback_session_idx").on(table.sessionId),
  index("calibration_feedback_user_idx").on(table.userId),
  index("calibration_feedback_processed_idx").on(table.processedByOverwatch),
  index("calibration_feedback_created_idx").on(table.createdAt)
]);

export const insertCalibrationFeedbackSchema = createInsertSchema(calibrationFeedback).omit({
  id: true,
  processedByOverwatch: true,
  overwatchProcessedAt: true,
  createdAt: true,
});

export type InsertCalibrationFeedback = z.infer<typeof insertCalibrationFeedbackSchema>;
export type CalibrationFeedback = typeof calibrationFeedback.$inferSelect;

// Learned Consumption Multipliers - Per-user and per-category adjustments
export const learnedMultipliers = pgTable("learned_multipliers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }),
  categoryKey: varchar("category_key").notNull(),
  
  userMultiplier: doublePrecision("user_multiplier").notNull().default(1.0), // Personal adjustment
  categoryMultiplier: doublePrecision("category_multiplier").notNull().default(1.0), // Global category adjustment
  
  sampleCount: integer("sample_count").notNull().default(0), // How many data points
  lastUpdated: timestamp("last_updated").defaultNow(),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("learned_multipliers_user_category_idx").on(table.userId, table.categoryKey),
  index("learned_multipliers_category_idx").on(table.categoryKey)
]);

export const insertLearnedMultiplierSchema = createInsertSchema(learnedMultipliers).omit({
  id: true,
  createdAt: true,
});

export type InsertLearnedMultiplier = z.infer<typeof insertLearnedMultiplierSchema>;
export type LearnedMultiplier = typeof learnedMultipliers.$inferSelect;

// AI Usage Logs - Track all AI calls for cost monitoring and fraud detection
export const aiUsageLogs = pgTable("ai_usage_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }),
  
  service: varchar("service").notNull(), // gemini, openai
  operation: varchar("operation").notNull(), // vision_scan, calibration_question, check_in, web_validation
  
  promptTokens: integer("prompt_tokens"),
  completionTokens: integer("completion_tokens"),
  totalTokens: integer("total_tokens"),
  estimatedCostCents: doublePrecision("estimated_cost_cents"),
  
  cacheHit: boolean("cache_hit").notNull().default(false), // Was result cached?
  cachedResultUsed: varchar("cached_result_used"), // Cache key if cache hit
  
  inputSummary: text("input_summary"), // Brief description of what was asked (not full prompt)
  success: boolean("success").notNull().default(true),
  errorMessage: text("error_message"),
  
  latencyMs: integer("latency_ms"),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("ai_usage_logs_user_idx").on(table.userId),
  index("ai_usage_logs_service_idx").on(table.service),
  index("ai_usage_logs_operation_idx").on(table.operation),
  index("ai_usage_logs_created_idx").on(table.createdAt),
  index("ai_usage_logs_cache_hit_idx").on(table.cacheHit)
]);

export const insertAiUsageLogSchema = createInsertSchema(aiUsageLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertAiUsageLog = z.infer<typeof insertAiUsageLogSchema>;
export type AiUsageLog = typeof aiUsageLogs.$inferSelect;

// Bot Detection Events - Track suspicious activity
export const botDetectionEvents = pgTable("bot_detection_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }),
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  
  eventType: varchar("event_type").notNull(), // same_product_scan, rapid_scanning, instant_form_fill, vpn_detected
  details: jsonb("details"), // Product IDs, timestamps, etc.
  
  severity: varchar("severity").notNull().default('low'), // low, medium, high, critical
  isActioned: boolean("is_actioned").notNull().default(false), // Was action taken?
  actionTaken: varchar("action_taken"), // rate_limited, blocked, flagged
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("bot_detection_events_user_idx").on(table.userId),
  index("bot_detection_events_type_idx").on(table.eventType),
  index("bot_detection_events_severity_idx").on(table.severity),
  index("bot_detection_events_created_idx").on(table.createdAt)
]);

export const insertBotDetectionEventSchema = createInsertSchema(botDetectionEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertBotDetectionEvent = z.infer<typeof insertBotDetectionEventSchema>;
export type BotDetectionEvent = typeof botDetectionEvents.$inferSelect;

// ============================================================================
// AMAZON AFFILIATE COMPLIANCE - Earnings & Expense Tracking
// ============================================================================

// Affiliate Earnings - Track commission income per platform
export const affiliateEarnings = pgTable("affiliate_earnings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  platform: varchar("platform").notNull(), // amazon, walmart, target, etc.
  storeId: varchar("store_id"), // web, ios, android
  
  date: timestamp("date").notNull(),
  grossCommission: doublePrecision("gross_commission").notNull(), // Total earned
  
  orderId: varchar("order_id"), // External order ID from affiliate network
  clickBatch: varchar("click_batch"), // Or group by click batch if no order ID
  
  status: varchar("status").notNull().default('pending'), // pending, confirmed, paid, rejected
  paidDate: timestamp("paid_date"),
  paymentReference: varchar("payment_reference"), // Check #, transfer ID, etc.
  
  productCategory: varchar("product_category"), // What category of product
  itemCount: integer("item_count"), // Number of items in order
  orderTotal: doublePrecision("order_total"), // Total order value
  
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("affiliate_earnings_platform_idx").on(table.platform),
  index("affiliate_earnings_date_idx").on(table.date),
  index("affiliate_earnings_status_idx").on(table.status),
  index("affiliate_earnings_store_idx").on(table.storeId)
]);

export const insertAffiliateEarningSchema = createInsertSchema(affiliateEarnings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAffiliateEarning = z.infer<typeof insertAffiliateEarningSchema>;
export type AffiliateEarning = typeof affiliateEarnings.$inferSelect;

// Business Expenses - Track all business-related costs
export const businessExpenses = pgTable("business_expenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  category: varchar("category").notNull(), // hosting, api_costs, advertising, software, contractors, dev_fees, payment_fees, legal, other
  subcategory: varchar("subcategory"), // More specific: replit, gemini, stripe, apple_dev, etc.
  
  description: text("description").notNull(),
  amount: doublePrecision("amount").notNull(), // Cost in USD
  
  date: timestamp("date").notNull(),
  vendor: varchar("vendor"), // Who was paid
  receiptUrl: text("receipt_url"), // Link to receipt/invoice
  
  isRecurring: boolean("is_recurring").notNull().default(false),
  recurringFrequency: varchar("recurring_frequency"), // monthly, yearly, etc.
  
  taxDeductible: boolean("tax_deductible").notNull().default(true),
  taxCategory: varchar("tax_category"), // IRS schedule C category
  
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("business_expenses_category_idx").on(table.category),
  index("business_expenses_date_idx").on(table.date),
  index("business_expenses_vendor_idx").on(table.vendor)
]);

export const insertBusinessExpenseSchema = createInsertSchema(businessExpenses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBusinessExpense = z.infer<typeof insertBusinessExpenseSchema>;
export type BusinessExpense = typeof businessExpenses.$inferSelect;

// Product Intelligence Cache - Cache enriched product data
export const productIntelligenceCache = pgTable("product_intelligence_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  lookupKey: varchar("lookup_key").notNull().unique(), // upc, product_name, or hash
  lookupType: varchar("lookup_type").notNull(), // barcode, name, image_hash
  
  enrichedData: jsonb("enriched_data").notNull(), // All enriched product data
  sources: text("sources").array(), // nih_dsld, openfoodfacts, upcitemdb, amazon, ai_vision
  
  confidence: doublePrecision("confidence"), // 0-1 overall confidence
  archetype: varchar("archetype"), // Determined archetype
  categoryKey: varchar("category_key"), // Determined category
  
  hitCount: integer("hit_count").notNull().default(0), // Times this cache was used
  lastHitAt: timestamp("last_hit_at"),
  
  expiresAt: timestamp("expires_at"), // null = never expires for product data
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("product_intelligence_cache_lookup_idx").on(table.lookupKey),
  index("product_intelligence_cache_type_idx").on(table.lookupType),
  index("product_intelligence_cache_expires_idx").on(table.expiresAt)
]);

export const insertProductIntelligenceCacheSchema = createInsertSchema(productIntelligenceCache).omit({
  id: true,
  hitCount: true,
  lastHitAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProductIntelligenceCache = z.infer<typeof insertProductIntelligenceCacheSchema>;
export type ProductIntelligenceCache = typeof productIntelligenceCache.$inferSelect;

// AI Overwatch Runs - Track nightly batch job executions
export const aiOverwatchRuns = pgTable("ai_overwatch_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  runType: varchar("run_type").notNull(), // nightly_batch, manual_trigger, threshold_alert
  
  feedbackProcessed: integer("feedback_processed").notNull().default(0),
  strategiesUpdated: integer("strategies_updated").notNull().default(0),
  multipliersUpdated: integer("multipliers_updated").notNull().default(0),
  
  driftAlerts: jsonb("drift_alerts"), // Array of drift signals detected
  anomaliesDetected: jsonb("anomalies_detected"), // Any unusual patterns
  
  aiCalls: integer("ai_calls").notNull().default(0), // How many AI calls used
  totalCostCents: doublePrecision("total_cost_cents"),
  
  summary: text("summary"), // AI-generated summary of findings
  recommendations: jsonb("recommendations"), // Suggested actions
  
  startedAt: timestamp("started_at").notNull(),
  completedAt: timestamp("completed_at"),
  success: boolean("success").notNull().default(true),
  errorMessage: text("error_message"),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("ai_overwatch_runs_type_idx").on(table.runType),
  index("ai_overwatch_runs_started_idx").on(table.startedAt),
  index("ai_overwatch_runs_success_idx").on(table.success)
]);

export const insertAiOverwatchRunSchema = createInsertSchema(aiOverwatchRuns).omit({
  id: true,
  createdAt: true,
});

export type InsertAiOverwatchRun = z.infer<typeof insertAiOverwatchRunSchema>;
export type AiOverwatchRun = typeof aiOverwatchRuns.$inferSelect;

// =============================================================================
// AI OVERWATCH 2.0 - REAL-TIME JOURNEY MONITORING (99.95% SLA)
// =============================================================================

// Journey stage enum - tracks user progression
export const journeyStageEnum = pgEnum('journey_stage', [
  'landing',
  'signup',
  'onboarding',
  'first_product',
  'calibration',
  'daily_use',
  'reorder',
  'rewards',
  'subscription',
  'settings',
]);

// Journey sessions - Track user sessions with journey progression
export const journeySessions = pgTable("journey_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }), // null for anonymous
  sessionId: varchar("session_id").notNull(), // Browser session identifier
  
  currentStage: journeyStageEnum("current_stage").notNull().default('landing'),
  stagesCompleted: jsonb("stages_completed").$type<string[]>().default([]), // Array of completed stages
  
  deviceType: varchar("device_type"), // mobile, tablet, desktop
  userAgent: text("user_agent"),
  referrer: text("referrer"),
  
  frictionScore: doublePrecision("friction_score").default(0), // 0-100, higher = more friction
  errorCount: integer("error_count").notNull().default(0),
  retryCount: integer("retry_count").notNull().default(0),
  
  isCompleted: boolean("is_completed").notNull().default(false),
  isAbandoned: boolean("is_abandoned").notNull().default(false),
  abandonedStage: journeyStageEnum("abandoned_stage"),
  
  startedAt: timestamp("started_at").defaultNow(),
  lastActivityAt: timestamp("last_activity_at").defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => [
  index("journey_sessions_user_idx").on(table.userId),
  index("journey_sessions_session_idx").on(table.sessionId),
  index("journey_sessions_stage_idx").on(table.currentStage),
  index("journey_sessions_started_idx").on(table.startedAt),
  index("journey_sessions_friction_idx").on(table.frictionScore),
  index("journey_sessions_abandoned_idx").on(table.isAbandoned)
]);

export const insertJourneySessionSchema = createInsertSchema(journeySessions).omit({
  id: true,
  startedAt: true,
});

export type InsertJourneySession = z.infer<typeof insertJourneySessionSchema>;
export type JourneySession = typeof journeySessions.$inferSelect;

// Event type enum for journey tracking
export const journeyEventTypeEnum = pgEnum('journey_event_type', [
  'page_view',
  'click',
  'form_submit',
  'form_error',
  'api_call',
  'api_error',
  'stage_complete',
  'stage_abandon',
  'retry',
  'rage_click',
  'slow_response',
  'error',
  'recovery',
]);

// Journey events - Real-time event stream
export const journeyEvents = pgTable("journey_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => journeySessions.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }),
  
  eventType: journeyEventTypeEnum("event_type").notNull(),
  journeyStage: journeyStageEnum("journey_stage").notNull(),
  
  target: varchar("target"), // Button ID, page route, API endpoint
  outcome: varchar("outcome"), // success, failure, timeout, cancelled
  
  latencyMs: integer("latency_ms"), // Response time
  errorMessage: text("error_message"),
  errorCode: varchar("error_code"),
  
  metadata: jsonb("metadata"), // Additional context (form data, API payload, etc.)
  
  timestamp: timestamp("timestamp").defaultNow(),
}, (table) => [
  index("journey_events_session_idx").on(table.sessionId),
  index("journey_events_user_idx").on(table.userId),
  index("journey_events_type_idx").on(table.eventType),
  index("journey_events_stage_idx").on(table.journeyStage),
  index("journey_events_timestamp_idx").on(table.timestamp),
  index("journey_events_outcome_idx").on(table.outcome)
]);

export const insertJourneyEventSchema = createInsertSchema(journeyEvents).omit({
  id: true,
  timestamp: true,
});

export type InsertJourneyEvent = z.infer<typeof insertJourneyEventSchema>;
export type JourneyEvent = typeof journeyEvents.$inferSelect;

// Incident severity enum
export const incidentSeverityEnum = pgEnum('incident_severity', [
  'low',      // Minor inconvenience, self-recoverable
  'medium',   // Notable friction, may need intervention
  'high',     // Significant impact, likely to cause abandonment
  'critical', // System-breaking, immediate action required
]);

// Experience incidents - Detected bad experiences requiring attention
export const experienceIncidents = pgTable("experience_incidents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => journeySessions.id, { onDelete: 'set null' }),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }),
  
  incidentType: varchar("incident_type").notNull(), // rage_click, repeated_error, slow_flow, abandonment, etc.
  severity: incidentSeverityEnum("severity").notNull(),
  journeyStage: journeyStageEnum("journey_stage").notNull(),
  
  description: text("description").notNull(),
  affectedUsers: integer("affected_users").notNull().default(1),
  
  triggerEvents: jsonb("trigger_events").$type<string[]>(), // IDs of events that triggered this incident
  signature: text("signature"), // Hash for grouping similar incidents
  
  autoMitigated: boolean("auto_mitigated").notNull().default(false),
  mitigationAction: text("mitigation_action"), // What was done automatically
  
  resolved: boolean("resolved").notNull().default(false),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by"), // user ID or "system"
  
  detectedAt: timestamp("detected_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("experience_incidents_session_idx").on(table.sessionId),
  index("experience_incidents_user_idx").on(table.userId),
  index("experience_incidents_type_idx").on(table.incidentType),
  index("experience_incidents_severity_idx").on(table.severity),
  index("experience_incidents_stage_idx").on(table.journeyStage),
  index("experience_incidents_signature_idx").on(table.signature),
  index("experience_incidents_resolved_idx").on(table.resolved),
  index("experience_incidents_detected_idx").on(table.detectedAt)
]);

export const insertExperienceIncidentSchema = createInsertSchema(experienceIncidents).omit({
  id: true,
  createdAt: true,
  detectedAt: true,
});

export type InsertExperienceIncident = z.infer<typeof insertExperienceIncidentSchema>;
export type ExperienceIncident = typeof experienceIncidents.$inferSelect;

// Intervention tier enum
export const interventionTierEnum = pgEnum('intervention_tier', [
  'tier_0', // Auto-apply: copy, tooltip, retry prompt, A/B toggle <5% users
  'tier_1', // Admin approval: workflow changes, pricing, AI limits, >5% users
]);

// Intervention status enum
export const interventionStatusEnum = pgEnum('intervention_status', [
  'proposed',
  'approved',
  'rejected',
  'applied',
  'rolled_back',
  'expired',
]);

// Intervention proposals - Changes proposed by the system
export const interventionProposals = pgTable("intervention_proposals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  tier: interventionTierEnum("tier").notNull(),
  status: interventionStatusEnum("status").notNull().default('proposed'),
  
  title: text("title").notNull(),
  description: text("description").notNull(),
  
  incidentId: varchar("incident_id").references(() => experienceIncidents.id),
  affectedJourneyStage: journeyStageEnum("affected_journey_stage"),
  
  changeType: varchar("change_type").notNull(), // copy, tooltip, feature_flag, workflow, pricing, ai_limit
  targetComponent: varchar("target_component"), // Component/feature being modified
  
  beforeState: jsonb("before_state"), // Current state snapshot
  afterState: jsonb("after_state"), // Proposed state
  rollbackData: jsonb("rollback_data"), // Data needed to undo
  
  affectedUserPercent: doublePrecision("affected_user_percent").default(0), // Estimated % of users affected
  confidenceScore: doublePrecision("confidence_score").default(0), // AI confidence in this fix (0-1)
  
  aiReasoning: text("ai_reasoning"), // Why the AI suggests this
  
  approvedBy: varchar("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  rejectedBy: varchar("rejected_by").references(() => users.id),
  rejectedAt: timestamp("rejected_at"),
  rejectionReason: text("rejection_reason"),
  
  appliedAt: timestamp("applied_at"),
  rolledBackAt: timestamp("rolled_back_at"),
  rollbackReason: text("rollback_reason"),
  
  expiresAt: timestamp("expires_at"), // Auto-expire if not actioned
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("intervention_proposals_tier_idx").on(table.tier),
  index("intervention_proposals_status_idx").on(table.status),
  index("intervention_proposals_incident_idx").on(table.incidentId),
  index("intervention_proposals_stage_idx").on(table.affectedJourneyStage),
  index("intervention_proposals_created_idx").on(table.createdAt),
  index("intervention_proposals_expires_idx").on(table.expiresAt)
]);

export const insertInterventionProposalSchema = createInsertSchema(interventionProposals).omit({
  id: true,
  createdAt: true,
});

export type InsertInterventionProposal = z.infer<typeof insertInterventionProposalSchema>;
export type InterventionProposal = typeof interventionProposals.$inferSelect;

// Experience metrics - Rolling aggregates for anomaly detection
export const experienceMetrics = pgTable("experience_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  journeyStage: journeyStageEnum("journey_stage").notNull(),
  metricType: varchar("metric_type").notNull(), // completion_rate, avg_latency, error_rate, friction_score
  
  periodType: varchar("period_type").notNull(), // minute, hour, day
  periodKey: varchar("period_key").notNull(), // 2025-12-10T14:30, 2025-12-10T14, 2025-12-10
  
  value: doublePrecision("value").notNull(),
  sampleSize: integer("sample_size").notNull().default(0),
  
  baseline: doublePrecision("baseline"), // Historical average for this metric
  stdDev: doublePrecision("std_dev"), // Standard deviation
  zScore: doublePrecision("z_score"), // How many std devs from baseline
  
  isAnomaly: boolean("is_anomaly").notNull().default(false),
  anomalyDirection: varchar("anomaly_direction"), // above, below
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("experience_metrics_stage_idx").on(table.journeyStage),
  index("experience_metrics_type_idx").on(table.metricType),
  index("experience_metrics_period_idx").on(table.periodType, table.periodKey),
  index("experience_metrics_anomaly_idx").on(table.isAnomaly),
  index("experience_metrics_created_idx").on(table.createdAt)
]);

export const insertExperienceMetricSchema = createInsertSchema(experienceMetrics).omit({
  id: true,
  createdAt: true,
});

export type InsertExperienceMetric = z.infer<typeof insertExperienceMetricSchema>;
export type ExperienceMetric = typeof experienceMetrics.$inferSelect;

// Synthetic health probes - Scheduled fake journeys to validate system health
export const syntheticProbes = pgTable("synthetic_probes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  probeType: varchar("probe_type").notNull(), // full_journey, login_flow, calibration_flow, reorder_flow
  journeyStage: journeyStageEnum("journey_stage").notNull(),
  
  status: varchar("status").notNull(), // running, passed, failed, timeout
  
  expectedDurationMs: integer("expected_duration_ms").notNull(),
  actualDurationMs: integer("actual_duration_ms"),
  
  checkpoints: jsonb("checkpoints"), // Array of {name, passed, latencyMs, error?}
  
  errorMessage: text("error_message"),
  errorStack: text("error_stack"),
  
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => [
  index("synthetic_probes_type_idx").on(table.probeType),
  index("synthetic_probes_stage_idx").on(table.journeyStage),
  index("synthetic_probes_status_idx").on(table.status),
  index("synthetic_probes_started_idx").on(table.startedAt)
]);

export const insertSyntheticProbeSchema = createInsertSchema(syntheticProbes).omit({
  id: true,
  startedAt: true,
});

export type InsertSyntheticProbe = z.infer<typeof insertSyntheticProbeSchema>;
export type SyntheticProbe = typeof syntheticProbes.$inferSelect;

// Circuit breaker state - Track service health for failover
export const circuitBreakerState = pgTable("circuit_breaker_state", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  serviceName: varchar("service_name").notNull().unique(), // journey_collector, anomaly_detector, intervention_engine, etc.
  
  state: varchar("state").notNull().default('closed'), // closed (healthy), open (failing), half_open (testing)
  
  failureCount: integer("failure_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  lastFailure: timestamp("last_failure"),
  lastSuccess: timestamp("last_success"),
  
  failureThreshold: integer("failure_threshold").notNull().default(5), // Failures before opening
  successThreshold: integer("success_threshold").notNull().default(3), // Successes to close from half-open
  resetTimeoutMs: integer("reset_timeout_ms").notNull().default(30000), // Time before testing again
  
  openedAt: timestamp("opened_at"),
  halfOpenAt: timestamp("half_open_at"),
  
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("circuit_breaker_state_service_idx").on(table.serviceName),
  index("circuit_breaker_state_state_idx").on(table.state)
]);

export type CircuitBreakerState = typeof circuitBreakerState.$inferSelect;

// Sheet sync state - Track spreadsheet product sync progress
export const sheetSyncState = pgTable("sheet_sync_state", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  spreadsheetId: varchar("spreadsheet_id").notNull(),
  sheetName: varchar("sheet_name").notNull().default('Sheet1'),
  
  lastSyncAt: timestamp("last_sync_at"),
  lastSuccessfulSyncAt: timestamp("last_successful_sync_at"),
  lastRowCount: integer("last_row_count").notNull().default(0),
  
  // Track processed rows to detect new/changed products
  processedRowHashes: jsonb("processed_row_hashes").$type<Record<string, string>>(), // {rowId: contentHash}
  
  syncIntervalMinutes: integer("sync_interval_minutes").notNull().default(15),
  isActive: boolean("is_active").notNull().default(true),
  
  lastError: text("last_error"),
  consecutiveErrors: integer("consecutive_errors").notNull().default(0),
  
  productsAdded: integer("products_added").notNull().default(0),
  productsUpdated: integer("products_updated").notNull().default(0),
  imagesResolved: integer("images_resolved").notNull().default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("sheet_sync_state_spreadsheet_idx").on(table.spreadsheetId),
  index("sheet_sync_state_active_idx").on(table.isActive)
]);

export const insertSheetSyncStateSchema = createInsertSchema(sheetSyncState).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSheetSyncState = z.infer<typeof insertSheetSyncStateSchema>;
export type SheetSyncState = typeof sheetSyncState.$inferSelect;

// =============================================================================
// AUTOFIX ORCHESTRATOR - Autonomous AI Software Engineering System
// =============================================================================

// AutoFix status enum
export const autofixStatusEnum = pgEnum('autofix_status', [
  'pending',
  'analyzing',
  'generating',
  'validating',
  'applied',
  'failed',
  'rolled_back',
]);

// Incident context - Rich error context for AI analysis
export const incidentContext = pgTable("incident_context", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  incidentId: varchar("incident_id").notNull().references(() => experienceIncidents.id, { onDelete: 'cascade' }),
  
  // Error details
  stackTrace: text("stack_trace"),
  errorMessage: text("error_message"),
  errorCode: varchar("error_code"),
  
  // Request/Response context
  apiEndpoint: varchar("api_endpoint"),
  requestMethod: varchar("request_method"),
  requestBody: jsonb("request_body"),
  responseStatus: integer("response_status"),
  responseBody: jsonb("response_body"),
  
  // Form/UI context
  formState: jsonb("form_state"),
  formValidationErrors: jsonb("form_validation_errors"),
  componentTree: text("component_tree"),
  
  // Environment context
  userAgent: text("user_agent"),
  pageUrl: varchar("page_url"),
  releaseVersion: varchar("release_version"),
  
  // Code context (populated by orchestrator)
  relevantFiles: jsonb("relevant_files").$type<string[]>(),
  codeSnippets: jsonb("code_snippets"),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("incident_context_incident_idx").on(table.incidentId)
]);

export const insertIncidentContextSchema = createInsertSchema(incidentContext).omit({
  id: true,
  createdAt: true,
});

export type InsertIncidentContext = z.infer<typeof insertIncidentContextSchema>;
export type IncidentContext = typeof incidentContext.$inferSelect;

// AutoFix runs - Track each AI fix attempt
export const autofixRuns = pgTable("autofix_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  incidentId: varchar("incident_id").notNull().references(() => experienceIncidents.id),
  
  status: autofixStatusEnum("status").notNull().default('pending'),
  
  // AI analysis
  aiAnalysis: text("ai_analysis"),
  rootCauseIdentified: text("root_cause_identified"),
  fixStrategy: text("fix_strategy"),
  confidenceScore: doublePrecision("confidence_score"),
  
  // Generated fix
  patchId: varchar("patch_id"),
  filesModified: jsonb("files_modified").$type<string[]>(),
  
  // Validation results
  syntaxCheckPassed: boolean("syntax_check_passed"),
  typeCheckPassed: boolean("type_check_passed"),
  testsPassed: boolean("tests_passed"),
  validationErrors: jsonb("validation_errors"),
  
  // Application
  appliedAt: timestamp("applied_at"),
  rolledBackAt: timestamp("rolled_back_at"),
  rollbackReason: text("rollback_reason"),
  
  // Cost tracking
  aiTokensUsed: integer("ai_tokens_used"),
  estimatedCostCents: doublePrecision("estimated_cost_cents"),
  
  errorMessage: text("error_message"),
  
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => [
  index("autofix_runs_incident_idx").on(table.incidentId),
  index("autofix_runs_status_idx").on(table.status)
]);

export const insertAutofixRunSchema = createInsertSchema(autofixRuns).omit({
  id: true,
  startedAt: true,
  completedAt: true,
});

export type InsertAutofixRun = z.infer<typeof insertAutofixRunSchema>;
export type AutofixRun = typeof autofixRuns.$inferSelect;

// AutoFix patches - Store generated code changes
export const autofixPatches = pgTable("autofix_patches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  runId: varchar("run_id").notNull().references(() => autofixRuns.id, { onDelete: 'cascade' }),
  
  filePath: varchar("file_path").notNull(),
  originalContent: text("original_content"),
  patchedContent: text("patched_content"),
  diffPatch: text("diff_patch"),
  
  changeType: varchar("change_type").notNull(), // add, modify, delete
  changeDescription: text("change_description"),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("autofix_patches_run_idx").on(table.runId)
]);

export const insertAutofixPatchSchema = createInsertSchema(autofixPatches).omit({
  id: true,
  createdAt: true,
});

export type InsertAutofixPatch = z.infer<typeof insertAutofixPatchSchema>;
export type AutofixPatch = typeof autofixPatches.$inferSelect;

// =============================================================================
// AUTOFIX ENTERPRISE UPGRADE - Multi-Phase Analysis & Learning
// =============================================================================

// Phase type enum for tracking analysis stages
export const autofixPhaseEnum = pgEnum('autofix_phase', [
  'root_cause_analysis',
  'impact_assessment',
  'solution_design',
  'code_generation',
  'verification',
]);

// Quality grade enum for fix quality assessment
export const qualityGradeEnum = pgEnum('quality_grade', [
  'A', // Excellent - follows all patterns, minimal changes, high confidence
  'B', // Good - follows patterns, reasonable scope
  'C', // Acceptable - minor deviations, needs review
  'D', // Poor - significant issues, requires major revision
  'F', // Failed - does not meet quality standards
]);

// Fix outcome enum for learning system
export const fixOutcomeEnum = pgEnum('fix_outcome', [
  'resolved',        // Fix resolved the incident
  'partially_fixed', // Fixed some but not all issues
  'ineffective',     // Fix applied but didn't help
  'caused_regression', // Fix caused new issues
  'rejected',        // Admin rejected the fix
  'unknown',         // Outcome not yet determined
]);

// Phase artifacts - Store results from each analysis phase
export const autofixPhaseArtifacts = pgTable("autofix_phase_artifacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  runId: varchar("run_id").notNull().references(() => autofixRuns.id, { onDelete: 'cascade' }),
  
  phase: autofixPhaseEnum("phase").notNull(),
  status: varchar("status").notNull().default('pending'), // pending, running, completed, failed
  
  // Phase inputs and outputs
  inputContext: jsonb("input_context"),
  outputResult: jsonb("output_result"),
  
  // Detailed analysis artifacts
  dependencyGraph: jsonb("dependency_graph"),        // For impact assessment
  candidateSolutions: jsonb("candidate_solutions"),  // For solution design
  qualityMetrics: jsonb("quality_metrics"),          // Cyclomatic complexity, SOLID scores, etc.
  verificationEvidence: jsonb("verification_evidence"), // For verification phase
  
  // Performance tracking
  tokensUsed: integer("tokens_used"),
  durationMs: integer("duration_ms"),
  
  // Error handling
  errorMessage: text("error_message"),
  retryCount: integer("retry_count").default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => [
  index("autofix_phase_run_idx").on(table.runId),
  index("autofix_phase_type_idx").on(table.phase)
]);

export const insertAutofixPhaseArtifactSchema = createInsertSchema(autofixPhaseArtifacts).omit({
  id: true,
  createdAt: true,
});

export type InsertAutofixPhaseArtifact = z.infer<typeof insertAutofixPhaseArtifactSchema>;
export type AutofixPhaseArtifact = typeof autofixPhaseArtifacts.$inferSelect;

// Fix patterns - Historical learning and pattern matching
export const autofixPatterns = pgTable("autofix_patterns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Pattern identification
  errorSignature: text("error_signature").notNull(), // Normalized error pattern
  errorCategory: varchar("error_category").notNull(), // e.g., "null_reference", "type_error", "api_error"
  journeyStage: varchar("journey_stage"),            // Optional: which user journey stage
  
  // Solution pattern
  fixTemplate: text("fix_template").notNull(),       // Generalized fix approach
  affectedLayers: jsonb("affected_layers").$type<string[]>(), // e.g., ["client", "server", "shared"]
  typicalFiles: jsonb("typical_files").$type<string[]>(),     // Common files to check
  
  // Effectiveness metrics
  successCount: integer("success_count").default(0),
  failureCount: integer("failure_count").default(0),
  avgConfidence: doublePrecision("avg_confidence"),
  avgResolutionTimeMs: integer("avg_resolution_time_ms"),
  
  // Quality tracking
  lastSuccessfulRunId: varchar("last_successful_run_id"),
  lastFailedRunId: varchar("last_failed_run_id"),
  
  // Pattern validation
  isVerified: boolean("is_verified").default(false), // Admin-verified pattern
  isBlocked: boolean("is_blocked").default(false),   // Pattern that consistently fails
  blockedReason: text("blocked_reason"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("autofix_patterns_signature_idx").on(table.errorSignature),
  index("autofix_patterns_category_idx").on(table.errorCategory),
  index("autofix_patterns_success_idx").on(table.successCount)
]);

export const insertAutofixPatternSchema = createInsertSchema(autofixPatterns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAutofixPattern = z.infer<typeof insertAutofixPatternSchema>;
export type AutofixPattern = typeof autofixPatterns.$inferSelect;

// Code conventions - Project-specific patterns and styles
export const autofixCodeConventions = pgTable("autofix_code_conventions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Convention scope
  scope: varchar("scope").notNull(), // "global", "client", "server", "shared"
  category: varchar("category").notNull(), // "naming", "structure", "imports", "error_handling", "testing"
  
  // Convention details
  name: varchar("name").notNull(),
  description: text("description"),
  pattern: text("pattern"),           // Regex or code pattern
  example: text("example"),           // Example code following convention
  antiPattern: text("anti_pattern"),  // Example of what NOT to do
  
  // Enforcement
  severity: varchar("severity").default('warning'), // "error", "warning", "info"
  isAutoEnforced: boolean("is_auto_enforced").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("autofix_conventions_scope_idx").on(table.scope),
  index("autofix_conventions_category_idx").on(table.category)
]);

export const insertAutofixCodeConventionSchema = createInsertSchema(autofixCodeConventions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAutofixCodeConvention = z.infer<typeof insertAutofixCodeConventionSchema>;
export type AutofixCodeConvention = typeof autofixCodeConventions.$inferSelect;

// Verification results - Detailed before/after comparison
export const autofixVerificationResults = pgTable("autofix_verification_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  runId: varchar("run_id").notNull().references(() => autofixRuns.id, { onDelete: 'cascade' }),
  
  // TypeScript compilation
  typeCheckPassed: boolean("type_check_passed"),
  typeErrors: jsonb("type_errors").$type<Array<{file: string, line: number, message: string}>>(),
  
  // Lint/Style checks
  lintPassed: boolean("lint_passed"),
  lintErrors: jsonb("lint_errors"),
  
  // Complexity metrics
  complexityDelta: doublePrecision("complexity_delta"), // Change in cyclomatic complexity
  complexityDetails: jsonb("complexity_details"),       // Per-function complexity changes
  
  // Test results
  testsPassed: boolean("tests_passed"),
  testsRun: integer("tests_run"),
  testsFailed: integer("tests_failed"),
  testDetails: jsonb("test_details"),
  
  // Behavioral verification
  behaviorMatchesExpected: boolean("behavior_matches_expected"),
  behaviorEvidence: jsonb("behavior_evidence"),
  
  // Quality grade
  overallGrade: qualityGradeEnum("overall_grade"),
  gradeRationale: text("grade_rationale"),
  
  // Risk assessment
  regressionRisk: varchar("regression_risk"), // "low", "medium", "high", "critical"
  riskFactors: jsonb("risk_factors").$type<string[]>(),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("autofix_verification_run_idx").on(table.runId),
  index("autofix_verification_grade_idx").on(table.overallGrade)
]);

export const insertAutofixVerificationResultSchema = createInsertSchema(autofixVerificationResults).omit({
  id: true,
  createdAt: true,
});

export type InsertAutofixVerificationResult = z.infer<typeof insertAutofixVerificationResultSchema>;
export type AutofixVerificationResult = typeof autofixVerificationResults.$inferSelect;

// Run outcomes - Track long-term effectiveness for learning
export const autofixRunOutcomes = pgTable("autofix_run_outcomes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  runId: varchar("run_id").notNull().references(() => autofixRuns.id, { onDelete: 'cascade' }),
  incidentId: varchar("incident_id").notNull().references(() => experienceIncidents.id),
  
  // Outcome tracking
  outcome: fixOutcomeEnum("outcome").notNull().default('unknown'),
  outcomeDetails: text("outcome_details"),
  
  // Time to resolution
  incidentResolvedAt: timestamp("incident_resolved_at"),
  timeToResolutionMs: integer("time_to_resolution_ms"),
  
  // Was it rolled back?
  wasRolledBack: boolean("was_rolled_back").default(false),
  rollbackTimeMs: integer("rollback_time_ms"),
  
  // New incidents caused?
  relatedIncidents: jsonb("related_incidents").$type<string[]>(),
  causedRegression: boolean("caused_regression").default(false),
  
  // Admin feedback
  adminReview: text("admin_review"),
  adminRating: integer("admin_rating"), // 1-5 stars
  
  // Used for pattern learning
  patternId: varchar("pattern_id").references(() => autofixPatterns.id),
  contributeToLearning: boolean("contribute_to_learning").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("autofix_outcomes_run_idx").on(table.runId),
  index("autofix_outcomes_incident_idx").on(table.incidentId),
  index("autofix_outcomes_outcome_idx").on(table.outcome)
]);

export const insertAutofixRunOutcomeSchema = createInsertSchema(autofixRunOutcomes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAutofixRunOutcome = z.infer<typeof insertAutofixRunOutcomeSchema>;
export type AutofixRunOutcome = typeof autofixRunOutcomes.$inferSelect;

// =========================================================
// PRECISION CONSUMPTION INTELLIGENCE SYSTEM
// =========================================================

// Accuracy tracking table - measures prediction accuracy for continuous improvement
export const accuracyTracking = pgTable("accuracy_tracking", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userProductId: varchar("user_product_id").notNull().references(() => userProducts.id, { onDelete: 'cascade' }),
  
  // Prediction data (captured when prediction was made)
  predictedDepletionDate: timestamp("predicted_depletion_date").notNull(),
  predictedDaysRemaining: doublePrecision("predicted_days_remaining").notNull(),
  predictionConfidence: doublePrecision("prediction_confidence").notNull(), // 0-1
  predictionMethod: varchar("prediction_method").notNull(), // 'calibration', 'community_baseline', 'ai_estimate'
  
  // Actual outcome (filled when product runs out or is reordered)
  actualDepletionDate: timestamp("actual_depletion_date"),
  actualDaysRemaining: doublePrecision("actual_days_remaining"),
  
  // Accuracy metrics (computed when actual is known)
  errorDays: doublePrecision("error_days"), // predicted - actual (positive = overestimate)
  errorPercent: doublePrecision("error_percent"), // (error / actual) * 100
  accuracyScore: doublePrecision("accuracy_score"), // 100 - abs(errorPercent), capped at 0
  isWithin5Percent: boolean("is_within_5_percent"), // Core 95% accuracy target
  
  // Learning feedback
  wasCalibrationAdjusted: boolean("was_calibration_adjusted").default(false),
  adjustmentFactor: doublePrecision("adjustment_factor"), // Multiplier applied to future predictions
  
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
}, (table) => [
  index("accuracy_tracking_user_product_idx").on(table.userProductId),
  index("accuracy_tracking_accuracy_idx").on(table.accuracyScore),
  index("accuracy_tracking_resolved_idx").on(table.resolvedAt)
]);

export const insertAccuracyTrackingSchema = createInsertSchema(accuracyTracking).omit({
  id: true,
  createdAt: true,
});

export type InsertAccuracyTracking = z.infer<typeof insertAccuracyTrackingSchema>;
export type AccuracyTracking = typeof accuracyTracking.$inferSelect;

// Community product baselines - anonymous aggregated consumption data
export const communityProductBaselines = pgTable("community_product_baselines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Product identification (anonymous - no user data)
  productId: varchar("product_id").references(() => products.id, { onDelete: 'cascade' }),
  category: varchar("category").notNull(),
  brand: varchar("brand"),
  normalizedName: varchar("normalized_name"), // Lowercase brand + name for matching
  
  // Aggregated consumption metrics
  sampleSize: integer("sample_size").notNull().default(0), // Number of users contributing
  
  // Serving consumption baselines
  avgServingSizeMl: doublePrecision("avg_serving_size_ml"),
  avgServingSizeG: doublePrecision("avg_serving_size_g"),
  avgServingSizeUnits: doublePrecision("avg_serving_size_units"),
  servingSizeStdDev: doublePrecision("serving_size_std_dev"),
  
  // Usage frequency baselines
  avgServingsPerDay: doublePrecision("avg_servings_per_day"),
  servingsPerDayStdDev: doublePrecision("servings_per_day_std_dev"),
  
  // Duration baselines (how long product lasts)
  avgDurationDays: doublePrecision("avg_duration_days"),
  durationStdDev: doublePrecision("duration_std_dev"),
  minDurationDays: doublePrecision("min_duration_days"),
  maxDurationDays: doublePrecision("max_duration_days"),
  
  // Cost baselines
  avgPurchasePriceCents: integer("avg_purchase_price_cents"),
  avgCostPerServingCents: doublePrecision("avg_cost_per_serving_cents"),
  
  // Accuracy of this baseline
  baselineAccuracyScore: doublePrecision("baseline_accuracy_score"), // Avg accuracy of predictions using this baseline
  baselineConfidence: doublePrecision("baseline_confidence"), // Confidence in this baseline (based on sample size + consistency)
  
  // Data freshness
  lastUpdatedAt: timestamp("last_updated_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("community_baselines_product_idx").on(table.productId),
  index("community_baselines_category_idx").on(table.category),
  index("community_baselines_normalized_idx").on(table.normalizedName),
  index("community_baselines_sample_size_idx").on(table.sampleSize)
]);

export const insertCommunityProductBaselineSchema = createInsertSchema(communityProductBaselines).omit({
  id: true,
  createdAt: true,
});

export type InsertCommunityProductBaseline = z.infer<typeof insertCommunityProductBaselineSchema>;
export type CommunityProductBaseline = typeof communityProductBaselines.$inferSelect;

// AI Accuracy Verification Logs - tracks AI's verification of consumption intelligence
export const aiAccuracyVerificationLogs = pgTable("ai_accuracy_verification_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // What was verified
  verificationType: varchar("verification_type").notNull(), // 'prediction', 'calibration', 'baseline', 'serving_size'
  targetId: varchar("target_id"), // ID of what was verified (userProductId, baselineId, etc)
  
  // Verification inputs
  inputData: jsonb("input_data").notNull(), // The data that was verified
  
  // Verification results
  isAccurate: boolean("is_accurate").notNull(),
  confidenceScore: doublePrecision("confidence_score").notNull(), // 0-1
  issues: jsonb("issues").$type<string[]>(), // Any issues found
  recommendations: jsonb("recommendations").$type<string[]>(), // Suggested fixes
  
  // Corrections made
  correctionApplied: boolean("correction_applied").default(false),
  correctionDetails: jsonb("correction_details"),
  
  // Performance
  verificationTimeMs: integer("verification_time_ms"),
  geminiTokensUsed: integer("gemini_tokens_used"),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("ai_verification_type_idx").on(table.verificationType),
  index("ai_verification_accurate_idx").on(table.isAccurate),
  index("ai_verification_created_idx").on(table.createdAt)
]);

export const insertAiAccuracyVerificationLogSchema = createInsertSchema(aiAccuracyVerificationLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertAiAccuracyVerificationLog = z.infer<typeof insertAiAccuracyVerificationLogSchema>;
export type AiAccuracyVerificationLog = typeof aiAccuracyVerificationLogs.$inferSelect;

// Precision Ledger - exact cost tracking per user product purchase
export const precisionLedger = pgTable("precision_ledger", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userProductId: varchar("user_product_id").notNull().unique().references(() => userProducts.id, { onDelete: 'cascade' }),
  
  // Purchase details (in cents to avoid floating point)
  purchasePriceCents: integer("purchase_price_cents").notNull(),
  discountCents: integer("discount_cents").default(0),
  taxCents: integer("tax_cents").default(0),
  netPriceCents: integer("net_price_cents").notNull(), // purchase - discount + tax
  
  // Initial quantity (at time of purchase)
  initialQuantity: doublePrecision("initial_quantity").notNull(),
  initialQuantityUnit: varchar("initial_quantity_unit").notNull(), // 'ml', 'g', 'units', 'sheets'
  
  // Computed cost metrics (cents as double precision for sub-penny accuracy)
  costPerUnitCents: doublePrecision("cost_per_unit_cents").notNull(), // netPriceCents / quantity
  costPerServingCents: doublePrecision("cost_per_serving_cents"), // costPerUnit * servingSize
  
  // Current state (updated on each consumption)
  currentQuantity: doublePrecision("current_quantity").notNull(),
  remainingValueCents: doublePrecision("remaining_value_cents").notNull(), // currentQuantity * costPerUnit
  totalConsumed: doublePrecision("total_consumed").default(0),
  totalSpentCents: doublePrecision("total_spent_cents").default(0), // totalConsumed * costPerUnit
  
  // Waste/shrinkage tracking
  shrinkageQuantity: doublePrecision("shrinkage_quantity").default(0), // Product lost to waste
  shrinkageCents: doublePrecision("shrinkage_cents").default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("precision_ledger_user_product_idx").on(table.userProductId)
]);

export const insertPrecisionLedgerSchema = createInsertSchema(precisionLedger).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPrecisionLedger = z.infer<typeof insertPrecisionLedgerSchema>;
export type PrecisionLedger = typeof precisionLedger.$inferSelect;

// Data Quality Quarantine - staging area for scraped/learned data before production
export const dataQualityQuarantine = pgTable("data_quality_quarantine", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Source information
  dataType: varchar("data_type").notNull(), // 'serving_size', 'consumption_rate', 'duration', 'price'
  sourceType: varchar("source_type").notNull(), // 'manufacturer', 'amazon_qa', 'reddit', 'community', 'ai_estimate'
  sourceUrl: text("source_url"),
  sourceCredibilityScore: doublePrecision("source_credibility_score").notNull(), // 0-1
  
  // Target product
  productId: varchar("product_id").references(() => products.id),
  category: varchar("category"),
  brand: varchar("brand"),
  productName: varchar("product_name"),
  
  // The data itself
  rawData: jsonb("raw_data").notNull(),
  extractedValue: doublePrecision("extracted_value"),
  extractedUnit: varchar("extracted_unit"),
  
  // Validation status
  validationStatus: varchar("validation_status").notNull().default('pending'), // 'pending', 'passed', 'failed', 'manual_review'
  validationErrors: jsonb("validation_errors").$type<string[]>(),
  
  // Statistical validation
  categoryMedian: doublePrecision("category_median"),
  categoryStdDev: doublePrecision("category_std_dev"),
  zScore: doublePrecision("z_score"), // How many std devs from median
  isOutlier: boolean("is_outlier").default(false),
  
  // Cross-source validation
  agreeingSourcesCount: integer("agreeing_sources_count").default(0),
  conflictingSourcesCount: integer("conflicting_sources_count").default(0),
  
  // Promotion to production
  promotedAt: timestamp("promoted_at"),
  promotedToTable: varchar("promoted_to_table"), // Which table received the data
  promotedRecordId: varchar("promoted_record_id"),
  
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("data_quarantine_status_idx").on(table.validationStatus),
  index("data_quarantine_type_idx").on(table.dataType),
  index("data_quarantine_source_idx").on(table.sourceType),
  index("data_quarantine_product_idx").on(table.productId)
]);

export const insertDataQualityQuarantineSchema = createInsertSchema(dataQualityQuarantine).omit({
  id: true,
  createdAt: true,
});

export type InsertDataQualityQuarantine = z.infer<typeof insertDataQualityQuarantineSchema>;
export type DataQualityQuarantine = typeof dataQualityQuarantine.$inferSelect;

// =========================================================
// CONSUMPTION INTELLIGENCE CACHE
// Knowledge graph cache for learned consumption patterns
// =========================================================

export const consumptionIntelligenceCache = pgTable("consumption_intelligence_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Product identification
  productId: varchar("product_id").references(() => products.id, { onDelete: 'cascade' }),
  category: varchar("category").notNull(),
  brand: varchar("brand"),
  normalizedKey: varchar("normalized_key").notNull().unique(), // category:brand for lookup
  
  // Learned consumption parameters
  learnedServingSize: doublePrecision("learned_serving_size"),
  learnedServingSizeUnit: varchar("learned_serving_size_unit"), // ml, g, units
  learnedServingsPerDay: doublePrecision("learned_servings_per_day"),
  learnedDurationDays: doublePrecision("learned_duration_days"),
  
  // Statistical confidence metrics
  sampleCount: integer("sample_count").notNull().default(0),
  confidenceScore: doublePrecision("confidence_score").notNull().default(0.5), // 0-1
  accuracyScore: doublePrecision("accuracy_score"), // Historical accuracy of this cached intelligence
  
  // Variance tracking for anomaly detection
  servingSizeStdDev: doublePrecision("serving_size_std_dev"),
  servingsPerDayStdDev: doublePrecision("servings_per_day_std_dev"),
  durationStdDev: doublePrecision("duration_std_dev"),
  
  // Cost intelligence (in cents)
  avgPurchasePriceCents: integer("avg_purchase_price_cents"),
  avgCostPerServingMilliCents: integer("avg_cost_per_serving_milli_cents"),
  
  // Source tracking (for tiered inference)
  primarySource: varchar("primary_source").notNull(), // 'manufacturer', 'nih_dsld', 'community', 'ai_estimate'
  sourceCredibility: doublePrecision("source_credibility").notNull().default(0.5), // 0-1
  
  // Cache management
  hitCount: integer("hit_count").notNull().default(0),
  lastHitAt: timestamp("last_hit_at"),
  isStale: boolean("is_stale").notNull().default(false),
  staleSince: timestamp("stale_since"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("cic_product_idx").on(table.productId),
  index("cic_category_idx").on(table.category),
  index("cic_normalized_key_idx").on(table.normalizedKey),
  index("cic_confidence_idx").on(table.confidenceScore),
  index("cic_stale_idx").on(table.isStale)
]);

export const insertConsumptionIntelligenceCacheSchema = createInsertSchema(consumptionIntelligenceCache).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertConsumptionIntelligenceCache = z.infer<typeof insertConsumptionIntelligenceCacheSchema>;
export type ConsumptionIntelligenceCache = typeof consumptionIntelligenceCache.$inferSelect;
