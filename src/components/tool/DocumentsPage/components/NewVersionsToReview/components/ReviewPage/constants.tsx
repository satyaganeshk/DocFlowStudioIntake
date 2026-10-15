import { DiffKind } from '../ReviewModal/constants';
import { EnrichedVersionUpgradeProposalModel, FieldChangeModel } from '../../../../../../../models/VersionUpgradeProposalModel';
import { HideCondition, ValidationRule, VersionPageModel } from '../../../../../../../models/VersionPageModel';
import { GROUP_COLORS } from '../../../../../../../constants/groupColors';

export type FieldKind = DiffKind | 'existing';

export const draftStorageKey = (pendingVersionUId: string): string => `ai-review-draft-${pendingVersionUId}`;

export const testValidationPreviewStorageKey = (pendingVersionUId: string): string => `ai-review-test-validation-preview-${pendingVersionUId}`;

export interface WorkingField extends FieldChangeModel {
  kind: FieldKind;
  localId: string;
  manualSeq?: number;
  wasMissing?: boolean;
  // Set alongside wasMissing at seed time — the only thing a blank-name revert loses is fieldName
  // itself (every other property, including pageNumber, survives on the field untouched), so this is
  // the one piece a seed-lookup-miss fallback can't reconstruct from field without it.
  originalFieldName?: string;
}

export const REQUIREMENT_OPTIONS = ['red', 'blue', 'green', 'purple', 'orange'];

export const REQUIREMENT_COLOR_VALUE: Record<string, string> = {
  red: 'var(--error-main)',
  blue: 'var(--primary-dark)',
  green: 'var(--success-main)',
  purple: 'purple',
  orange: 'var(--orange-main)',
};

export const REQUIREMENT_TOOLTIP: Record<string, string> = {
  red: 'Must be present in the source document',
  blue: 'Only Needs to be extracted',
  green: 'Requires validation',
  purple: 'Special/Custom requirement',
  orange: 'Compliance Extraction Flag',
};

export const normalizeDataType = (dataType: string | undefined): 'string' | 'boolean' => ((dataType || '').toLowerCase() === 'boolean' ? 'boolean' : 'string');

export const requirementColor = (field: FieldChangeModel): string => (field.fieldType && REQUIREMENT_OPTIONS.includes(field.fieldType) ? field.fieldType : field.mandatory ? 'green' : 'blue');

export const isFieldOnPage = (field: FieldChangeModel, pageNumber?: number): boolean => !!pageNumber && field.pageNumber > 0 && field.pageNumber === pageNumber;

// Changed/added/modified/removed fields (this round's actual proposal) lead; pre-existing,
// unchanged fields are context; missing (deliberately skip-listed, no action needed by default)
// is the lowest priority — lower than even pre-existing.
const sortPriority = (kind: FieldKind): number => (kind === 'missing' ? 2 : kind === 'existing' ? 1 : 0);
export const sortForDisplay = (fields: WorkingField[]): WorkingField[] => [...fields].sort((a, b) => sortPriority(a.kind) - sortPriority(b.kind));

// Only used for a manually-added/duplicated field, created at runtime with no event/persisted data to
// derive an id from — every other row (buildWorkingFields's own seed rows and its pool fallback) uses
// a content-derived id instead, since those must match across a remount and this counter can't
// guarantee that.
let localIdSeq = 0;
export const nextLocalId = (): string => `wf-${++localIdSeq}`;

// Call after restoring a draft from sessionStorage — localIdSeq itself doesn't persist across a
// reload, so without this a fresh counter could reissue a wf-N already in use by a manually-added
// field the restored draft already has.
export const ensureLocalIdSeqAtLeast = (fields: WorkingField[]): void => {
  const maxSeq = fields.reduce((max, field) => {
    const match = /^wf-(\d+)$/.exec(field.localId);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  if (maxSeq > localIdSeq) localIdSeq = maxSeq;
};

export type FieldNameIssue = 'required' | 'digitsOnly';

export const getFieldNameIssue = (fieldName: string): FieldNameIssue | null => {
  const trimmed = fieldName.trim();
  if (!trimmed) return 'required';
  if (/^\d+$/.test(trimmed)) return 'digitsOnly';
  return null;
};

export const fieldNameIssueHelperText = (issue: FieldNameIssue | null): string => {
  if (issue === 'required') return 'Field name is required';
  if (issue === 'digitsOnly') return 'Field name cannot be numbers only; include letters';
  return '';
};

export const deriveFieldData = (fieldName: string): string => {
  const words = fieldName.trim().split(/\s+/);
  if (!words.length || !words[0]) return '';
  return [words[0].toLowerCase(), ...words.slice(1)].join('_');
};

export const toFieldChangeModel = (field: WorkingField): FieldChangeModel => ({
  fieldName: field.fieldName,
  dataType: field.dataType,
  mandatory: field.mandatory,
  comment: field.comment,
  validationRule: field.validationRule,
  fieldType: field.fieldType,
  pageNumber: field.pageNumber,
  trxFieldName: field.trxFieldName,
  trxFieldCode: field.trxFieldCode,
  fieldData: field.fieldData,
  groupId: field.groupId,
  hideCondition: (field.hideCondition || []).filter((condition) => condition.fieldName?.trim()),
});

export const toPersistedField = (field: WorkingField): Record<string, unknown> => ({
  id: field.localId,
  fieldName: field.fieldName,
  dataType: field.dataType,
  validationRule: field.validationRule,
  fieldType: field.fieldType,
  trxFieldName: field.trxFieldName,
  trxFieldCode: field.trxFieldCode,
  fieldData: field.fieldData,
  groupId: field.groupId,
  hideCondition: (field.hideCondition || []).filter((condition) => condition.fieldName?.trim()),
});

export const buildGroupColorMap = (fields: WorkingField[]): Record<string, string> => {
  const map: Record<string, string> = {};
  fields.forEach((field) => {
    if (field.groupId && !(field.groupId in map)) {
      map[field.groupId] = GROUP_COLORS[Object.keys(map).length % GROUP_COLORS.length];
    }
  });
  return map;
};

const promoteIfExisting = (field: WorkingField): FieldKind => (field.kind === 'existing' ? 'modified' : field.kind);

const withoutKind = (source: WorkingField): Partial<WorkingField> => {
  const clone: WorkingField = { ...source };
  delete (clone as Partial<WorkingField>).kind;
  return clone;
};

// Content-based "does this need saving," independent of the reviewer-facing `kind` badge.
export const isFieldDirty = (field: WorkingField, original: WorkingField[] | null): boolean => {
  if (field.kind === 'added' || field.kind === 'removed') return true;
  if (!original) return field.kind !== 'existing';
  const originalField = original.find((candidate) => candidate.localId === field.localId);
  if (!originalField) return true;
  return JSON.stringify(withoutKind(field)) !== JSON.stringify(withoutKind(originalField));
};

// A reinstated field (kind 'added', wasMissing true) is editable like any other added field —
// if its name gets cleared before approve, it must NOT be silently dropped from every bucket
// (added, modified, removed, AND missing at once). Falling back to its original seed — the same
// restoration handleRevertToMissing performs on an explicit click — puts it back in the
// 'missing' bucket instead, so the server's fieldsMissing diff still sees it as still-missing
// rather than inferring a reinstatement that never actually happened.
export const revertBlankReinstatedFields = (fields: WorkingField[], original: WorkingField[] | null): WorkingField[] => {
  const revertedIds = new Set<string>();
  const reverted = fields.map((field) => {
    if (!field.wasMissing || field.fieldName.trim()) return field;
    revertedIds.add(field.localId);
    const seed = original?.find((candidate) => candidate.localId === field.localId);
    // Setting kind alone isn't enough — every consumer of this result also filters on
    // fieldName.trim(), so the blank name (the very thing that triggered this branch) must be
    // restored too, or the row is dropped from every bucket regardless of kind. field.fieldName is
    // already blank at this point, so it can only come from originalFieldName.
    return seed ? { ...seed } : { ...field, kind: 'missing' as const, fieldName: field.originalFieldName || field.fieldName };
  });
  return pruneOrphanedGroups(removeDependencies(reverted, revertedIds), original);
};

export const coerceToBooleanParent = (fields: WorkingField[], localId: string): WorkingField[] =>
  fields.map((field) => (field.localId === localId && field.dataType !== 'boolean' ? { ...field, dataType: 'boolean', kind: promoteIfExisting(field) } : field));

export const selectionSharesGroup = (fields: WorkingField[], selectedIds: Set<string>): boolean => {
  if (selectedIds.size === 0) return false;
  const groupIds = fields.filter((field) => selectedIds.has(field.localId)).map((field) => field.groupId);
  return groupIds.every((groupId) => !!groupId && groupId === groupIds[0]);
};

// 'Validate_One_In_Box' only means something backed by a group — never restore it onto a field whose
// groupId is being cleared, even if that was its own true original rule (only reachable by having
// belonged to a different pre-existing group that's since been broken apart).
const restoreUngroupedField = (field: WorkingField, originalField: WorkingField | undefined): WorkingField => ({
  ...field,
  groupId: '',
  validationRule: originalField && originalField.validationRule !== 'Validate_One_In_Box' ? originalField.validationRule : 'This field must contain a value',
  fieldType: originalField ? originalField.fieldType : field.fieldType,
  kind: promoteIfExisting(field),
});

// A removed or missing field doesn't count toward its group's membership (removed is leaving, and
// missing never persists as real content — neither can be the thing keeping the group meaningful for
// whoever's left) — and it never gets to keep displaying as grouped itself either, regardless of how
// many other members remain.
export const pruneOrphanedGroups = (fields: WorkingField[], original: WorkingField[] | null): WorkingField[] => {
  const isLiveMember = (field: WorkingField): boolean => field.kind !== 'removed' && field.kind !== 'missing';
  const counts = new Map<string, number>();
  fields.forEach((field) => {
    if (field.groupId && isLiveMember(field)) counts.set(field.groupId, (counts.get(field.groupId) || 0) + 1);
  });
  return fields.map((field) => {
    if (!field.groupId) return field;
    const stillGrouped = isLiveMember(field) && (counts.get(field.groupId) || 0) > 1;
    if (stillGrouped) return field;
    return restoreUngroupedField(field, original?.find((candidate) => candidate.localId === field.localId));
  });
};

export const applyGroup = (fields: WorkingField[], selectedIds: Set<string>, original: WorkingField[] | null): WorkingField[] => {
  const groupId = Math.floor(10000000 + Math.random() * 90000000).toString();
  const grouped = fields.map((field) => (selectedIds.has(field.localId) ? { ...field, groupId, validationRule: 'Validate_One_In_Box', fieldType: 'red', kind: promoteIfExisting(field) } : field));
  return pruneOrphanedGroups(grouped, original);
};

export const applyUngroup = (fields: WorkingField[], groupId: string, idsToRemove: Set<string>, original: WorkingField[] | null): WorkingField[] => {
  const ungrouped = fields.map((field) => {
    if (field.groupId !== groupId || !idsToRemove.has(field.localId)) return field;
    return restoreUngroupedField(field, original?.find((candidate) => candidate.localId === field.localId));
  });
  return pruneOrphanedGroups(ungrouped, original);
};

export const applyDependency = (fields: WorkingField[], parentLocalId: string, childIds: Set<string>): WorkingField[] => {
  const parent = fields.find((field) => field.localId === parentLocalId);
  if (!parent) return fields;
  return coerceToBooleanParent(fields, parentLocalId).map((field) => {
    if (field.localId === parentLocalId) return field;
    // One link max — a field already gated by something is left alone, matching the backend's own first-match-only lookup.
    if (childIds.has(field.localId)) return (field.hideCondition || []).length > 0 ? field : { ...field, hideCondition: [{ condition: 'isCheckBoxTicked', fieldName: parent.fieldName, fieldId: parent.localId, restrictToSourcePage: true, sourcePageNumber: parent.pageNumber }], kind: promoteIfExisting(field) };
    return field;
  });
};

// kind only ever promotes, never demotes — this restores the true original kind once an edit nets back to it.
export const reconcileKind = (fields: WorkingField[], original: WorkingField[] | null): WorkingField[] => {
  if (!original) return fields;
  const originalByLocalId = new Map(original.map((field) => [field.localId, field]));
  return fields.map((field) => {
    if (field.kind !== 'modified') return field;
    const originalField = originalByLocalId.get(field.localId);
    if (!originalField) return field;
    return JSON.stringify(withoutKind(field)) === JSON.stringify(withoutKind(originalField)) ? { ...field, kind: originalField.kind } : field;
  });
};

const conditionMatchesParent = (condition: HideCondition, parent: WorkingField, field: WorkingField, fields: WorkingField[]): boolean => {
  // fieldId is stable across a rename; fieldName alone would miss a parent that was renamed after
  // the dependency was created (e.g. reinstated, renamed, then reverted back to its original name).
  if (condition.fieldName !== parent.fieldName && condition.fieldId !== parent.localId) return false;
  if (condition.restrictToSourcePage && typeof condition.sourcePageNumber === 'number') return condition.sourcePageNumber === parent.pageNumber;
  if (condition.fieldId) return condition.fieldId === parent.localId;
  // No fieldId either — only a same-page picker could've created this shape, so prefer the same-page parent.
  if (fields.filter((candidate) => candidate.fieldName === parent.fieldName).length <= 1) return true;
  return parent.pageNumber === field.pageNumber;
};

// Matches the reference editor's "Remove Dependencies": clears the entire hideCondition, and reaches across every page a dependency spans.
export const removeDependencies = (fields: WorkingField[], ids: Set<string>): WorkingField[] => {
  const selectedParents = fields.filter((field) => ids.has(field.localId));
  return fields.map((field) => {
    const hideCondition = field.hideCondition || [];
    if (hideCondition.length === 0) return field;
    const isDependentOnSelectedParent = selectedParents.some((parent) => hideCondition.some((condition) => conditionMatchesParent(condition, parent, field, fields)));
    if (!ids.has(field.localId) && !isDependentOnSelectedParent) return field;
    return { ...field, hideCondition: [], kind: promoteIfExisting(field) };
  });
};

const parsePageFields = (page: VersionPageModel): ValidationRule[] => {
  try {
    return JSON.parse(page.vRJson || '{}')?.fields || [];
  } catch {
    return [];
  }
};

// localId is passed in, not generated here — the caller (buildWorkingFields) already computed it
// with the ordinal-safe, content-derived scheme; generating it here independently would bypass that.
const fieldFromExistingRule = (rule: ValidationRule, pageNumber: number, localId: string): WorkingField => ({
  fieldName: rule.fieldName,
  dataType: normalizeDataType(rule.dataType),
  mandatory: rule.fieldType !== 'blue',
  comment: '',
  validationRule: rule.validationRule || '',
  fieldType: rule.fieldType,
  pageNumber,
  trxFieldName: rule.trxFieldName ?? null,
  trxFieldCode: rule.trxFieldCode || '',
  fieldData: rule.fieldData || '',
  groupId: rule.groupId || '',
  hideCondition: rule.hideCondition || [],
  kind: 'existing',
  localId,
});

export const buildWorkingFields = (pages: VersionPageModel[], event: EnrichedVersionUpgradeProposalModel): WorkingField[] => {
  const pool: { rule: ValidationRule; pageNumber: number }[] = [];
  [...pages]
    .sort((a, b) => a.pageNumber - b.pageNumber)
    .forEach((page) => parsePageFields(page).forEach((rule) => pool.push({ rule, pageNumber: page.pageNumber })));

  // Keyed by fieldName+pageNumber — a repeated name on different pages must not cross-match.
  const changeKey = (fieldName: string, pageNumber: number): string => `${fieldName}::${pageNumber}`;
  const removedByKey = new Map(event.fieldsRemoved.map((change) => [changeKey(change.fieldName, change.pageNumber), change]));
  const modifiedByKey = new Map(event.fieldsModified.map((change) => [changeKey(change.fieldName, change.pageNumber), change]));
  const addedByKey = new Map(event.fieldsAdded.map((change) => [changeKey(change.fieldName, change.pageNumber), change]));
  const consumedKeys = new Set<string>();

  // The API's diffFields can legitimately emit more than one ADDED (or MISSING, or an id-less
  // existing rule) entry for the same (fieldName, pageNumber) — an unattributable duplicate, by
  // design, not a bug (see that function's own comment). A bare content-derived id would collide
  // for these; an ordinal per repeated key makes it unique again while staying purely
  // content/order-derived, so it's still stable across a remount.
  const ordinalFor = (prefix: string) => {
    const seen = new Map<string, number>();
    return (key: string): string => {
      const i = seen.get(key) || 0;
      seen.set(key, i + 1);
      return `${prefix}-${key}${i > 0 ? `#${i}` : ''}`;
    };
  };
  const existingId = ordinalFor('seed-existing');
  const modifiedId = ordinalFor('seed-modified');
  const addedId = ordinalFor('seed-added');
  const missingId = ordinalFor('seed-missing');

  const workingFields: WorkingField[] = pool.map(({ rule, pageNumber }) => {
    const key = changeKey(rule.fieldName, pageNumber);
    // Content-derived, same reasoning as the seed pushes below — a persisted rule should always have
    // its own real id, but if one is somehow missing, this fallback must still be remount-stable.
    const localId = rule.id || existingId(key);

    if (removedByKey.has(key)) {
      consumedKeys.add(key);
      return { ...fieldFromExistingRule(rule, pageNumber, localId), kind: 'removed' };
    }

    const modifiedChange = modifiedByKey.get(key);
    if (modifiedChange) {
      consumedKeys.add(key);
      return {
        ...modifiedChange,
        fieldType: requirementColor(modifiedChange),
        validationRule: modifiedChange.validationRule || rule.validationRule || '',
        trxFieldName: modifiedChange.trxFieldName !== undefined ? modifiedChange.trxFieldName : rule.trxFieldName ?? null,
        trxFieldCode: modifiedChange.trxFieldCode !== undefined ? modifiedChange.trxFieldCode : rule.trxFieldCode || '',
        fieldData: modifiedChange.fieldData !== undefined ? modifiedChange.fieldData : rule.fieldData || '',
        groupId: modifiedChange.groupId !== undefined ? modifiedChange.groupId : rule.groupId || '',
        hideCondition: modifiedChange.hideCondition !== undefined ? modifiedChange.hideCondition : rule.hideCondition || [],
        pageNumber,
        kind: 'modified',
        localId,
      };
    }

    const addedChange = addedByKey.get(key);
    if (addedChange) {
      consumedKeys.add(key);
      return { ...addedChange, pageNumber, kind: 'added', localId };
    }

    return fieldFromExistingRule(rule, pageNumber, localId);
  });

  // Content-derived, not nextLocalId() — these rows have no persisted rule.id to anchor to, and this
  // function reruns on every mount (including an in-app navigate-away-and-back, which doesn't reset
  // localIdSeq — only a true browser reload does). A seed-lookup-by-localId elsewhere (revert-to-
  // missing, blank-name auto-revert, group restoration) only works if rebuilding from the same event
  // data always assigns the same id, which a counter can't guarantee across remounts.
  event.fieldsModified.filter((change) => !consumedKeys.has(changeKey(change.fieldName, change.pageNumber))).forEach((change) => workingFields.push({ ...change, kind: 'modified', localId: modifiedId(changeKey(change.fieldName, change.pageNumber)) }));
  event.fieldsAdded.filter((change) => !consumedKeys.has(changeKey(change.fieldName, change.pageNumber))).forEach((change) => workingFields.push({ ...change, kind: 'added', localId: addedId(changeKey(change.fieldName, change.pageNumber)) }));
  (event.fieldsMissing || []).filter((change) => !consumedKeys.has(changeKey(change.fieldName, change.pageNumber))).forEach((change) => workingFields.push({ ...change, kind: 'missing', localId: missingId(changeKey(change.fieldName, change.pageNumber)), wasMissing: true, originalFieldName: change.fieldName }));

  return workingFields;
};
