import dayjs from 'dayjs';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../models/VersionUpgradeProposalModel';
import { NewVersionsFiltersValue } from './components/Filters/constants';
import { draftStorageKey, WorkingField } from './components/ReviewPage/constants';

export const formatDetectedAt = (value: string) => (value ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');

export const changeCounts = (event: EnrichedVersionUpgradeProposalModel) => {
  const added = event.fieldsAdded.length;
  const modified = event.fieldsModified.length;
  const removed = event.fieldsRemoved.length;
  return { added, modified, removed, total: added + modified + removed };
};

export const effectiveChangeCounts = (event: EnrichedVersionUpgradeProposalModel): { added: number; modified: number; removed: number; isLocalDraft: boolean } => {
  const stored = sessionStorage.getItem(draftStorageKey(event.pendingVersionUId));
  if (stored) {
    try {
      const fields: WorkingField[] = JSON.parse(stored);
      return {
        added: fields.filter((field) => field.kind === 'added').length,
        modified: fields.filter((field) => field.kind === 'modified').length,
        removed: fields.filter((field) => field.kind === 'removed').length,
        isLocalDraft: true,
      };
    } catch {
      // Falls through to server truth below.
    }
  }
  const { added, modified, removed } = changeCounts(event);
  return { added, modified, removed, isLocalDraft: false };
};

export const matchesFilters = (event: EnrichedVersionUpgradeProposalModel, filters: NewVersionsFiltersValue) => {
  if (filters.documentName && !event.documentName.toLowerCase().includes(filters.documentName.toLowerCase())) return false;
  if (filters.detectedFrom && dayjs(event.detectedAt).isBefore(filters.detectedFrom, 'day')) return false;
  if (filters.detectedTo && dayjs(event.detectedAt).isAfter(filters.detectedTo, 'day')) return false;
  if (filters.versionChanges.length > 0 && !filters.versionChanges.includes(`v${event.oldVersionNumber} → v${event.newVersionNumber}`)) return false;
  return true;
};

export const isPendingEvent = (event: EnrichedVersionUpgradeProposalModel) => event.pendingVersionStatus === 'AI-Trained-Pending-Approval';

export type RetrainingStatusDisplay = {
  label: string;
  color: string;
  bgColor: string;
  inProgress?: boolean;
};

export const RETRAINING_STATUS_DISPLAY: Record<string, RetrainingStatusDisplay> = {
  InProgress: { label: 'Retraining', color: 'var(--primary-dark)', bgColor: '#eef2ff', inProgress: true },
  Completed: { label: 'Retraining Completed', color: 'var(--success-main)', bgColor: '#e0f5e9' },
  Failed: { label: 'Retraining Failed', color: 'var(--error-main)', bgColor: '#fde8e8' },
  Skipped: { label: 'Skipped — no sample uploaded', color: 'var(--grey-300)', bgColor: 'var(--grey-100)' },
};

export const getStatusDisplay = (event: EnrichedVersionUpgradeProposalModel): RetrainingStatusDisplay | null => (event.retrainingStatus ? RETRAINING_STATUS_DISPLAY[event.retrainingStatus] : null);

export type View = 'rejected' | 'pending' | 'ready';

export const VIEW_CONTENT: Record<View, { title: string; subtitle: string }> = {
  rejected: {
    title: 'Rejected',
    subtitle: 'AI generated version upgrade proposals declined by a BTA Trainer or Publisher. Retry moves a proposal back to Pending for re-evaluation.',
  },
  pending: {
    title: 'Pending',
    subtitle: 'AI generated version upgrade proposals awaiting BTA Trainer review.',
  },
  ready: {
    title: 'Publish',
    subtitle: 'Approved by a BTA Trainer — publish to make it live, or reject it.',
  },
};

export const VIEW_PATH: Record<View, string> = {
  pending: 'pending',
  ready: 'publish',
  rejected: 'rejected',
};

export const viewFromPath = (path?: string): View => {
  if (path === VIEW_PATH.ready) return 'ready';
  if (path === VIEW_PATH.rejected) return 'rejected';
  return 'pending';
};
