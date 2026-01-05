import { STORAGE_KEYS } from './constants';
import { getString, setString, removeItem } from './local-storage';

/**
 * Gets or creates a unique user ID stored in localStorage.
 * This ID persists across sessions and is used to associate conversations with users.
 * No server-side authentication is required.
 *
 * @returns User ID string (UUID v4), or empty string if running on server
 */
export function getUserId(): string {
  // Try to get existing user ID from localStorage
  let userId = getString(STORAGE_KEYS.USER_ID);

  if (!userId) {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') {
      return '';
    }

    // Generate new UUID v4 using native crypto API
    userId = crypto.randomUUID();
    setString(STORAGE_KEYS.USER_ID, userId);
  }

  return userId;
}

/**
 * Clears the user ID from localStorage.
 * This will cause a new ID to be generated on next getUserId() call.
 * Useful for testing or if user wants to reset their identity.
 */
export function clearUserId(): void {
  removeItem(STORAGE_KEYS.USER_ID);
}
