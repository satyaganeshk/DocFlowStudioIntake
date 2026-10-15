import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, FormControl, FormGroup, FormControlLabel, Checkbox, Box, Chip, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { AllUsersModel } from '../../models/AllUsers';
import { StateList } from '../../models/StatesList';
import { UserRoles, useGlobalStore } from '../../store/useStore';

interface EditUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (formData: any) => void;
  user: AllUsersModel | undefined;
  states: StateList[];
  loading?: boolean;
  roleOptions: { label: string; value: string }[];
  mode?: 'editRoles' | 'assignStates' | 'both'; // Add mode prop to control what sections to show
}

const EditUserDialog: React.FC<EditUserDialogProps> = ({ open, onClose, onSubmit, user, states, loading = false, mode = 'both', roleOptions }) => {
  const { userFromApi } = useGlobalStore();
  const [selectedRoles, setSelectedRoles] = useState<UserRoles[]>([]);
  const [selectedStates, setSelectedStates] = useState<StateList[]>([]);

  // Check if current user's active role is admin
  const isCurrentUserAdmin = (): boolean => {
    if (!userFromApi) return false;

    // Helper to handle currentRole being string or object
    const normalizeRole = (role: any): string => {
      if (!role) return '';
      if (typeof role === 'string') return role.toLowerCase();
      if (typeof role === 'object') {
        // Handle RoleEntity object from backend
        return (role.roleCode || role.roleShortForm || role.roleName || '').toString().toLowerCase();
      }
      return '';
    };

    // Check the current active role first (this is what the user is using right now)
    if (userFromApi.currentRole) {
      const normalized = normalizeRole(userFromApi.currentRole);
      return normalized === 'admin' || normalized === 'ad';
    }

    // Fallback to role property if currentRole is not set
    if (Array.isArray(userFromApi.role)) {
      const normalized = normalizeRole(userFromApi.role[0]);
      return normalized === 'admin' || normalized === 'ad';
    }

    const normalized = normalizeRole(userFromApi.role);
    return normalized === 'admin' || normalized === 'ad';
  };

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      const roleUIds = user.rolesUIds || (user.roleEntities ? user.roleEntities.map((r) => r.uId || '').filter(Boolean) : []);
      setSelectedRoles(roleUIds as UserRoles[]);
      setSelectedStates(user.stateList || []);
    }
  }, [user]);

  const handleRoleChange = (role: UserRoles, checked: boolean) => {
    if (checked) {
      setSelectedRoles((prev) => [...prev, role]);
    } else {
      setSelectedRoles((prev) => prev.filter((r) => r !== role));
    }
  };

  const handleStateChange = (state: StateList, checked: boolean) => {
    if (checked) {
      setSelectedStates((prev) => [...prev, state]);
    } else {
      setSelectedStates((prev) => prev.filter((s) => s.stateUId !== state.stateUId));
    }
  };

  const handleRemoveState = (stateUId: string) => {
    setSelectedStates((prev) => prev.filter((s) => s.stateUId !== stateUId));
  };

  const handleSelectAllStates = (checked: boolean) => {
    if (checked) {
      setSelectedStates([...states]);
    } else {
      setSelectedStates([]);
    }
  };

  const isAllStatesSelected = selectedStates.length === states.length && states.length > 0;

  const handleSubmit = () => {
    const formData = {
      roles: selectedRoles,
      assignStates: selectedStates,
    };
    onSubmit(formData);
  };

  // Filter available roles based on current user's permissions
  const availableRoles = isCurrentUserAdmin() ? roleOptions : roleOptions.filter((role) => role.label.toLowerCase() !== 'admin');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          minHeight: '500px',
        },
      }}
    >
      <DialogTitle
        component="div"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 2,
          borderBottom: '1px solid #e0e0e0',
        }}
      >
        <Typography variant="h6" component="div" fontWeight="bold" color="text.primary">
          Edit User
        </Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Name Field */}
          <Box>
            <Typography variant="body2" fontWeight="bold" color="text.primary" sx={{ mb: 1 }}>
              Name (read-only)
            </Typography>
            <TextField
              fullWidth
              value={user?.name || ''}
              disabled
              sx={{
                '& .MuiInputBase-input': {
                  backgroundColor: '#f5f5f5',
                  color: '#666',
                },
              }}
            />
          </Box>

          {/* Email Field */}
          <Box>
            <Typography variant="body2" fontWeight="bold" color="text.primary" sx={{ mb: 1 }}>
              Email (read-only)
            </Typography>
            <TextField
              fullWidth
              value={user?.email || ''}
              disabled
              sx={{
                '& .MuiInputBase-input': {
                  backgroundColor: '#f5f5f5',
                  color: '#666',
                },
              }}
            />
          </Box>

          {/* Roles Section */}
          <Box>
            <Typography variant="body2" fontWeight="bold" color="text.primary" sx={{ mb: 2 }}>
              Roles
            </Typography>
            <FormControl component="fieldset">
              <FormGroup>
                {availableRoles.map((role) => (
                  <FormControlLabel
                    key={role.value}
                    control={
                      <Checkbox
                        checked={selectedRoles.includes(role.value as UserRoles)}
                        onChange={(e) => handleRoleChange(role.value as UserRoles, e.target.checked)}
                        sx={{
                          '&.Mui-checked': {
                            color: 'primary.main',
                          },
                        }}
                      />
                    }
                    label={role.label}
                    sx={{
                      '& .MuiFormControlLabel-label': {
                        color: 'text.primary',
                        fontWeight: 500,
                      },
                    }}
                  />
                ))}
              </FormGroup>
            </FormControl>
          </Box>

          {/* States Section - Show only if mode is 'assignStates' or 'both' */}
          {(mode === 'assignStates' || mode === 'both') && (
            <Box>
              <Typography variant="body2" fontWeight="bold" color="text.primary" sx={{ mb: 2 }}>
                Assign States
              </Typography>

              {/* Selected States */}
              {selectedStates.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {selectedStates.map((state) => (
                      <Chip
                        key={state.stateUId}
                        label={state.stateName}
                        onDelete={() => handleRemoveState(state.stateUId)}
                        sx={{
                          backgroundColor: '#e3f2fd',
                          color: '#1976d2',
                          '& .MuiChip-deleteIcon': {
                            color: '#1976d2',
                          },
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              )}

              {/* Available States */}
              <Box sx={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e0e0e0', borderRadius: 1, p: 1 }}>
                <FormGroup>
                  {/* Select All Checkbox */}
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isAllStatesSelected}
                        indeterminate={selectedStates.length > 0 && !isAllStatesSelected}
                        onChange={(e) => handleSelectAllStates(e.target.checked)}
                        size="small"
                        sx={{
                          '&.Mui-checked': {
                            color: 'primary.main',
                          },
                        }}
                      />
                    }
                    label={
                      <Typography variant="body2" fontWeight="bold" color="primary">
                        Select All
                      </Typography>
                    }
                    sx={{
                      borderBottom: '1px solid #e0e0e0',
                      pb: 1,
                      mb: 1,
                      '& .MuiFormControlLabel-label': {
                        fontSize: '0.875rem',
                      },
                    }}
                  />

                  {/* Individual State Checkboxes */}
                  {states.map((state) => (
                    <FormControlLabel
                      key={state.stateUId}
                      control={<Checkbox checked={selectedStates.some((s) => s.stateUId === state.stateUId)} onChange={(e) => handleStateChange(state, e.target.checked)} size="small" />}
                      label={state.stateName}
                      sx={{
                        '& .MuiFormControlLabel-label': {
                          fontSize: '0.875rem',
                        },
                      }}
                    />
                  ))}
                </FormGroup>
              </Box>
            </Box>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 2, borderTop: '1px solid #e0e0e0' }}>
        <Button onClick={onClose} color="primary">
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" color="primary" disabled={loading || (mode !== 'assignStates' && selectedRoles.length === 0)}>
          {loading ? 'Saving...' : 'Submit'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EditUserDialog;
