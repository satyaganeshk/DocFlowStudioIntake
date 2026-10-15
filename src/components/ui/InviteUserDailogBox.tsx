import React, { useState, useEffect } from 'react';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, IconButton, MenuItem, Select, Checkbox, ListItemText, FormControl, InputLabel, OutlinedInput, Tooltip, Typography, Box, InputAdornment, Paper } from '@mui/material';
import { useGlobalStore } from '../../store/useStore';
import { getAllRolePermissions } from '../../functions/roleFunctions/allrolesapis';

const EMAIL_DOMAIN = '@docflowstudio.dev';

type InviteUser = {
  emailPrefix: string; // Store only the prefix part
  role: string[]; // role uIds
  assignedStates: { stateUId: string; stateName: string }[];
};

const isValidEmailPrefix = (prefix: string) => {
  // Validate the prefix part (before @)
  return /^[a-zA-Z0-9._-]+$/.test(prefix) && prefix.length > 0;
};

type InviteUserDialogBoxProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    users: {
      email: string;
      rolesUIds: string[];
      assignedStates: { stateUId: string; stateName: string }[];
    }[]
  ) => void;
};

const InviteUserDialogBox: React.FC<InviteUserDialogBoxProps> = ({ open, onClose, onSubmit }) => {
  const { states, users: allUsers, invitedUsers: invitedUserList, userFromApi } = useGlobalStore();

  // Check if current user's active role is admin
  const isCurrentUserAdmin = (): boolean => {
    if (!userFromApi) return false;

    // Import helper to handle currentRole being string or object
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

  const [roleOptions, setRoleOptions] = useState<{ label: string; value: string }[]>([]);

  useEffect(() => {
    const loadRoles = async () => {
      try {
        const roles = await getAllRolePermissions();
        const options = roles.map((role) => ({
          label: role.roleName,
          value: role.uId || role.roleName,
        }));
        setRoleOptions(options);
      } catch (error) {
        console.error('Failed to load roles:', error);
      }
    };
    loadRoles();
  }, []);

  // Filter roles based on current user's permissions
  const availableRoles = isCurrentUserAdmin() ? roleOptions : roleOptions.filter((role) => role.label.toLowerCase() !== 'admin');

  // Ensure stateList is always an array
  const stateList = Array.isArray(states) ? states : [];
  const [users, setUsers] = useState<InviteUser[]>([{ emailPrefix: '', role: [], assignedStates: [] }]);
  const [userExists, setUserExists] = useState(false);

  // Reset users when dialog closes
  useEffect(() => {
    if (!open) {
      setUsers([{ emailPrefix: '', role: [], assignedStates: [] }]);
      setUserExists(false);
    }
  }, [open]);

  const handleChange = (idx: number, field: keyof InviteUser, value: string | string[] | { stateUId: string; stateName: string }[]) => {
    setUsers((prev) => prev.map((user, i) => (i === idx ? { ...user, [field]: value } : user)));
    // Clear userExists error when email is changed
    if (field === 'emailPrefix') {
      setUserExists(false);
    }
  };

  const addUser = () => {
    setUsers([...users, { emailPrefix: '', role: [], assignedStates: [] }]);
  };

  const removeUser = (idx: number) => {
    if (users.length > 1) {
      const userToRemove = users[idx];
      const newUsers = users.filter((_, i) => i !== idx);
      setUsers(newUsers);

      // Check if the removed user was causing the userExists error
      if (userExists && userToRemove.emailPrefix) {
        const removedUserEmail = userToRemove.emailPrefix + EMAIL_DOMAIN;
        const wasRemovedUserCausingError = allUsers.some((u) => u.email === removedUserEmail) || invitedUserList.some((u) => u.email === removedUserEmail);

        if (wasRemovedUserCausingError) {
          // Check if any remaining users still have conflicts
          const hasRemainingConflicts = newUsers.some((user) => user.emailPrefix && (allUsers.some((u) => u.email === user.emailPrefix + EMAIL_DOMAIN) || invitedUserList.some((u) => u.email === user.emailPrefix + EMAIL_DOMAIN)));

          if (!hasRemainingConflicts) {
            setUserExists(false);
          }
        }
      }
    }
  };

  const handleSubmit = () => {
    const mappedUsers = users.map((user) => ({
      email: user.emailPrefix + EMAIL_DOMAIN, // Combine prefix with domain
      rolesUIds: user.role,
      assignedStates: user.assignedStates.map((s) => ({
        stateUId: s.stateUId,
        stateName: s.stateName,
      })),
    }));

    // Check if any user already exists
    const existingUser = mappedUsers.find((user) => allUsers.some((u) => u.email === user.email));

    if (existingUser) {
      setUserExists(true);
      return;
    }

    onSubmit(mappedUsers);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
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
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: `linear-gradient(135deg, var(--primary-dark) 0%, var(--info-light) 100%)`,
          color: 'white',
          borderRadius: '12px 12px 0 0',
          py: 3,
        }}
      >
        Invite Team Members
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, backgroundColor: '#fafafa' }}>
        {userExists && (
          <Box
            sx={{
              mb: 3,
              p: 2,
              backgroundColor: '#f8d7da',
              border: '1px solid #f5c6cb',
              borderRadius: '6px',
              color: '#721c24',
            }}
          >
            <Typography
              variant="body2"
              sx={{
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                color: 'red',
              }}
            >
              ⚠️ User already exists. Please use a different email address.
            </Typography>
          </Box>
        )}
        <Typography
          variant="body1"
          sx={{
            mb: 3,
            color: '#666',
            textAlign: 'center',
            fontWeight: 500,
          }}
        >
          Add user information and assign appropriate roles and states access.
        </Typography>

        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            backgroundColor: '#f8f9fa',
            border: '1px solid #e9ecef',
            borderRadius: '8px',
          }}
        >
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '2fr 1.5fr 2.5fr 60px',
              gap: 2,
              alignItems: 'center',
              fontWeight: 600,
              color: '#495057',
              fontSize: '0.875rem',
            }}
          >
            <div>Email Address</div>
            <div>Role</div>
            <div>Assigned States</div>
            <div></div>
          </Box>
        </Paper>

        <Box sx={{ maxHeight: '400px', overflowY: 'auto' }}>
          {users.map((user, idx) => (
            <Paper
              key={idx}
              elevation={1}
              sx={{
                p: 2,
                mb: 2,
                borderRadius: '8px',
                border: '1px solid #e9ecef',
                backgroundColor: 'white',
                transition: 'all 0.2s ease',
                '&:hover': {
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  transform: 'translateY(-2px)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 1.5fr 2.5fr 60px',
                  gap: 2,
                  alignItems: 'flex-start',
                }}
              >
                <TextField
                  fullWidth
                  size="small"
                  value={user.emailPrefix}
                  onChange={(e) => {
                    const value = e.target.value.replace(/[^a-zA-Z0-9._-]/g, '');
                    handleChange(idx, 'emailPrefix', value);
                  }}
                  placeholder="username"
                  error={(!!user.emailPrefix && !isValidEmailPrefix(user.emailPrefix)) || (userExists && !!user.emailPrefix && (allUsers.some((u) => u.email === user.emailPrefix + EMAIL_DOMAIN) || invitedUserList.some((u) => u.email === user.emailPrefix + EMAIL_DOMAIN)))}
                  helperText={!!user.emailPrefix && !isValidEmailPrefix(user.emailPrefix) ? 'Only letters, numbers, dots, hyphens, and underscores allowed' : userExists && !!user.emailPrefix && (allUsers.some((u) => u.email === user.emailPrefix + EMAIL_DOMAIN) || invitedUserList.some((u) => u.email === user.emailPrefix + EMAIL_DOMAIN)) ? 'This user already exists' : ''}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <Typography
                          variant="body2"
                          sx={{
                            color: '#6c757d',
                            fontWeight: 500,
                            backgroundColor: '#f8f9fa',
                            px: 1,
                            py: 0.5,
                            borderRadius: '4px',
                            border: '1px solid #dee2e6',
                          }}
                        >
                          {EMAIL_DOMAIN}
                        </Typography>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '6px',
                    },
                    '& .MuiOutlinedInput-root.Mui-error': {
                      backgroundColor: '#fff5f5',
                    },
                  }}
                />

                <FormControl size="small" fullWidth>
                  <Select
                    value={user.role}
                    onChange={(e) => handleChange(idx, 'role', e.target.value as string[])}
                    displayEmpty
                    multiple
                    renderValue={(selected) => {
                      if ((selected as string[]).length === 0) {
                        return <em style={{ color: '#6c757d' }}>Select Role</em>;
                      }
                      return (selected as string[]).map((roleId) => roleOptions.find((role) => role.value === roleId)?.label || roleId).join(', ');
                    }}
                    sx={{
                      borderRadius: '6px',
                      '& .MuiSelect-select': {
                        fontWeight: 500,
                      },
                    }}
                  >
                    <MenuItem value="" disabled>
                      <em style={{ color: '#6c757d' }}>Select Role</em>
                    </MenuItem>
                    {availableRoles.map((role) => (
                      <MenuItem key={role.value} value={role.value}>
                        <Checkbox checked={user.role.includes(role.value)} size="small" />
                        <ListItemText primary={role.label} sx={{ '& .MuiTypography-root': { fontWeight: 500 } }} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl size="small" fullWidth>
                  <InputLabel sx={{ fontWeight: 500 }}>States</InputLabel>
                  <Select
                    multiple
                    value={user.assignedStates.map((s) => s.stateUId)}
                    onChange={(e) => {
                      const selectedUIds = typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value;

                      // If "all" is selected, select/deselect all
                      if (selectedUIds.includes('all')) {
                        if (user.assignedStates.length === stateList.length) {
                          // Deselect all
                          handleChange(idx, 'assignedStates', []);
                        } else {
                          // Select all
                          const allStates = stateList.map((state) => ({
                            stateUId: state.uId,
                            stateName: state.stateName,
                          }));
                          handleChange(idx, 'assignedStates', allStates);
                        }
                        return;
                      }

                      const selectedStates = stateList
                        .filter((state) => selectedUIds.includes(state.uId))
                        .map((state) => ({
                          stateUId: state.uId,
                          stateName: state.stateName,
                        }));
                      handleChange(idx, 'assignedStates', selectedStates);
                    }}
                    input={<OutlinedInput label="States" />}
                    renderValue={(selected) => (selected as string[]).map((stateId) => stateList.find((s) => s.uId === stateId)?.stateName || stateId).join(', ')}
                    sx={{
                      borderRadius: '6px',
                      '& .MuiSelect-select': {
                        fontWeight: 500,
                      },
                    }}
                  >
                    <MenuItem value="all">
                      <Checkbox checked={user.assignedStates.length === stateList.length && stateList.length > 0} indeterminate={user.assignedStates.length > 0 && user.assignedStates.length < stateList.length} size="small" />
                      <ListItemText primary="Select All" sx={{ '& .MuiTypography-root': { fontWeight: 500 } }} />
                    </MenuItem>
                    {stateList.map((state) => (
                      <MenuItem key={state.uId} value={state.uId}>
                        <Checkbox checked={user.assignedStates.some((s) => s.stateUId === state.uId)} size="small" />
                        <ListItemText primary={state.stateName} sx={{ '& .MuiTypography-root': { fontWeight: 500 } }} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {idx === users.length - 1 && (
                    <Tooltip title="Add Another User" arrow>
                      <IconButton
                        onClick={addUser}
                        sx={{
                          color: 'var(--primary-dark)',
                          backgroundColor: 'rgba(255,255,255,0.2)',
                          '&:hover': {
                            backgroundColor: 'rgba(255,255,255,0.3)',
                            transform: 'scale(1.05)',
                          },
                          transition: 'all 0.2s ease',
                        }}
                        size="small"
                      >
                        <AddCircleOutlineIcon />
                      </IconButton>
                    </Tooltip>
                  )}
                  {users.length > 1 && idx !== users.length - 1 && (
                    <Tooltip title="Remove User" arrow>
                      <IconButton
                        onClick={() => removeUser(idx)}
                        sx={{
                          color: '#dc3545',
                          '&:hover': {
                            backgroundColor: 'rgba(220, 53, 69, 0.1)',
                            transform: 'scale(1.1)',
                          },
                          transition: 'all 0.2s ease',
                        }}
                        size="small"
                      >
                        <RemoveCircleOutlineIcon />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              </Box>
            </Paper>
          ))}
        </Box>
      </DialogContent>

      <DialogActions
        sx={{
          p: 3,
          backgroundColor: '#f8f9fa',
          gap: 2,
          borderRadius: '0 0 12px 12px',
        }}
      >
        <Button
          onClick={onClose}
          variant="outlined"
          sx={{
            borderRadius: '6px',
            textTransform: 'none',
            fontWeight: 500,
            px: 3,
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={users.some((u) => !u.emailPrefix || !isValidEmailPrefix(u.emailPrefix) || u.role.length === 0) || userExists}
          sx={{
            borderRadius: '6px',
            textTransform: 'none',
            fontWeight: 600,
            px: 4,
            background: userExists ? '#dc3545' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            '&:hover': {
              background: userExists ? '#c82333' : 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
            },
            '&:disabled': {
              background: '#e9ecef',
              color: '#6c757d',
            },
          }}
        >
          {userExists ? 'User Already Exists' : 'Send Invitations'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default InviteUserDialogBox;
