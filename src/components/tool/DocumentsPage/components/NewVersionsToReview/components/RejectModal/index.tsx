import React, { useState } from 'react';
import { Dialog, DialogContent, DialogActions, Box, Typography, Chip, TextField, Button } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { styles } from './styles';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../models/VersionUpgradeProposalModel';

interface Props {
  event: EnrichedVersionUpgradeProposalModel;
  onClose: () => void;
  onSubmit: (comment: string) => Promise<void>;
}

const RejectModal: React.FC<Props> = ({ event, onClose, onSubmit }) => {
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    await onSubmit(comment.trim());
    setSubmitting(false);
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: styles.paper } }}>
      <Box sx={styles.header}>
        <Chip label="REJECT PROPOSAL" size="small" sx={styles.eyebrowChip} />
        <Typography variant="h6" fontWeight={700}>
          {event.documentName}
        </Typography>
        <Typography variant="body2" sx={styles.documentName}>
          <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>
            v{event.oldVersionNumber} → v{event.newVersionNumber}
          </Box>
          <Box component="span" sx={{ color: 'text.secondary' }}> — rejecting this proposal</Box>
        </Typography>
      </Box>

      <DialogContent sx={styles.content}>
        <Typography variant="body2" color="text.secondary" sx={styles.description}>
          This document will move to Rejected. Let others know why, if you'd like — this is optional.
        </Typography>
        <TextField label="Reason (optional)" value={comment} onChange={(e) => setComment(e.target.value)} fullWidth multiline rows={4} />
      </DialogContent>

      <DialogActions sx={styles.actionBar}>
        <Button onClick={onClose} disabled={submitting} sx={styles.cancelButton}>
          Cancel
        </Button>
        <Button variant="contained" color="error" startIcon={<CloseIcon />} onClick={handleSubmit} disabled={submitting} sx={styles.submitButton}>
          Reject proposal
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RejectModal;
