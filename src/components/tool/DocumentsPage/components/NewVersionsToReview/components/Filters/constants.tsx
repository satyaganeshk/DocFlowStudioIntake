export interface NewVersionsFiltersValue {
  documentName: string;
  detectedFrom: string | null;
  detectedTo: string | null;
  versionChanges: string[];
}

export const EMPTY_NEW_VERSIONS_FILTERS: NewVersionsFiltersValue = {
  documentName: '',
  detectedFrom: null,
  detectedTo: null,
  versionChanges: [],
};

export const activeFilterCount = (filters: NewVersionsFiltersValue) => {
  let count = 0;
  if (filters.documentName) count++;
  if (filters.detectedFrom || filters.detectedTo) count++;
  if (filters.versionChanges.length > 0) count++;
  return count;
};
