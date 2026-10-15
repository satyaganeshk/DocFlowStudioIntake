import React, { useState } from 'react';
import { Dialog, DialogContent, DialogActions, Box, Typography, Chip, Button, CircularProgress } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import dayjs from 'dayjs';
import { styles } from './styles';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../models/VersionUpgradeProposalModel';

interface Props {
  event: EnrichedVersionUpgradeProposalModel;
  onClose: () => void;
  onConfirm: (versionName: string, validFrom: string) => Promise<boolean>;
}

const ApproveModal: React.FC<Props> = ({ event, onClose, onConfirm }) => {
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleConfirm = async () => {
    setSubmitting(true);
    const approved = await onConfirm('', dayjs().toISOString());
    setSubmitting(false);
    if (approved) onClose();
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: styles.paper } }}>
      <Box sx={styles.header}>
        <Chip label="APPROVE PROPOSAL" size="small" sx={styles.eyebrowChip} />
        <Typography variant="h6" fontWeight={700}>
          {event.documentName}
        </Typography>
        <Typography variant="body2" sx={styles.documentName}>
          <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
            v{event.oldVersionNumber} → v{event.newVersionNumber}
          </Box>
          <Box component="span" sx={{ color: 'text.secondary' }}> — approve this version</Box>
        </Typography>
      </Box>

      <DialogContent sx={styles.content}>
        <Typography variant="body2" color="text.secondary" sx={styles.description}>
          Are you sure you want to approve this version? This sends it to a Publisher for the final sign-off.
        </Typography>
      </DialogContent>

      <DialogActions sx={styles.actionBar}>
        <Button onClick={onClose} disabled={submitting} sx={styles.cancelButton}>
          Cancel
        </Button>
        <Button variant="contained" startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <CheckIcon />} onClick={handleConfirm} disabled={submitting} sx={styles.submitButton}>
          {submitting ? 'Approving...' : 'Approve'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ApproveModal;
