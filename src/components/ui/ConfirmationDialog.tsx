import React, { useState, useEffect } from 'react';
import { Dialog, DialogActions, DialogContent, DialogTitle, Button, Typography, TextField, Autocomplete, Box } from '@mui/material';
import { AllUsersModel } from '../../models/AllUsers';
import { useGlobalStore } from '../../store/useStore';
interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string, assignedTo: AllUsersModel | null) => void; // Pass the reason to the parent component
  title?: string;
  description?: string | React.ReactNode;
  isRejection: boolean;
  needNoComment?: boolean;
  isNeedassigned?: boolean;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({ open, onClose, onConfirm, isRejection, needNoComment, title = 'Confirmation Reason', description = 'Please provide a reason for the Confirmation:', isNeedassigned }) => {
  const [reason, setReason] = useState<string>('');
  const [reasonError, setReasonError] = useState<boolean>(false);
  const [assignedToError, setAssignedToError] = useState<boolean>(false);
  const [assignedTo, setAssignedTo] = useState<AllUsersModel | null>(null);
  const { users } = useGlobalStore();
  useEffect(() => {
    if (open) {
      setReason('');
      setReasonError(false);
      setAssignedTo(null);
      setAssignedToError(false);
    }
  }, [open]);

  const handleConfirm = () => {
    let hasError = false;

    if (isRejection && !needNoComment && reason.trim() === '') {
      setReasonError(true);
      hasError = true;
    }

    if (isNeedassigned && !assignedTo) {
      setAssignedToError(true);
      hasError = true;
    }

    if (hasError) {
      return;
    }

    onConfirm(reason, assignedTo);
    setReason(''); // Clear the input field
    setReasonError(false);
    setAssignedTo(null);
    setAssignedToError(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle
        sx={{
          color: !isRejection ? 'var(--success-main)' : 'var(--error-main)',
        }}
      >
        {title}
      </DialogTitle>

      <DialogContent>
        <Typography>{description}</Typography>
      </DialogContent>
      <DialogContent>
        {isRejection && !needNoComment && (
          <TextField
            label="Reason for Rejection"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (e.target.value.trim() !== '') setReasonError(false);
            }}
            fullWidth
            required
            error={reasonError}
            helperText={reasonError ? 'Reason is required.' : ''}
            multiline
            rows={4}
          />
        )}
        {isNeedassigned && (
          <Box sx={{ marginTop: 2 }}>
            <Typography variant="body2" fontWeight="bold" color="text.primary" sx={{ mb: 1 }}>
              Assigned To
            </Typography>
            <Autocomplete
              options={users.filter((user) => user.role && user.role.some((role) => role.roleName === 'dev'))}
              getOptionLabel={(option: AllUsersModel) => option.email}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Assigned To"
                  fullWidth
                  required
                  error={assignedToError}
                  helperText={assignedToError ? 'Assigned To is required.' : ''}
                  variant="outlined"
                  InputLabelProps={{
                    shrink: true,
                  }}
                />
              )}
              value={assignedTo}
              onChange={(_, newValue) => {
                setAssignedTo((newValue as AllUsersModel) || null);
                if (newValue) setAssignedToError(false);
              }}
              fullWidth
              sx={{ marginTop: 2 }}
              isOptionEqualToValue={(option, value) => option.uId === value?.uId}
            />
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="primary">
          Cancel
        </Button>
        <Button onClick={handleConfirm} color="primary">
          Confirm
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmationDialog;
