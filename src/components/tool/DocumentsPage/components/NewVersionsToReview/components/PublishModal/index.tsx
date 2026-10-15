import React, { useState } from 'react';
import { Dialog, DialogContent, DialogActions, Box, Typography, Chip, Button, TextField, CircularProgress, FormControlLabel, Switch } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import { styles } from './styles';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../models/VersionUpgradeProposalModel';

export interface PublishOverrides {
  versionName: string;
  validFrom: string;
  validTo: string;
  isDocumentVersionStretched: boolean;
}

interface Props {
  event: EnrichedVersionUpgradeProposalModel;
  onClose: () => void;
  onConfirm: (overrides: PublishOverrides) => Promise<void>;
}

const PublishModal: React.FC<Props> = ({ event, onClose, onConfirm }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [versionName, setVersionName] = useState<string>(event.versionName || '');
  const [validFrom, setValidFrom] = useState<string>(dayjs().toISOString());
  const [validTo, setValidTo] = useState<string>(event.validTo || '');
  const [isStretched, setIsStretched] = useState<boolean>(event.isDocumentVersionStretched);

  const handleConfirm = async () => {
    setSubmitting(true);
    await onConfirm({
      versionName: versionName.trim(),
      validFrom,
      validTo,
      isDocumentVersionStretched: isStretched,
    });
    setSubmitting(false);
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: styles.paper } }}>
      <Box sx={styles.header}>
        <Chip label="PUBLISH VERSION" size="small" sx={styles.eyebrowChip} />
        <Typography variant="h6" fontWeight={700}>
          {event.documentName}
        </Typography>
        <Typography variant="body2" sx={styles.documentName}>
          <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
            v{event.oldVersionNumber} → v{event.newVersionNumber}
          </Box>
          <Box component="span" sx={{ color: 'text.secondary' }}> — publish this version</Box>
        </Typography>
      </Box>

      <DialogContent sx={styles.content}>
        <Typography variant="body2" color="text.secondary" sx={styles.description}>
          Are you sure you want to publish this version? This sets it to Published in the Intake Tool and creates a pending sync item to sync it to Doc AI.
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={styles.description}>
          Version is read from the uploaded document detected for this proposal. Valid From defaults to today, Document is Stretched carries over from the previous version, and Valid Till starts blank. Change any of them if the published version needs to differ.
        </Typography>
        <Box sx={styles.fieldsStack}>
          <TextField label="Version" value={versionName} onChange={(e) => setVersionName(e.target.value)} fullWidth size="small" />
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Box sx={styles.dateRow}>
              <DatePicker label="Valid From" value={validFrom ? dayjs(validFrom) : null} onChange={(newValue) => setValidFrom(newValue?.toISOString() || '')} slotProps={{ textField: { fullWidth: true, size: 'small' } }} />
              <DatePicker label="Valid Till" value={validTo ? dayjs(validTo) : null} onChange={(newValue) => setValidTo(newValue?.toISOString() || '')} slotProps={{ textField: { fullWidth: true, size: 'small' } }} />
            </Box>
          </LocalizationProvider>
          <FormControlLabel control={<Switch checked={isStretched} onChange={(e) => setIsStretched(e.target.checked)} />} label="Document is Stretched" />
        </Box>
      </DialogContent>

      <DialogActions sx={styles.actionBar}>
        <Button onClick={onClose} disabled={submitting} sx={styles.cancelButton}>
          Cancel
        </Button>
        <Button variant="contained" startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <CheckIcon />} onClick={handleConfirm} disabled={submitting} sx={styles.submitButton}>
          {submitting ? 'Publishing...' : 'Publish'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PublishModal;
