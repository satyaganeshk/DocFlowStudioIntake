import React, { useEffect, useRef, useState } from 'react';
import { TextField } from '@mui/material';
import { getFieldNameIssue, fieldNameIssueHelperText } from '../../../../constants';

const COMMIT_DELAY_MS = 500;

interface Props {
  value: string;
  disabled: boolean;
  placeholder: string;
  onCommit: (value: string) => void;
  sx: Record<string, unknown>;
}

const DebouncedFieldNameInput: React.FC<Props> = ({ value, disabled, placeholder, onCommit, sx }) => {
  const [localValue, setLocalValue] = useState<string>(value);
  const lastCommittedRef = useRef<string>(value);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const localValueRef = useRef<string>(localValue);
  localValueRef.current = localValue;
  const onCommitRef = useRef<(value: string) => void>(onCommit);
  onCommitRef.current = onCommit;

  useEffect(() => {
    if (value !== lastCommittedRef.current) {
      setLocalValue(value);
      lastCommittedRef.current = value;
    }
  }, [value]);

  useEffect(
    () => () => {
      clearTimeout(debounceRef.current);
      if (localValueRef.current !== lastCommittedRef.current) {
        lastCommittedRef.current = localValueRef.current;
        onCommitRef.current(localValueRef.current);
      }
    },
    []
  );

  const commit = (next: string) => {
    clearTimeout(debounceRef.current);
    lastCommittedRef.current = next;
    onCommit(next);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setLocalValue(next);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => commit(next), COMMIT_DELAY_MS);
  };

  const handleBlur = () => {
    if (localValue !== lastCommittedRef.current) commit(localValue);
  };

  const nameIssue = getFieldNameIssue(localValue);

  return (
    <TextField
      value={localValue}
      onChange={handleChange}
      onBlur={handleBlur}
      size="small"
      fullWidth
      placeholder={placeholder}
      disabled={disabled}
      error={nameIssue !== null}
      helperText={fieldNameIssueHelperText(nameIssue)}
      sx={sx}
    />
  );
};

export default DebouncedFieldNameInput;
