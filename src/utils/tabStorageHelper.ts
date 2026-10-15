/**
 * Tab Storage Helper
 *
 * Provides tab-specific storage isolation to prevent data conflicts
 * when multiple documents are tested simultaneously in different tabs.
 */

/**
 * Generates a cryptographically strong UUID v4
 * Fallback to a more robust timestamp-based ID if crypto API is not available
 */
const generateUniqueId = (): string => {
  // Try to use crypto API for better randomness
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  // Fallback: Use performance.now() for sub-millisecond precision + multiple random values
  const timestamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const random1 = Math.random().toString(36).substring(2, 15);
  const random2 = Math.random().toString(36).substring(2, 15);
  const random3 = Math.random().toString(36).substring(2, 15);

  return `tab-${timestamp}-${random1}-${random2}-${random3}`;
};

/**
 * Generates or retrieves a unique identifier for the current tab/window
 * This ID is stored in sessionStorage, making it unique per tab
 * Uses collision detection to ensure uniqueness across all open tabs
 */
export const getTabId = (): string => {
  const TAB_ID_KEY = 'tab-unique-id';
  const ACTIVE_TABS_KEY = 'active-tabs-registry';

  // Check if tab already has an ID in sessionStorage
  let tabId = sessionStorage.getItem(TAB_ID_KEY);

  if (!tabId) {
    // Generate a new unique ID for this tab with collision detection
    let attempts = 0;
    const maxAttempts = 10;

    do {
      tabId = generateUniqueId();
      attempts++;

      // Check for collision in localStorage registry
      try {
        const activeTabsJson = localStorage.getItem(ACTIVE_TABS_KEY);
        const activeTabs: { [key: string]: number } = activeTabsJson ? JSON.parse(activeTabsJson) : {};

        // If this ID doesn't exist in active tabs, we can use it
        if (!activeTabs[tabId]) {
          // Register this tab
          activeTabs[tabId] = Date.now();
          localStorage.setItem(ACTIVE_TABS_KEY, JSON.stringify(activeTabs));
          sessionStorage.setItem(TAB_ID_KEY, tabId);
          break;
        }

        // Collision detected, try again
        tabId = null;
      } catch (error) {
        console.warn('Failed to check/register tab ID, using generated ID anyway', error);
        sessionStorage.setItem(TAB_ID_KEY, tabId!);
        break;
      }
    } while (!tabId && attempts < maxAttempts);

    if (!tabId) {
      // Ultimate fallback if all attempts failed
      tabId = generateUniqueId();
      sessionStorage.setItem(TAB_ID_KEY, tabId);
      console.warn('Tab ID generated without collision check after max attempts');
    }
  } else {
    // Update the timestamp for this tab to show it's still active
    try {
      const activeTabsJson = localStorage.getItem(ACTIVE_TABS_KEY);
      const activeTabs: { [key: string]: number } = activeTabsJson ? JSON.parse(activeTabsJson) : {};
      activeTabs[tabId] = Date.now();
      localStorage.setItem(ACTIVE_TABS_KEY, JSON.stringify(activeTabs));
    } catch (error) {
      console.warn('Failed to update tab registry', error);
    }
  }

  return tabId;
};

/**
 * Generates a storage key that's unique to the current tab
 * This prevents localStorage conflicts between multiple tabs
 */
export const getTabSpecificStorageKey = (baseKey: string): string => {
  const tabId = getTabId();
  return `${baseKey}-${tabId}`;
};

/**
 * Get the current tab ID (readonly)
 */
export const getCurrentTabId = (): string => {
  return sessionStorage.getItem('tab-unique-id') || 'unknown';
};

/**
 * Unregister the current tab from the active tabs registry
 * Should be called when the tab is being closed or navigating away
 */
export const unregisterCurrentTab = (): void => {
  const TAB_ID_KEY = 'tab-unique-id';
  const ACTIVE_TABS_KEY = 'active-tabs-registry';

  try {
    const tabId = sessionStorage.getItem(TAB_ID_KEY);
    if (tabId) {
      const activeTabsJson = localStorage.getItem(ACTIVE_TABS_KEY);
      if (activeTabsJson) {
        const activeTabs: { [key: string]: number } = JSON.parse(activeTabsJson);
        delete activeTabs[tabId];
        localStorage.setItem(ACTIVE_TABS_KEY, JSON.stringify(activeTabs));
        console.log(`Unregistered tab: ${tabId}`);
      }
    }
  } catch (error) {
    console.warn('Failed to unregister tab', error);
  }
};

/**
 * Get all active tabs information for debugging
 */
export const getActiveTabsInfo = (): { tabId: string; lastActive: Date; isCurrentTab: boolean }[] => {
  const ACTIVE_TABS_KEY = 'active-tabs-registry';
  const currentTabId = getCurrentTabId();

  try {
    const activeTabsJson = localStorage.getItem(ACTIVE_TABS_KEY);
    if (activeTabsJson) {
      const activeTabs: { [key: string]: number } = JSON.parse(activeTabsJson);
      return Object.entries(activeTabs).map(([tabId, timestamp]) => ({
        tabId,
        lastActive: new Date(timestamp),
        isCurrentTab: tabId === currentTabId,
      }));
    }
  } catch (error) {
    console.error('Failed to get active tabs info', error);
  }

  return [];
};

/**
 * Initialize tab tracking - call this when the app starts
 * Sets up event listeners for tab lifecycle management
 */
export const initializeTabTracking = (): void => {
  // Ensure tab is registered
  getTabId();

  // Setup beforeunload listener to unregister tab
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => {
      unregisterCurrentTab();
    });

    // Also setup visibility change listener to update last active timestamp
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        // Tab became visible, update timestamp
        getTabId();
      }
    });

    // Periodically update timestamp to show tab is still active
    setInterval(() => {
      if (!document.hidden) {
        getTabId();
      }
    }, 30000); // Update every 30 seconds
  }
};

/**
 * Helper functions for tab-specific localStorage operations
 * These wrap the standard localStorage API with automatic tab-specific keys
 */
export const TabLocalStorage = {
  /**
   * Set an item in localStorage with tab-specific key
   */
  setItem: (baseKey: string, value: string): void => {
    const key = getTabSpecificStorageKey(baseKey);
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.error(`Failed to set tab-specific item: ${baseKey}`, error);
    }
  },

  /**
   * Get an item from localStorage with tab-specific key
   */
  getItem: (baseKey: string): string | null => {
    const key = getTabSpecificStorageKey(baseKey);
    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.error(`Failed to get tab-specific item: ${baseKey}`, error);
      return null;
    }
  },

  /**
   * Remove an item from localStorage with tab-specific key
   */
  removeItem: (baseKey: string): void => {
    const key = getTabSpecificStorageKey(baseKey);
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Failed to remove tab-specific item: ${baseKey}`, error);
    }
  },

  /**
   * Set a JSON object in localStorage with tab-specific key
   */
  setObject: <T>(baseKey: string, value: T): void => {
    try {
      const json = JSON.stringify(value);
      TabLocalStorage.setItem(baseKey, json);
    } catch (error) {
      console.error(`Failed to serialize object for: ${baseKey}`, error);
    }
  },

  /**
   * Get a JSON object from localStorage with tab-specific key
   */
  getObject: <T>(baseKey: string, defaultValue?: T): T | null => {
    try {
      const json = TabLocalStorage.getItem(baseKey);
      if (!json) return defaultValue || null;
      return JSON.parse(json) as T;
    } catch (error) {
      console.error(`Failed to parse object for: ${baseKey}`, error);
      return defaultValue || null;
    }
  },

  /**
   * Check if a tab-specific key exists
   */
  hasItem: (baseKey: string): boolean => {
    return TabLocalStorage.getItem(baseKey) !== null;
  },

  /**
   * Clear all tab-specific items for a given base key
   * This removes storage for all tabs, not just orphaned ones
   */
  clearAllForKey: (baseKey: string): number => {
    const keysToRemove: string[] = [];

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(`${baseKey}-`)) {
          keysToRemove.push(key);
        }
      }

      keysToRemove.forEach((key) => {
        try {
          localStorage.removeItem(key);
          console.log(`Cleared tab-specific storage: ${key}`);
        } catch (error) {
          console.warn(`Failed to remove key: ${key}`, error);
        }
      });
    } catch (error) {
      console.error('Error clearing tab-specific storage:', error);
    }

    return keysToRemove.length;
  },
};

/**
 * Clear ALL tab-specific storage entries on logout
 * This removes all document-app-storage and tab-document-storage keys from all tabs
 */
export const clearAllTabStorageOnLogout = (): void => {
  const ACTIVE_TABS_KEY = 'active-tabs-registry';

  try {
    // Clear all tab-document-storage keys
    TabLocalStorage.clearAllForKey('tab-document-storage');

    // Clear old document-app-storage keys (for backward compatibility)
    TabLocalStorage.clearAllForKey('document-app-storage');

    // Clear the active tabs registry
    localStorage.removeItem(ACTIVE_TABS_KEY);

    console.log('All tab-specific storage cleared on logout');
  } catch (error) {
    console.error('Error clearing all tab storage on logout:', error);
  }
};
