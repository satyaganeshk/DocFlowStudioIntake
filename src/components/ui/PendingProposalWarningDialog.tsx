import React from 'react';
import { Dialog, DialogContent, DialogActions, Box, Typography, Chip, Button } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const PendingProposalWarningDialog: React.FC<Props> = ({ open, onClose, onConfirm }) => {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
      <Box sx={{ p: 3, pb: 2 }}>
        <Chip label="WARNING" size="small" sx={{ bgcolor: 'var(--warning-light)', color: 'var(--warning-main)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.03em', borderRadius: '4px', mb: 1 }} />
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mt: 0.5 }}>
          <WarningAmberIcon sx={{ color: 'var(--warning-main)', mt: 0.25 }} />
          <Typography variant="h6" fontWeight={700}>
            AI-Detected Proposal Pending Review
          </Typography>
        </Box>
      </Box>

      <DialogContent sx={{ px: 3, py: 1 }}>
        <Typography variant="body2" color="text.secondary">
          This document type already has an AI-detected version upgrade pending review under <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>AI Generated Upgrades</Box>. Creating or copying a version here won't update or resolve that proposal automatically — if it's no longer needed, you'll need to reject it yourself from that tab.
        </Typography>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, bgcolor: 'var(--grey-100)' }}>
        <Button onClick={onClose} sx={{ color: 'text.secondary' }}>
          Cancel
        </Button>
        <Button variant="contained" endIcon={<ArrowForwardIcon />} onClick={onConfirm} sx={{ boxShadow: 'none', bgcolor: 'var(--warning-main)', '&:hover': { bgcolor: 'var(--warning-main)', opacity: 0.85 } }}>
          Continue Anyway
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PendingProposalWarningDialog;
