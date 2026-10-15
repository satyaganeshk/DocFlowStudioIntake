import { FieldChangeModel } from '../../../../../../../models/VersionUpgradeProposalModel';

export type DiffKind = 'added' | 'modified' | 'removed' | 'restored' | 'missing';

export const DIFF_TAG_LABEL: Record<DiffKind, string> = {
  added: 'ADDED',
  modified: 'MODIFIED',
  removed: 'REMOVED',
  restored: 'RESTORED',
  missing: 'MISSING',
};

export const DIFF_TAG_COLOR: Record<DiffKind, { bg: string; color: string }> = {
  added: { bg: '#dcfce7', color: '#166534' },
  modified: { bg: '#dbeafe', color: '#1e40af' },
  removed: { bg: '#fee2e2', color: '#991b1b' },
  restored: { bg: '#fef3c7', color: '#92400e' },
  missing: { bg: '#f3e8ff', color: '#6b21a8' },
};

export const describeRule = (field: FieldChangeModel): string => {
  if (!field.mandatory) return 'Optional – no rule';
  if (field.dataType?.toLowerCase() === 'boolean') return 'Checkbox must be checked';
  return 'Must contain a value';
};
