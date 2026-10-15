import React, { useState } from 'react';
import { Dialog, DialogContent, DialogActions, Box, Typography, Chip, Button, Checkbox, FormControlLabel } from '@mui/material';
import GroupIcon from '@mui/icons-material/GroupWork';
import { styles } from './styles';
import { WorkingField } from '../../constants';

interface Props {
  fields: WorkingField[];
  preselectedIds: Set<string>;
  onClose: () => void;
  onConfirm: (selectedIds: Set<string>) => void;
}

const CrossPageGroupDialog: React.FC<Props> = ({ fields, preselectedIds, onClose, onConfirm }) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(preselectedIds));
  const selectableFields = fields.filter((field) => field.kind !== 'removed' && field.kind !== 'missing');
  const pageNumbers = Array.from(new Set(selectableFields.map((field) => field.pageNumber))).sort((a, b) => a - b);

  const toggle = (localId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(localId)) next.delete(localId);
      else next.add(localId);
      return next;
    });
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: styles.paper } }}>
      <Box sx={styles.header}>
        <Chip label="GROUP ACROSS PAGES" size="small" sx={styles.eyebrowChip} />
        <Typography variant="h6" fontWeight={700}>
          Pick fields to group
        </Typography>
      </Box>
      <DialogContent sx={styles.content}>
        <Typography variant="body2" color="text.secondary" sx={styles.description}>
          Every field selected below — on any page — will be linked into one "one of these fields" group.
        </Typography>
        {pageNumbers.map((pageNumber) => (
          <Box key={pageNumber} sx={styles.pageSection}>
            <Typography sx={styles.pageSectionTitle}>Page {pageNumber}</Typography>
            {selectableFields
              .filter((field) => field.pageNumber === pageNumber)
              .map((field) => (
                <FormControlLabel
                  key={field.localId}
                  sx={styles.fieldOption}
                  control={<Checkbox size="small" checked={selectedIds.has(field.localId)} onChange={() => toggle(field.localId)} />}
                  label={
                    <Box>
                      <Typography variant="body2">{field.fieldName || '(unnamed field)'}</Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Type: {field.dataType || 'N/A'} | Field Type: {field.fieldType || 'N/A'}
                      </Typography>
                      {field.validationRule && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {field.validationRule}
                        </Typography>
                      )}
                    </Box>
                  }
                />
              ))}
          </Box>
        ))}
      </DialogContent>
      <DialogActions sx={styles.actionBar}>
        <Button onClick={onClose} sx={styles.cancelButton}>
          Cancel
        </Button>
        <Button variant="contained" startIcon={<GroupIcon />} onClick={() => onConfirm(selectedIds)} disabled={selectedIds.size < 2} sx={styles.submitButton}>
          Create Group
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CrossPageGroupDialog;
