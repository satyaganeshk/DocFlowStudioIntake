export type HistoryEntry = {
  field: string;
  oldValue: string;
  newValue: string;
  changedBy: string;
  changedAt: string;
};

export const FIELD_LABELS: Record<string, string> = {
  isAutoApproval: 'Enable Auto-Approval',
  isTransactionDocument: 'Transaction Doc',
  isComplianceDocument: 'Compliance Doc',
  sla: 'SLA',
  role: 'Role',
  transactionTaskAssigneeRole: 'Txn Assignee',
  complianceTaskAssigneeRole: 'Cmp Assignee',
  priority: 'Priority',
};

const BOOLEAN_VALUE_LABELS: Record<string, { true: string; false: string }> = {
  isAutoApproval: { true: 'Enabled', false: 'Disabled' },
  isTransactionDocument: { true: 'Transaction', false: 'Non-Transaction' },
  isComplianceDocument: { true: 'Compliance', false: 'Non-Compliance' },
};

export const isBooleanField = (field: string): boolean => field in BOOLEAN_VALUE_LABELS;

export const getValueLabel = (field: string, value: string): string => {
  const map = BOOLEAN_VALUE_LABELS[field];
  const resolved = map ? (value === 'true' ? map.true : map.false) : value;
  return resolved.trim() ? resolved : 'N/A';
};

export const getEntryAccent = (entry: HistoryEntry): string => (isBooleanField(entry.field) ? (entry.newValue === 'true' ? '#4CAF50' : '#F44336') : '#2196F3');

export const getOldValueColor = (entry: HistoryEntry): string => (isBooleanField(entry.field) ? (entry.oldValue === 'true' ? '#4CAF50' : '#F44336') : '#9E9E9E');

export const parseHistoryEntries = (history: string[] | undefined): HistoryEntry[] =>
  (history ?? []).reduce<HistoryEntry[]>((acc, raw) => {
    try {
      const parsed = JSON.parse(raw) as HistoryEntry;
      if (parsed?.field) acc.push(parsed);
    } catch {
      /* skip malformed entries */
    }
    return acc;
  }, []);

export const groupEntriesByField = (entries: HistoryEntry[]): Record<string, HistoryEntry[]> =>
  entries.reduce<Record<string, HistoryEntry[]>>((acc, entry) => {
    (acc[entry.field] = acc[entry.field] ?? []).push(entry);
    return acc;
  }, {});
