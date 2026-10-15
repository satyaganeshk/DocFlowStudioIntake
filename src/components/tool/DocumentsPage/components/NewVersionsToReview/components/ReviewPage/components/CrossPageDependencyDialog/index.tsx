import React, { useState } from 'react';
import { Dialog, DialogContent, DialogActions, Box, Typography, Chip, Button, Checkbox, FormControlLabel } from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import { styles } from './styles';
import { WorkingField } from '../../constants';

interface Props {
  fields: WorkingField[];
  parentField: WorkingField;
  preselectedChildIds: Set<string>;
  onClose: () => void;
  onConfirm: (childIds: Set<string>) => void;
}

const CrossPageDependencyDialog: React.FC<Props> = ({ fields, parentField, preselectedChildIds, onClose, onConfirm }) => {
  const [childIds, setChildIds] = useState<Set<string>>(new Set(preselectedChildIds));
  const selectableFields = fields.filter((field) => field.kind !== 'removed' && field.kind !== 'missing' && field.localId !== parentField.localId);
  const pageNumbers = Array.from(new Set(selectableFields.map((field) => field.pageNumber))).sort((a, b) => a - b);

  const toggleChild = (localId: string) => {
    setChildIds((prev) => {
      const next = new Set(prev);
      if (next.has(localId)) next.delete(localId);
      else next.add(localId);
      return next;
    });
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: styles.paper } }}>
      <Box sx={styles.header}>
        <Chip label="DEPENDENCY ACROSS PAGES" size="small" sx={styles.eyebrowChip} />
        <Typography variant="h6" fontWeight={700}>
          Pick the fields this parent rule controls
        </Typography>
      </Box>
      <DialogContent sx={styles.content}>
        <Typography variant="body2" color="text.secondary" sx={styles.description}>
          Every field picked below is hidden until "{parentField.fieldName || '(unnamed field)'}" is ticked / populated, no matter which page it's on.
        </Typography>
        <Box sx={styles.parentSummary}>
          <Typography variant="subtitle2" fontWeight={700}>
            Parent Rule
          </Typography>
          <Typography variant="caption" display="block">
            {parentField.fieldName || '(unnamed field)'} — Page {parentField.pageNumber}
          </Typography>
          <Typography variant="caption" display="block">
            Type: {parentField.dataType || 'N/A'} | Field Type: {parentField.fieldType || 'N/A'}
          </Typography>
        </Box>
        <Typography sx={styles.sectionTitle}>Dependent fields</Typography>
        {pageNumbers.map((pageNumber) => (
          <Box key={pageNumber}>
            <Typography sx={styles.pageDivider}>Page {pageNumber}</Typography>
            {selectableFields
              .filter((field) => field.pageNumber === pageNumber)
              .map((field) => (
                <FormControlLabel
                  key={field.localId}
                  sx={styles.fieldOption}
                  control={<Checkbox size="small" checked={childIds.has(field.localId)} onChange={() => toggleChild(field.localId)} />}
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
        <Button variant="contained" startIcon={<LinkIcon />} onClick={() => onConfirm(childIds)} disabled={childIds.size === 0} sx={styles.submitButton}>
          Add Dependency
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CrossPageDependencyDialog;
