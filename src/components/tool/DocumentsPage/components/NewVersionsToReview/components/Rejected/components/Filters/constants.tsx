export interface RejectedFiltersValue {
  documentName: string;
  reason: string;
  rejectedFrom: string | null;
  rejectedTo: string | null;
  versionChanges: string[];
}

export const EMPTY_REJECTED_FILTERS: RejectedFiltersValue = {
  documentName: '',
  reason: '',
  rejectedFrom: null,
  rejectedTo: null,
  versionChanges: [],
};

export const activeFilterCount = (filters: RejectedFiltersValue) => {
  let count = 0;
  if (filters.documentName) count++;
  if (filters.reason) count++;
  if (filters.rejectedFrom || filters.rejectedTo) count++;
  if (filters.versionChanges.length > 0) count++;
  return count;
};
