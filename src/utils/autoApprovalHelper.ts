import { DocumentTypesModel } from '../models/DocumentTypesModel';

/**
 * Trims each entry, drops entries that are empty after trimming, and de-dupes
 * case/whitespace-insensitively (first occurrence wins, its trimmed casing is kept).
 *
 * Used both by the live dialog validation and by the save-time check in
 * DocumentsList so "at least one surviving entry" always means the same thing.
 */
export const sanitizeAutoApprovalStrings = (values: string[]): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of values) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(trimmed);
  }

  return result;
};

/**
 * Reads Checklist Slot Match values off a document, tolerating the legacy
 * single-string shape (`autoApprovalString`) that documents the API hasn't
 * migrated yet may still carry — a previously entered "A, B" splits into two rows.
 */
export const getAutoApprovalStrings = (document: Pick<DocumentTypesModel, 'autoApprovalStrings' | 'autoApprovalString'>): string[] => {
  if (Array.isArray(document.autoApprovalStrings)) {
    return document.autoApprovalStrings;
  }

  if (typeof document.autoApprovalString === 'string' && document.autoApprovalString) {
    return sanitizeAutoApprovalStrings(document.autoApprovalString.split(','));
  }

  return [];
};
