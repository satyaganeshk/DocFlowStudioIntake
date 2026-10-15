import dayjs from 'dayjs';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../models/VersionUpgradeProposalModel';
import { RejectedFiltersValue } from './components/Filters/constants';

export const formatRejectedOn = (value: string) => (value ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

export const matchesFilters = (event: EnrichedVersionUpgradeProposalModel, filters: RejectedFiltersValue) => {
  if (filters.documentName && !event.documentName.toLowerCase().includes(filters.documentName.toLowerCase())) return false;
  if (filters.reason && !event.rejectionComment.toLowerCase().includes(filters.reason.toLowerCase())) return false;
  if (filters.rejectedFrom && dayjs(event.rejectedOn).isBefore(filters.rejectedFrom, 'day')) return false;
  if (filters.rejectedTo && dayjs(event.rejectedOn).isAfter(filters.rejectedTo, 'day')) return false;
  if (filters.versionChanges.length > 0 && !filters.versionChanges.includes(`v${event.oldVersionNumber} → v${event.newVersionNumber}`)) return false;
  return true;
};
