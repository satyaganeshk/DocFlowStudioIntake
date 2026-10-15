import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Autocomplete, TextField, Typography } from '@mui/material';
import { ALL_STATES } from '../../models/statesAndInitials';

type ClassificationExclusionsDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Currently excluded state/province abbreviations for the document being edited. */
  values: string[];
  /** Shown in the dialog title for context, e.g. the document name. */
  documentName?: string;
  /** 'US' offers state options, 'CA' offers Canadian province options. */
  country: 'US' | 'CA';
  onSubmit: (values: string[]) => void;
};

// Non-geographic entries in ALL_STATES that aren't real jurisdictions to exclude.
const NON_GEOGRAPHIC_ABBREVIATIONS = new Set(['PG', 'US-UF']);

const ClassificationExclusionsDialog: React.FC<ClassificationExclusionsDialogProps> = ({ open, onClose, values, documentName, country, onSubmit }) => {
  const [selected, setSelected] = useState<string[]>(values);

  useEffect(() => {
    if (open) setSelected(values);
  }, [open, values]);

  const options = ALL_STATES.filter((state) => state.country === country && !NON_GEOGRAPHIC_ABBREVIATIONS.has(state.abbreviation)).map((state) => state.abbreviation);

  const handleSubmit = () => {
    onSubmit(selected);
    onClose();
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
          maxHeight: '80vh',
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
        Classification Exclusions{documentName ? ` -- ${documentName}` : ''}
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, backgroundColor: '#fafafa' }}>
        <Typography sx={{ mb: 1, fontWeight: 500 }}>{country === 'US' ? 'Excluded States' : 'Excluded Provinces'}</Typography>
        <Autocomplete multiple options={options} value={selected} onChange={(_event, newValue) => setSelected(newValue)} renderInput={(params) => <TextField {...params} placeholder="Select states/provinces to exclude…" size="small" />} />
        <Typography sx={{ mt: 2, fontSize: '0.75rem', color: 'text.secondary' }}>An excluded state or province defers to a state-specific classification if one exists for it; if none exists, documents from that jurisdiction simply won't classify against this document type.</Typography>
      </DialogContent>

      <DialogActions sx={{ p: 3, backgroundColor: '#f8f9fa', gap: 2 }}>
        <Button variant="outlined" onClick={onClose} sx={{ borderRadius: '6px' }}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSubmit}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ClassificationExclusionsDialog;
