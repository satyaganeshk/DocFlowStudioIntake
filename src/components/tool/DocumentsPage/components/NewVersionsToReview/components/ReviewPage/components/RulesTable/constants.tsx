const MULTI_DATA_ROLE_OPTIONS = ['seller', 'buyer'];
const MULTI_DATA_COUNT_LIMIT = 4;

export const multiDataFieldOptions = (): string[] =>
  Array.from({ length: MULTI_DATA_COUNT_LIMIT }, (_, i) => i + 1).flatMap((count) => MULTI_DATA_ROLE_OPTIONS.map((role) => `${role}_${count}`));

export const DATA_TYPE_OPTIONS: { value: 'string' | 'boolean'; label: string }[] = [
  { value: 'string', label: 'String' },
  { value: 'boolean', label: 'Boolean' },
];

export const CHECKBOX_CONDITION = 'isCheckBoxTicked';
export const MULTI_DATA_CONDITION = 'isMultipleDataPresent';

export const HIDE_CONDITION_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: CHECKBOX_CONDITION, label: 'Is Checkbox Ticked' },
  { value: MULTI_DATA_CONDITION, label: 'Is Multiple Data Present' },
];
