/**
 * Tab Debug Helper
 *
 * Utility functions to debug tab-specific storage and identify conflicts
 */

import { getActiveTabsInfo, getCurrentTabId } from './tabStorageHelper';

/**
 * Log all active tabs and their information
 */
export const debugLogActiveTabs = (): void => {
  const activeTabs = getActiveTabsInfo();
  const currentTabId = getCurrentTabId();

  console.group('🔍 Active Tabs Debug Info');
  console.log('Current Tab ID:', currentTabId);
  console.log('Total Active Tabs:', activeTabs.length);
  console.table(
    activeTabs.map((tab) => ({
      'Tab ID': tab.tabId.substring(0, 30) + '...',
      'Full Tab ID': tab.tabId,
      'Last Active': tab.lastActive.toLocaleString(),
      'Is Current': tab.isCurrentTab ? '✓' : '',
    }))
  );
  console.groupEnd();
};

/**
 * Get all localStorage keys that are tab-specific
 */
export const getTabSpecificKeys = (): { key: string; tabId: string; baseKey: string }[] => {
  const keys: { key: string; tabId: string; baseKey: string }[] = [];

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.includes('-tab-')) {
      const match = key.match(/^(.+?)-(tab-.+)$/);
      if (match) {
        keys.push({
          key,
          baseKey: match[1],
          tabId: match[2],
        });
      }
    }
  }

  return keys;
};

/**
 * Log all tab-specific localStorage keys
 */
export const debugLogTabStorage = (): void => {
  const keys = getTabSpecificKeys();
  const currentTabId = getCurrentTabId();

  console.group('💾 Tab-Specific Storage Debug');
  console.log('Current Tab ID:', currentTabId);
  console.log('Total Tab-Specific Keys:', keys.length);

  const grouped = keys.reduce(
    (acc, { key, baseKey, tabId }) => {
      if (!acc[baseKey]) {
        acc[baseKey] = [];
      }
      acc[baseKey].push({
        'Storage Key': key,
        'Tab ID': tabId.substring(0, 30) + '...',
        'Full Tab ID': tabId,
        'Is Current Tab': tabId === currentTabId ? '✓' : '',
        'Size (KB)': (localStorage.getItem(key)?.length || 0 / 1024).toFixed(2),
      });
      return acc;
    },
    {} as Record<string, any[]>
  );

  Object.entries(grouped).forEach(([baseKey, items]) => {
    console.groupCollapsed(`Base Key: ${baseKey} (${items.length} tabs)`);
    console.table(items);
    console.groupEnd();
  });

  console.groupEnd();
};

/**
 * Find potential storage conflicts where multiple tabs might be interfering
 */
export const detectStorageConflicts = (): void => {
  const keys = getTabSpecificKeys();
  const activeTabs = getActiveTabsInfo();
  const activeTabIds = new Set(activeTabs.map((t) => t.tabId));

  console.group('⚠️ Storage Conflict Detection');

  // Find orphaned storage (storage for tabs that are no longer active)
  const orphanedKeys = keys.filter((k) => !activeTabIds.has(k.tabId));
  if (orphanedKeys.length > 0) {
    console.info(`Found storage from ${orphanedKeys.length} closed tabs (this is normal - storage persists across refreshes)`);
    console.table(
      orphanedKeys.slice(0, 10).map((k) => ({
        Key: k.key,
        'Tab ID': k.tabId.substring(0, 30) + '...',
      }))
    );
    if (orphanedKeys.length > 10) {
      console.info(`... and ${orphanedKeys.length - 10} more. This storage will be cleaned up on logout.`);
    }
  } else {
    console.log('✓ No storage from closed tabs');
  }

  // Check for duplicate tab IDs (collision detection)
  const tabIdCounts = keys.reduce(
    (acc, { tabId }) => {
      acc[tabId] = (acc[tabId] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const duplicates = Object.entries(tabIdCounts).filter(([_, count]) => count > 1);
  if (duplicates.length > 0) {
    console.error('🚨 COLLISION DETECTED! Multiple storage keys with same tab ID:');
    console.table(
      duplicates.map(([tabId, count]) => ({
        'Tab ID': tabId.substring(0, 30) + '...',
        Count: count,
      }))
    );
  } else {
    console.log('✓ No tab ID collisions detected');
  }

  console.groupEnd();
};

/**
 * Comprehensive debug report - logs everything
 */
export const debugFullReport = (): void => {
  console.group('📊 Full Tab Storage Debug Report');
  debugLogActiveTabs();
  debugLogTabStorage();
  detectStorageConflicts();
  console.groupEnd();
};

// Expose to window for easy console access
if (typeof window !== 'undefined') {
  (window as any).tabDebug = {
    logActiveTabs: debugLogActiveTabs,
    logStorage: debugLogTabStorage,
    detectConflicts: detectStorageConflicts,
    fullReport: debugFullReport,
  };

  console.log('💡 Tab debugging tools available:');
  console.log('  - window.tabDebug.logActiveTabs()');
  console.log('  - window.tabDebug.logStorage()');
  console.log('  - window.tabDebug.detectConflicts()');
  console.log('  - window.tabDebug.fullReport()');
  console.log('');
  console.log('ℹ️  Tab storage persists across page refreshes');
  console.log('   Storage is only cleared on logout for security');
}
