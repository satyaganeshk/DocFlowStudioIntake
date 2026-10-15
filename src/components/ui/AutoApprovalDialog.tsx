import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, IconButton, Typography, Box, Tooltip, Paper, Select, MenuItem, FormControl, Checkbox, FormControlLabel, Autocomplete } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { DocumentTypesModel } from '../../models/DocumentTypesModel';
import { sanitizeAutoApprovalStrings, getAutoApprovalStrings } from '../../utils/autoApprovalHelper';
import { ALL_STATES } from '../../models/statesAndInitials';
import { updateDocumentType } from '../../functions/documentFunctions/updateDocumentType';
import { useSnackbar } from './SnackbarProvider';

const SNACKBAR_DUPLICATE_VALUE = 'This value is already in the list — Checklist Slot Match entries must be unique.';
const SNACKBAR_EMPTY_VALUE = 'Checklist Slot Match values can’t be empty — fill it in or remove the row.';
const SNACKBAR_AUTO_APPROVAL_STRING_REQUIRED = 'Checklist Slot Match is required when Enable Auto-Approval is turned on.';
const SNACKBAR_AUTO_APPROVE_BLOCKS_TRANSACTION = 'A document with Enable Auto-Approval set to Yes cannot be a Transaction document. Set Enable Auto-Approval to No first, then enable Transaction.';

const normalize = (value: string) => value.trim().toLowerCase();

// Non-geographic entries in ALL_STATES that aren't real jurisdictions to exclude.
const NON_GEOGRAPHIC_ABBREVIATIONS = new Set(['PG', 'US-UF']);
// One flat US+CA list, alphabetical by name — unlike ClassificationExclusionsDialog (SDAI-2654),
// which scopes to a single country's own document list.
const STATE_EXCLUSION_OPTIONS = ALL_STATES.filter((state) => !NON_GEOGRAPHIC_ABBREVIATIONS.has(state.abbreviation))
  .slice()
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((state) => state.abbreviation);

type AutoApprovalDialogProps = {
  open: boolean;
  onClose: () => void;
  document: DocumentTypesModel | null;
  /** Whether the current user may edit these settings — read-only, no Save, when false. */
  canEdit: boolean;
  onSaved: () => void;
};

// Auto-Approval settings popup (SDAI-2643): collapses what used to be an inline Select + Checklist
// Slot Match button + toggled-by tooltip in the table cell into one popup, opened by clicking the
// cell's Yes/No text. Slot Match's own row-editor behavior is relocated here unchanged from
// AutoApprovalStringsDialogBox — this story only relocates it, not redesigns it. Unlike Slot Match
// and this popup's other two fields, `document` (and therefore `autoApprovalToggledBy`) never
// changes while the popup is open, since it's read-only display, not an editable field.
const AutoApprovalDialog: React.FC<AutoApprovalDialogProps> = ({ open, onClose, document, canEdit, onSaved }) => {
  const { showSnackbar } = useSnackbar();
  const [isAutoApproval, setIsAutoApproval] = useState(false);
  const [existenceOnly, setExistenceOnly] = useState(false);
  const [slotRows, setSlotRows] = useState<string[]>(['']);
  const [stateExclusions, setStateExclusions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !document) return;
    setIsAutoApproval(document.isAutoApproval || false);
    setExistenceOnly(document.existenceOnly || false);
    const strings = getAutoApprovalStrings(document);
    setSlotRows(strings.length > 0 ? strings : ['']);
    setStateExclusions(document.autoApprovalStateExclusions ?? []);
  }, [open, document]);

  // Every row sharing a non-empty, case/whitespace-insensitive value with another row —
  // both occurrences are flagged so it's clear which entries conflict.
  const duplicateIndices = useMemo(() => {
    const indicesByKey = new Map<string, number[]>();
    slotRows.forEach((value, index) => {
      const key = normalize(value);
      if (!key) return;
      const indices = indicesByKey.get(key) ?? [];
      indices.push(index);
      indicesByKey.set(key, indices);
    });

    const duplicates = new Set<number>();
    indicesByKey.forEach((indices) => {
      if (indices.length > 1) indices.forEach((i) => duplicates.add(i));
    });
    return duplicates;
  }, [slotRows]);

  // Rows that are blank (or whitespace-only) — flagged the same way duplicates are.
  const emptyIndices = useMemo(() => {
    const empties = new Set<number>();
    slotRows.forEach((value, index) => {
      if (!normalize(value)) empties.add(index);
    });
    return empties;
  }, [slotRows]);

  if (!document) return null;

  const handleToggleChange = (nextAuto: boolean) => {
    if (nextAuto && document.isTransactionDocument) {
      showSnackbar(SNACKBAR_AUTO_APPROVE_BLOCKS_TRANSACTION, 'error');
      return;
    }
    setIsAutoApproval(nextAuto);
    // Toggling to No clears the other three fields server-side on save; clearing them
    // client-side too keeps the popup's own display consistent while it's still open.
    if (!nextAuto) {
      setExistenceOnly(false);
      setSlotRows(['']);
      setStateExclusions([]);
    }
  };

  const handleSlotRowChange = (index: number, value: string) => {
    const wasEmpty = !normalize(slotRows[index]);
    const updated = [...slotRows];
    updated[index] = value;
    setSlotRows(updated);

    const key = normalize(value);
    if (!key) {
      if (!wasEmpty) showSnackbar(SNACKBAR_EMPTY_VALUE, 'error');
      return;
    }
    if (updated.some((v, i) => i !== index && normalize(v) === key)) {
      showSnackbar(SNACKBAR_DUPLICATE_VALUE, 'error');
    }
  };

  const addSlotRow = () => setSlotRows((prev) => [...prev, '']);
  const removeSlotRow = (index: number) => setSlotRows((prev) => prev.filter((_, i) => i !== index));

  const hasDuplicates = duplicateIndices.size > 0;
  const hasEmptyRows = emptyIndices.size > 0;
  const sanitizedSlots = sanitizeAutoApprovalStrings(slotRows);
  const isSlotMatchValid = !isAutoApproval || (sanitizedSlots.length > 0 && !hasDuplicates && !hasEmptyRows);

  const handleSave = async () => {
    if (!isSlotMatchValid) {
      if (sanitizedSlots.length === 0) showSnackbar(SNACKBAR_AUTO_APPROVAL_STRING_REQUIRED, 'error');
      return;
    }

    const updateData: DocumentTypesModel = {
      ...document,
      isAutoApproval,
      autoApprovalStrings: isAutoApproval ? sanitizedSlots : [],
      autoApprovalStateExclusions: isAutoApproval ? stateExclusions : [],
      existenceOnly: isAutoApproval ? existenceOnly : false,
    };

    setSaving(true);
    try {
      const response = await updateDocumentType(updateData);
      if (response) {
        showSnackbar('Auto-Approval settings updated successfully', 'success');
        onSaved();
        onClose();
      } else {
        showSnackbar('Failed to update Auto-Approval settings', 'error');
      }
    } catch (error) {
      console.error('Error updating Auto-Approval settings:', error);
      showSnackbar('Failed to update Auto-Approval settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '12px',
          maxHeight: '85vh',
          overflowY: 'auto',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        },
      }}
    >
      <DialogTitle
        sx={{
          fontWeight: 600,
          fontSize: '1.5rem',
          background: `linear-gradient(135deg, var(--primary-dark) 0%, var(--info-light) 100%)`,
          color: 'white',
          borderRadius: '12px 12px 0 0',
          py: 3,
        }}
      >
        Auto-Approval{document.documentName ? ` -- ${document.documentName}` : ''}
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, backgroundColor: '#fafafa', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <Box>
          <Typography sx={{ mb: 1, fontWeight: 500 }}>Enable Auto-Approval</Typography>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <Select value={isAutoApproval ? 'Yes' : 'No'} disabled={!canEdit} onChange={(e) => handleToggleChange(e.target.value === 'Yes')}>
              <MenuItem value="Yes">Yes</MenuItem>
              <MenuItem value="No">No</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {isAutoApproval && document.autoApprovalToggledBy && (
          <Typography variant="body2" color="text.secondary">
            Auto approval toggled by {document.autoApprovalToggledBy.split('@')[0].toUpperCase()}
          </Typography>
        )}

        {isAutoApproval && (
          <FormControlLabel
            control={<Checkbox checked={existenceOnly} disabled={!canEdit} onChange={(e) => setExistenceOnly(e.target.checked)} />}
            label={
              <Box>
                <Typography sx={{ fontWeight: 500 }}>Pass-through document</Typography>
                <Typography variant="caption" color="text.secondary">
                  Some document types only need a copy on file — nothing to sign, nothing to validate. When enabled, auto-approval requires only that a correctly classified document was uploaded to the right checklist slot; signature detection and the 100% validation score are both skipped.
                </Typography>
              </Box>
            }
          />
        )}

        {isAutoApproval && (
          <Paper sx={{ p: 2, border: '1px solid #e9ecef', borderRadius: 2 }}>
            <Typography sx={{ mb: 1, fontWeight: 500 }}>Checklist Slot Match</Typography>
            {slotRows.map((value, index) => {
              const isDuplicate = duplicateIndices.has(index);
              const isEmpty = emptyIndices.has(index);
              return (
                <Box key={index} sx={{ display: 'flex', gap: 1, mb: 1 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder={`Slot Match ${index + 1}`}
                    value={value}
                    disabled={!canEdit}
                    onChange={(e) => handleSlotRowChange(index, e.target.value)}
                    error={isDuplicate || isEmpty}
                    helperText={isDuplicate ? 'Duplicate value' : isEmpty ? 'Required' : ''}
                  />
                  {canEdit && (
                    <Tooltip title="Remove">
                      <IconButton onClick={() => removeSlotRow(index)} sx={{ color: '#dc3545' }}>
                        <RemoveCircleOutlineIcon />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              );
            })}
            {canEdit && (
              <Button onClick={addSlotRow} startIcon={<AddCircleOutlineIcon />} sx={{ textTransform: 'none', fontWeight: 500 }}>
                Add Slot Match
              </Button>
            )}
            {hasDuplicates ? (
              <Typography sx={{ mt: 1.5, fontSize: '0.75rem', color: '#d32f2f' }}>Duplicate values are not allowed — remove or edit the highlighted entries.</Typography>
            ) : hasEmptyRows ? (
              <Typography sx={{ mt: 1.5, fontSize: '0.75rem', color: '#d32f2f' }}>Empty entries are not allowed — fill them in or remove the row.</Typography>
            ) : (
              sanitizedSlots.length === 0 && <Typography sx={{ mt: 1.5, fontSize: '0.75rem', color: '#d32f2f' }}>At least one non-empty value is required.</Typography>
            )}
          </Paper>
        )}

        {isAutoApproval && (
          <Box>
            <Typography sx={{ mb: 1, fontWeight: 500 }}>State Exclusions</Typography>
            <Autocomplete
              multiple
              disabled={!canEdit}
              options={STATE_EXCLUSION_OPTIONS}
              value={stateExclusions}
              onChange={(_event, newValue) => setStateExclusions(newValue)}
              renderInput={(params) => <TextField {...params} placeholder="Select states/provinces to exclude…" size="small" />}
            />
            <Typography sx={{ mt: 1, fontSize: '0.75rem', color: 'text.secondary' }}>A document from an excluded state or province will never auto-approve, regardless of score or signature checks.</Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3, backgroundColor: '#f8f9fa', gap: 2 }}>
        <Button variant="outlined" onClick={onClose} sx={{ borderRadius: '6px' }}>
          {canEdit ? 'Cancel' : 'Close'}
        </Button>
        {canEdit && (
          <Button variant="contained" onClick={handleSave} disabled={!isSlotMatchValid || saving}>
            Save
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default AutoApprovalDialog;
