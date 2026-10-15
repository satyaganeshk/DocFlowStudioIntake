export interface DocumentsFilters {
  searchQuery: string;
  selectedStatus: string;
  autoApprovedOnly: boolean;
}

export interface DocumentsFiltersControl {
  value: DocumentsFilters;
  onApply: (next: DocumentsFilters) => void;
  onClear: () => void;
}

export interface DocumentsSyncState {
  selectedCount: number;
  syncing: boolean;
  onSync: () => void;
}
