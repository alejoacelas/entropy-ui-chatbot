/**
 * SSR-safe localStorage utilities with typed getters/setters.
 * Handles JSON serialization and provides fallback for server-side rendering.
 */

/**
 * Check if we're running in a browser environment
 */
function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

/**
 * Get an item from localStorage with JSON parsing
 * @param key - The localStorage key
 * @returns The parsed value or null if not found/invalid
 */
export function getItem<T>(key: string): T | null {
  if (!isBrowser()) {
    return null;
  }

  try {
    const item = localStorage.getItem(key);
    if (item === null) {
      return null;
    }
    return JSON.parse(item) as T;
  } catch {
    // If JSON parsing fails, return the raw string value if it's a string type
    const item = localStorage.getItem(key);
    return item as T | null;
  }
}

/**
 * Get a string item from localStorage without JSON parsing
 * @param key - The localStorage key
 * @returns The string value or null if not found
 */
export function getString(key: string): string | null {
  if (!isBrowser()) {
    return null;
  }
  return localStorage.getItem(key);
}

/**
 * Set an item in localStorage with JSON serialization
 * @param key - The localStorage key
 * @param value - The value to store (will be JSON stringified)
 */
export function setItem<T>(key: string, value: T): void {
  if (!isBrowser()) {
    return;
  }

  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error saving to localStorage (key: ${key}):`, error);
  }
}

/**
 * Set a string item in localStorage without JSON serialization
 * @param key - The localStorage key
 * @param value - The string value to store
 */
export function setString(key: string, value: string): void {
  if (!isBrowser()) {
    return;
  }

  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.error(`Error saving to localStorage (key: ${key}):`, error);
  }
}

/**
 * Remove an item from localStorage
 * @param key - The localStorage key to remove
 */
export function removeItem(key: string): void {
  if (!isBrowser()) {
    return;
  }

  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing from localStorage (key: ${key}):`, error);
  }
}

/**
 * Check if an item exists in localStorage
 * @param key - The localStorage key to check
 * @returns true if the item exists
 */
export function hasItem(key: string): boolean {
  if (!isBrowser()) {
    return false;
  }
  return localStorage.getItem(key) !== null;
}
