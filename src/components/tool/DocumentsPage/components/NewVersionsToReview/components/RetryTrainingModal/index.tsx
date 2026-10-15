import React, { useState } from 'react';
import { Dialog, DialogContent, DialogActions, Box, Typography, Chip, Button, CircularProgress } from '@mui/material';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { styles } from './styles';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../models/VersionUpgradeProposalModel';

interface Props {
  event: EnrichedVersionUpgradeProposalModel;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

const RetryTrainingModal: React.FC<Props> = ({ event, onClose, onConfirm }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleConfirm = async () => {
    setSubmitting(true);
    await onConfirm();
    setSubmitting(false);
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: styles.paper } }}>
      <Box sx={styles.header}>
        <Chip label="RETRY BATCH RETRAINING" size="small" sx={styles.eyebrowChip} />
        <Typography variant="h6" fontWeight={700}>
          {event.documentName}
        </Typography>
        <Typography variant="body2" sx={styles.documentName}>
          <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
            v{event.oldVersionNumber} → v{event.newVersionNumber}
          </Box>
          <Box component="span" sx={{ color: 'text.secondary' }}> — retry batch retraining</Box>
        </Typography>
      </Box>

      <DialogContent sx={styles.content}>
        <Typography variant="body2" color="text.secondary" sx={styles.description}>
          Are you sure you want to retry batch retraining for this version? This re-runs it from scratch, regardless of its current status.
        </Typography>
      </DialogContent>

      <DialogActions sx={styles.actionBar}>
        <Button onClick={onClose} disabled={submitting} sx={styles.cancelButton}>
          Cancel
        </Button>
        <Button variant="contained" startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <RestartAltIcon />} onClick={handleConfirm} disabled={submitting} sx={styles.submitButton}>
          {submitting ? 'Retrying...' : 'Retry Batch Retraining'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RetryTrainingModal;
