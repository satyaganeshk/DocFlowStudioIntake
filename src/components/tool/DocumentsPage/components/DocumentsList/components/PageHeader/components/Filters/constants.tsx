export const activeFilterCount = (searchQuery: string, selectedStatus: string, autoApprovedOnly: boolean) => {
  let count = 0;
  if (searchQuery) count++;
  if (selectedStatus) count++;
  if (autoApprovedOnly) count++;
  return count;
};
