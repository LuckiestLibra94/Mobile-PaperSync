// Utility to detect and manage user timezones

/**
 * Get the user's IANA timezone (e.g., "America/New_York", "Asia/Tokyo", "Europe/London")
 * Uses Intl.DateTimeFormat API for accurate timezone detection
 */
export function detectUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (error) {
    console.error('[Timezone] Failed to detect timezone:', error);
    return 'UTC'; // Fallback to UTC
  }
}

/**
 * Update user's timezone on the server
 */
export async function updateUserTimezone(timezone: string): Promise<void> {
  try {
    await fetch('/api/user/timezone', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ timezone }),
    });
  } catch (error) {
    console.error('[Timezone] Failed to update timezone:', error);
  }
}

/**
 * Auto-detect and update user's timezone on app load
 * Should be called once when user logs in or app initializes
 */
export async function initializeUserTimezone(): Promise<void> {
  const timezone = detectUserTimezone();
  await updateUserTimezone(timezone);
}
