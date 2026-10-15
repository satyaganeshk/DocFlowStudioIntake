import { Paper, TableContainer, Table, TableHead, TableRow, TableCell, TableBody, Box, Avatar, Typography, IconButton, Chip, Popover, Tooltip, Menu, MenuItem, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button, Snackbar, Alert, ListItemIcon } from '@mui/material';
import { useGlobalStore } from '../../store/useStore';
import { Person, ReportGmailerrorred, MoreVert, Edit, LocationOn, PersonOff, PersonAdd, DeleteOutline, CheckCircle, Cancel, Group } from '@mui/icons-material';
import { useState, useMemo, useEffect } from 'react';
import { StateList } from '../../models/StatesList';
import { AllUsersModel } from '../../models/AllUsers';
import { getRoleDisplayName } from '../../utils/roleUtils';
import { ActiveUsersSkeleton } from '../ui/AllSkeletionList';
import { AppConstants } from '../../constants/appConstants';
import { updateUserStatus } from '../../functions/userFunctions/updateUserStatus';
import { UserStatus } from '../../models/AllUsers';

interface ActiveUsersProps {
  setSelectedUser: React.Dispatch<React.SetStateAction<AllUsersModel | undefined>>;
  handleDirectDelete: (uId: string, isInvited?: boolean) => Promise<void>;
  setEditUserDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setDialogMode: React.Dispatch<React.SetStateAction<'editRoles' | 'assignStates' | 'both'>>;
}

const ActiveUsers: React.FC<ActiveUsersProps> = ({ setSelectedUser, handleDirectDelete, setEditUserDialogOpen, setDialogMode }) => {
  const { users, isFetchingUsers, fetchAllUsers } = useGlobalStore();
  const [rolePopoverAnchor, setRolePopoverAnchor] = useState<HTMLElement | null>(null);
  const [selectedUserRoles, setSelectedUserRoles] = useState<string[]>([]);
  const [statePopoverAnchor, setStatePopoverAnchor] = useState<HTMLElement | null>(null);
  const [selectedUserStates, setSelectedUserStates] = useState<StateList[]>([]);
  const [actionsMenuAnchor, setActionsMenuAnchor] = useState<HTMLElement | null>(null);
  const [selectedUserForAction, setSelectedUserForAction] = useState<AllUsersModel | null>(null);
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const [activateDialogOpen, setActivateDialogOpen] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [activeUsers, setActiveUsers] = useState<number>(0);
  const [inactiveUsers, setInactiveUsers] = useState<number>(0);
  const [totalUsers, setTotalUsers] = useState<number>(0);

  // Deduplicate users based on uId to prevent duplicate key warnings
  const uniqueUsers = useMemo(() => {
    if (!users || users.length === 0) return [];

    const seen = new Set<string>();
    return users.filter((user) => {
      if (seen.has(user.uId)) {
        return false;
      }
      seen.add(user.uId);
      return true;
    });
  }, [users]);

  useEffect(() => {
    setActiveUsers(uniqueUsers.filter((user) => user.status === AppConstants.UserStatus.active).length);
    setInactiveUsers(uniqueUsers.filter((user) => user.status === AppConstants.UserStatus.inactive).length);
    setTotalUsers(uniqueUsers.length);
  }, [uniqueUsers]);

  const extractRoles = (user: AllUsersModel) => {
    const roleCandidates = (Array.isArray((user as any).roleEntities) ? (user as any).roleEntities : null) || (Array.isArray(user.role) ? user.role : null) || (Array.isArray(user.roles) ? user.roles : null) || (user.role ? [user.role] : []);

    const rolesArray = Array.isArray(roleCandidates) ? roleCandidates : [];
    const seen = new Set<string>();

    return rolesArray
      .filter(Boolean)
      .map((role: any) =>
        typeof role === 'string'
          ? { key: role.toLowerCase(), label: getRoleDisplayName(role) }
          : {
              key: (role.uId || role.roleCode || role.roleShortForm || role.roleName || '').toLowerCase(),
              label: role.roleName || role.roleShortForm || 'Unassigned',
            }
      )
      .filter((role) => {
        if (!role.key) return true;
        if (seen.has(role.key)) return false;
        seen.add(role.key);
        return true;
      });
  };

  // Function to handle role chip click
  const handleRoleChipClick = (event: React.MouseEvent<HTMLElement>, roles: string[]) => {
    setRolePopoverAnchor(event.currentTarget);
    setSelectedUserRoles(roles);
  };

  // Function to close role popover
  const handleRolePopoverClose = () => {
    setRolePopoverAnchor(null);
    setSelectedUserRoles([]);
  };

  // Function to handle state chip click
  const handleStateChipClick = (event: React.MouseEvent<HTMLElement>, states: StateList[]) => {
    setStatePopoverAnchor(event.currentTarget);
    setSelectedUserStates(states);
  };

  // Function to close state popover
  const handleStatePopoverClose = () => {
    setStatePopoverAnchor(null);
    setSelectedUserStates([]);
  };

  // Function to open actions menu
  const handleActionsMenuOpen = (event: React.MouseEvent<HTMLElement>, user: AllUsersModel) => {
    setActionsMenuAnchor(event.currentTarget);
    setSelectedUserForAction(user);
  };

  // Function to close actions menu
  const handleActionsMenuClose = () => {
    setActionsMenuAnchor(null);
  };

  // Function to handle Edit Roles
  const handleEditRoles = () => {
    if (selectedUserForAction) {
      setSelectedUser(selectedUserForAction);
      setDialogMode('editRoles');
      setEditUserDialogOpen(true);
    }
    handleActionsMenuClose();
  };

  // Function to handle Assign States
  const handleAssignStates = () => {
    if (selectedUserForAction) {
      setSelectedUser(selectedUserForAction);
      setDialogMode('assignStates');
      setEditUserDialogOpen(true);
    }
    handleActionsMenuClose();
  };

  // Function to handle Deactivate User
  const handleDeactivateUser = () => {
    setDeactivateDialogOpen(true);
    handleActionsMenuClose();
  };

  // Function to confirm deactivate
  const handleConfirmDeactivate = async () => {
    if (!selectedUserForAction) return;

    setIsUpdatingStatus(true);
    try {
      const responseMessage = await updateUserStatus({
        uId: selectedUserForAction.uId,
        status: AppConstants.UserStatus.inactive as UserStatus,
      });

      if (responseMessage) {
        await fetchAllUsers();
        setSnackbarMessage(responseMessage || 'User status updated successfully');
        setSnackbarSeverity('success');
        setSnackbarOpen(true);
      } else {
        setSnackbarMessage('Failed to deactivate user. Please try again.');
        setSnackbarSeverity('error');
        setSnackbarOpen(true);
      }
    } catch (error) {
      console.error('Error deactivating user:', error);
      setSnackbarMessage('Failed to deactivate user. Please try again.');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    } finally {
      setIsUpdatingStatus(false);
      setDeactivateDialogOpen(false);
      setSelectedUserForAction(null);
    }
  };

  // Function to handle Activate User
  const handleActivateUser = () => {
    setActivateDialogOpen(true);
    handleActionsMenuClose();
  };

  // Function to confirm activate
  const handleConfirmActivate = async () => {
    if (!selectedUserForAction) return;

    setIsUpdatingStatus(true);
    try {
      const responseMessage = await updateUserStatus({
        uId: selectedUserForAction.uId,
        status: AppConstants.UserStatus.active as UserStatus,
      });

      if (responseMessage) {
        await fetchAllUsers();
        setSnackbarMessage(responseMessage || 'User status updated successfully');
        setSnackbarSeverity('success');
        setSnackbarOpen(true);
      } else {
        setSnackbarMessage('Failed to activate user. Please try again.');
        setSnackbarSeverity('error');
        setSnackbarOpen(true);
      }
    } catch (error) {
      console.error('Error activating user:', error);
      setSnackbarMessage('Failed to activate user. Please try again.');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    } finally {
      setIsUpdatingStatus(false);
      setActivateDialogOpen(false);
      setSelectedUserForAction(null);
    }
  };

  // Function to handle Remove User
  const handleRemoveUser = () => {
    setRemoveDialogOpen(true);
    handleActionsMenuClose();
  };

  // Function to confirm remove
  const handleConfirmRemove = async () => {
    if (selectedUserForAction) {
      const userName = selectedUserForAction.name;
      try {
        await handleDirectDelete(selectedUserForAction.uId, false);
        setSnackbarMessage(`User Removed – ${userName} has been removed from the system`);
        setSnackbarSeverity('success');
        setSnackbarOpen(true);
      } catch (error) {
        console.error('Error removing user:', error);
        setSnackbarMessage('Failed to remove user. Please try again.');
        setSnackbarSeverity('error');
        setSnackbarOpen(true);
      }
    }
    setRemoveDialogOpen(false);
    setSelectedUserForAction(null);
  };

  // Function to cancel dialogs
  const handleCancelDialog = () => {
    setDeactivateDialogOpen(false);
    setActivateDialogOpen(false);
    setRemoveDialogOpen(false);
    setSelectedUserForAction(null);
  };

  // Function to close snackbar
  const handleCloseSnackbar = () => {
    setSnackbarOpen(false);
  };

  // Function to display multiple roles
  const getMultipleRolesDisplay = (user: AllUsersModel) => {
    const roles = extractRoles(user);

    if (roles.length === 0 || (roles.length === 1 && roles[0].label.toLowerCase() === 'unassigned')) {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#f59e0b' }}>
          <ReportGmailerrorred sx={{ fontSize: 18 }} />
          <Typography variant="body2" sx={{ fontWeight: 500, color: '#f59e0b' }}>
            No role assigned
          </Typography>
        </Box>
      );
    }

    const maxVisibleRoles = 2;
    const visibleRoles = roles.slice(0, maxVisibleRoles);
    const remainingCount = roles.length - maxVisibleRoles;
    const remainingRoles = roles.slice(maxVisibleRoles);

    return (
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
        {visibleRoles.map((role, index) => (
          <Chip
            key={index}
            label={role.label}
            size="small"
            sx={{
              height: 28,
              fontWeight: 500,
              fontSize: '0.813rem',
              backgroundColor: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              '& .MuiChip-label': {
                px: 1.5,
              },
            }}
          />
        ))}
        {remainingCount > 0 && (
          <Tooltip
            title={
              <Box sx={{ p: 1.5, maxHeight: 300, overflowY: 'auto', color: '#ffffff' }}>
                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1.5, display: 'block', fontSize: '0.875rem', color: '#ffffff' }}>
                  All Roles ({roles.length})
                </Typography>
                {remainingRoles.map((role, index) => (
                  <Typography key={index} variant="body2" sx={{ py: 0.5, fontSize: '0.813rem', borderTop: index === 0 ? '1px solid rgba(255,255,255,0.2)' : 'none', pt: index === 0 ? 1 : 0.5, color: '#ffffff' }}>
                    • {role.label}
                  </Typography>
                ))}
              </Box>
            }
            arrow
            placement="bottom-start"
            componentsProps={{
              tooltip: {
                sx: {
                  bgcolor: '#1e293b',
                  maxWidth: 320,
                  borderRadius: 2,
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
                },
              },
            }}
          >
            <Chip
              label={`+${remainingCount} more`}
              size="small"
              clickable
              onClick={(event) => handleRoleChipClick(event, roles.map((r) => r.label))}
              sx={{
                height: 28,
                fontWeight: 600,
                fontSize: '0.813rem',
                backgroundColor: '#0ea5e9',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                '& .MuiChip-label': {
                  px: 1.5,
                },
                '&:hover': {
                  backgroundColor: '#0284c7',
                },
              }}
            />
          </Tooltip>
        )}
      </Box>
    );
  };

  // Function to generate state display
  const getStateDisplay = (states: StateList[]) => {
    if (states.length === 0) {
      return (
        <Typography variant="body2" sx={{ color: '#9ca3af', fontStyle: 'italic' }}>
          None assigned
        </Typography>
      );
    }

    const uniqueStates = states.filter((state, index, self) => index === self.findIndex((s) => s.stateUId === state.stateUId));

    const maxVisibleStates = 3;
    const visibleStates = uniqueStates.slice(0, maxVisibleStates);
    const remainingCount = uniqueStates.length - maxVisibleStates;
    const remainingStates = uniqueStates.slice(maxVisibleStates);

    return (
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
        {visibleStates.map((state) => (
          <Chip
            key={state.stateUId}
            label={state.stateName}
            size="small"
            sx={{
              height: 28,
              fontWeight: 500,
              fontSize: '0.813rem',
              backgroundColor: 'white',
              color: '#374151',
              border: '1.5px solid #d1d5db',
              borderRadius: '6px',
              '& .MuiChip-label': {
                px: 1.5,
              },
            }}
          />
        ))}
        {remainingCount > 0 && (
          <Tooltip
            title={
              <Box sx={{ p: 1.5, maxHeight: 300, overflowY: 'auto' }}>
                <Typography variant="caption" sx={{ fontWeight: 600, mb: 1.5, display: 'block', fontSize: '0.875rem', color: '#ffffff' }}>
                  All States ({uniqueStates.length})
                </Typography>
                {remainingStates.map((state, index) => (
                  <Typography key={state.stateUId} variant="body2" sx={{ py: 0.5, fontSize: '0.813rem', borderTop: index === 0 ? '1px solid rgba(255,255,255,0.2)' : 'none', pt: index === 0 ? 1 : 0.5, color: '#ffffff' }}>
                    • {state.stateName}
                  </Typography>
                ))}
              </Box>
            }
            arrow
            placement="bottom-start"
            componentsProps={{
              tooltip: {
                sx: {
                  bgcolor: '#1e293b',
                  maxWidth: 320,
                  borderRadius: 2,
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
                },
              },
            }}
          >
            <Chip
              label={`+${remainingCount} more`}
              size="small"
              clickable
              onClick={(event) => handleStateChipClick(event, states)}
              sx={{
                height: 28,
                fontWeight: 600,
                fontSize: '0.813rem',
                backgroundColor: '#0ea5e9',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                '& .MuiChip-label': {
                  px: 1.5,
                },
                '&:hover': {
                  backgroundColor: '#0284c7',
                },
              }}
            />
          </Tooltip>
        )}
      </Box>
    );
  };

  // Function to get status display
  const getStatusDisplay = (user: AllUsersModel) => {
    const isActive = user.status !== AppConstants.UserStatus.inactive && user.status !== AppConstants.UserStatus.inactive.toLowerCase();
    const statusLabel = isActive ? 'Active' : 'Inactive';

    return (
      <Chip
        label={statusLabel}
        size="small"
        icon={isActive ? <CheckCircle sx={{ fontSize: 16, color: 'white !important' }} /> : <Cancel sx={{ fontSize: 16, color: 'white !important' }} />}
        sx={{
          height: 28,
          fontWeight: 600,
          fontSize: '0.813rem',
          backgroundColor: isActive ? '#16a34a' : '#6b7280',
          color: 'white',
          borderRadius: '6px',
          '& .MuiChip-label': {
            px: 1,
          },
          '& .MuiChip-icon': {
            ml: 1,
          },
        }}
      />
    );
  };

  if (isFetchingUsers) {
    return <ActiveUsersSkeleton />;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Statistics Dashboard */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
          gap: 2.5,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: 3,
            border: '1px solid #e5e7eb',
            bgcolor: 'white',
            transition: 'all 0.3s ease',
            '&:hover': {
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              transform: 'translateY(-2px)',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.75rem' }}>
              Total Users
            </Typography>
            <Box
              sx={{
                width: 44,
                height: 44,
                bgcolor: '#f3f4f6',
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Group sx={{ fontSize: 22, color: '#374151' }} />
            </Box>
          </Box>
          <Typography variant="h3" sx={{ fontWeight: 700, color: '#111827', fontSize: '2rem' }}>
            {totalUsers}
          </Typography>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: 3,
            border: '1px solid #e5e7eb',
            bgcolor: 'white',
            transition: 'all 0.3s ease',
            '&:hover': {
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              transform: 'translateY(-2px)',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.75rem' }}>
              Active Users
            </Typography>
            <Box
              sx={{
                width: 44,
                height: 44,
                bgcolor: '#dcfce7',
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CheckCircle sx={{ fontSize: 22, color: '#16a34a' }} />
            </Box>
          </Box>
          <Typography variant="h3" sx={{ fontWeight: 700, color: '#16a34a', fontSize: '2rem' }}>
            {activeUsers}
          </Typography>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: 3,
            border: '1px solid #e5e7eb',
            bgcolor: 'white',
            transition: 'all 0.3s ease',
            '&:hover': {
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
              transform: 'translateY(-2px)',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.75rem' }}>
              Inactive Users
            </Typography>
            <Box
              sx={{
                width: 44,
                height: 44,
                bgcolor: '#f3f4f6',
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Cancel sx={{ fontSize: 22, color: '#6b7280' }} />
            </Box>
          </Box>
          <Typography variant="h3" sx={{ fontWeight: 700, color: '#6b7280', fontSize: '2rem' }}>
            {inactiveUsers}
          </Typography>
        </Paper>
      </Box>

      {/* Users Table */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: '1px solid #e5e7eb',
          overflow: 'hidden',
          maxHeight: '58vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {uniqueUsers.length > 0 ? (
          <TableContainer sx={{ flex: 1, overflowY: 'auto' }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell
                    sx={{
                      bgcolor: '#f9fafb',
                      fontWeight: 600,
                      fontSize: '0.75rem',
                      color: '#6b7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      borderBottom: '2px solid #e5e7eb',
                      py: 2,
                    }}
                  >
                    User
                  </TableCell>
                  <TableCell
                    sx={{
                      bgcolor: '#f9fafb',
                      fontWeight: 600,
                      fontSize: '0.75rem',
                      color: '#6b7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      borderBottom: '2px solid #e5e7eb',
                      py: 2,
                    }}
                  >
                    Status
                  </TableCell>
                  <TableCell
                    sx={{
                      bgcolor: '#f9fafb',
                      fontWeight: 600,
                      fontSize: '0.75rem',
                      color: '#6b7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      borderBottom: '2px solid #e5e7eb',
                      py: 2,
                    }}
                  >
                    Roles
                  </TableCell>
                  <TableCell
                    sx={{
                      bgcolor: '#f9fafb',
                      fontWeight: 600,
                      fontSize: '0.75rem',
                      color: '#6b7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      borderBottom: '2px solid #e5e7eb',
                      py: 2,
                    }}
                  >
                    Assigned States
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      bgcolor: '#f9fafb',
                      fontWeight: 600,
                      fontSize: '0.75rem',
                      color: '#6b7280',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      borderBottom: '2px solid #e5e7eb',
                      py: 2,
                    }}
                  >
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {uniqueUsers.map((user) => (
                  <TableRow
                    key={user.uId}
                    sx={{
                      '&:hover': {
                        bgcolor: '#f9fafb',
                      },
                      '&:last-child td': {
                        border: 0,
                      },
                    }}
                  >
                    <TableCell sx={{ py: 2.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar
                          sx={{
                            width: 42,
                            height: 42,
                            bgcolor: '#e0e7ff',
                            color: '#4f46e5',
                            fontWeight: 600,
                            fontSize: '0.938rem',
                            border: '1px solid #d1d5db',
                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              boxShadow: '0 6px 16px rgba(0, 0, 0, 0.12)',
                              transform: 'translateY(-2px)',
                            },
                          }}
                        >
                          {user.name.charAt(0).toUpperCase()}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#111827', mb: 0.25 }}>
                            {user.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#6b7280' }}>
                            {user.email}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ py: 2.5 }}>{getStatusDisplay(user)}</TableCell>
                    <TableCell sx={{ py: 2.5 }}>{getMultipleRolesDisplay(user)}</TableCell>
                    <TableCell sx={{ py: 2.5 }}>{getStateDisplay(user.stateList)}</TableCell>
                    <TableCell align="right" sx={{ py: 2.5 }}>
                      <IconButton
                        size="small"
                        onClick={(event) => handleActionsMenuOpen(event, user)}
                        sx={{
                          color: '#9ca3af',
                          '&:hover': {
                            color: '#111827',
                            bgcolor: '#f3f4f6',
                          },
                        }}
                      >
                        <MoreVert fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Person sx={{ fontSize: 64, color: '#d1d5db', mb: 2 }} />
            <Typography variant="h6" sx={{ color: '#6b7280', fontWeight: 500 }}>
              No users found
            </Typography>
            <Typography variant="body2" sx={{ color: '#9ca3af', mt: 1 }}>
              Users will appear here once they are added to the system
            </Typography>
          </Box>
        )}
      </Paper>

      {/* Role Popover */}
      <Popover
        open={Boolean(rolePopoverAnchor)}
        anchorEl={rolePopoverAnchor}
        onClose={handleRolePopoverClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        sx={{
          '& .MuiPopover-paper': {
            minWidth: 280,
            maxWidth: 400,
            borderRadius: 3,
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)',
            border: '1px solid #e5e7eb',
            mt: 1,
          },
        }}
      >
        <Box sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, color: '#111827', fontSize: '0.938rem' }}>
            User Roles
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {selectedUserRoles.map((role, index) => (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 500, color: '#374151' }}>
                  {getRoleDisplayName(role)}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Popover>

      {/* State Popover */}
      <Popover
        open={Boolean(statePopoverAnchor)}
        anchorEl={statePopoverAnchor}
        onClose={handleStatePopoverClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        sx={{
          '& .MuiPopover-paper': {
            minWidth: 300,
            maxWidth: 450,
            maxHeight: 450,
            borderRadius: 3,
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15)',
            border: '1px solid #e5e7eb',
            mt: 1,
          },
        }}
      >
        <Box sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, color: '#111827', fontSize: '0.938rem' }}>
            All States ({selectedUserStates.length})
          </Typography>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              maxHeight: 350,
              overflowY: 'auto',
              pr: 1,
              '&::-webkit-scrollbar': {
                width: '8px',
              },
              '&::-webkit-scrollbar-track': {
                bgcolor: '#f3f4f6',
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb': {
                bgcolor: '#d1d5db',
                borderRadius: '4px',
                '&:hover': {
                  bgcolor: '#9ca3af',
                },
              },
            }}
          >
            {selectedUserStates.map((state) => (
              <Box
                key={state.stateUId}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#f3f4f6',
                    borderColor: '#d1d5db',
                  },
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 500, color: '#374151' }}>
                  {state.stateName}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Popover>

      {/* Actions Menu */}
      <Menu
        anchorEl={actionsMenuAnchor}
        open={Boolean(actionsMenuAnchor)}
        onClose={handleActionsMenuClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        sx={{
          '& .MuiPaper-root': {
            borderRadius: 2.5,
            minWidth: 220,
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.12)',
            border: '1px solid #e5e7eb',
            mt: 1,
          },
        }}
      >
        <MenuItem
          onClick={handleEditRoles}
          sx={{
            py: 1.5,
            px: 2,
            fontSize: '0.875rem',
            gap: 1.5,
            '&:hover': {
              bgcolor: '#f9fafb',
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: 'auto' }}>
            <Edit fontSize="small" sx={{ color: '#6b7280' }} />
          </ListItemIcon>
          Edit Roles
        </MenuItem>
        <MenuItem
          onClick={handleAssignStates}
          sx={{
            py: 1.5,
            px: 2,
            fontSize: '0.875rem',
            gap: 1.5,
            '&:hover': {
              bgcolor: '#f9fafb',
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: 'auto' }}>
            <LocationOn fontSize="small" sx={{ color: '#6b7280' }} />
          </ListItemIcon>
          Assign States
        </MenuItem>
        {selectedUserForAction?.status !== AppConstants.UserStatus.inactive && selectedUserForAction?.status !== AppConstants.UserStatus.inactive.toLowerCase() ? (
          <MenuItem
            onClick={handleDeactivateUser}
            sx={{
              py: 1.5,
              px: 2,
              fontSize: '0.875rem',
              gap: 1.5,
              color: '#f59e0b',
              '&:hover': {
                bgcolor: '#fef3c7',
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 'auto' }}>
              <PersonOff fontSize="small" sx={{ color: '#f59e0b' }} />
            </ListItemIcon>
            Deactivate User
          </MenuItem>
        ) : (
          <MenuItem
            onClick={handleActivateUser}
            sx={{
              py: 1.5,
              px: 2,
              fontSize: '0.875rem',
              gap: 1.5,
              color: '#16a34a',
              '&:hover': {
                bgcolor: '#dcfce7',
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 'auto' }}>
              <PersonAdd fontSize="small" sx={{ color: '#16a34a' }} />
            </ListItemIcon>
            Activate User
          </MenuItem>
        )}
        <MenuItem
          onClick={handleRemoveUser}
          sx={{
            py: 1.5,
            px: 2,
            fontSize: '0.875rem',
            gap: 1.5,
            color: '#ef4444',
            '&:hover': {
              bgcolor: '#fee2e2',
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: 'auto' }}>
            <DeleteOutline fontSize="small" sx={{ color: '#ef4444' }} />
          </ListItemIcon>
          Remove User
        </MenuItem>
      </Menu>

      {/* Deactivate User Dialog */}
      <Dialog
        open={deactivateDialogOpen}
        onClose={handleCancelDialog}
        maxWidth="sm"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: 3,
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.15)',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: '1.25rem', color: '#111827', px: 3, py: 3, borderBottom: '1px solid #e5e7eb' }}>Deactivate User</DialogTitle>
        <DialogContent sx={{ px: 3, py: 3 }}>
          <DialogContentText sx={{ color: '#374151', fontSize: '0.938rem', lineHeight: 1.6 }}>Are you sure you want to deactivate this user? They will lose access to the system, but their data will be preserved.</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2.5, bgcolor: '#f9fafb', borderTop: '1px solid #e5e7eb', gap: 1.5 }}>
          <Button
            onClick={handleCancelDialog}
            variant="outlined"
            disabled={isUpdatingStatus}
            sx={{
              minWidth: 100,
              color: '#374151',
              borderColor: '#d1d5db',
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': {
                borderColor: '#9ca3af',
                bgcolor: 'transparent',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDeactivate}
            variant="contained"
            disabled={isUpdatingStatus}
            sx={{
              minWidth: 130,
              bgcolor: '#ef4444',
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': {
                bgcolor: '#dc2626',
              },
              '&:disabled': {
                bgcolor: '#fca5a5',
              },
            }}
          >
            {isUpdatingStatus ? 'Deactivating...' : 'Deactivate'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Activate User Dialog */}
      <Dialog
        open={activateDialogOpen}
        onClose={handleCancelDialog}
        maxWidth="sm"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: 3,
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.15)',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: '1.25rem', color: '#111827', px: 3, py: 3, borderBottom: '1px solid #e5e7eb' }}>Activate User</DialogTitle>
        <DialogContent sx={{ px: 3, py: 3 }}>
          <DialogContentText sx={{ color: '#374151', fontSize: '0.938rem', lineHeight: 1.6 }}>Are you sure you want to activate this user? They will regain access to the system.</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2.5, bgcolor: '#f9fafb', borderTop: '1px solid #e5e7eb', gap: 1.5 }}>
          <Button
            onClick={handleCancelDialog}
            variant="outlined"
            disabled={isUpdatingStatus}
            sx={{
              minWidth: 100,
              color: '#374151',
              borderColor: '#d1d5db',
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': {
                borderColor: '#9ca3af',
                bgcolor: 'transparent',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmActivate}
            variant="contained"
            disabled={isUpdatingStatus}
            sx={{
              minWidth: 120,
              bgcolor: '#16a34a',
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': {
                bgcolor: '#15803d',
              },
              '&:disabled': {
                bgcolor: '#86efac',
              },
            }}
          >
            {isUpdatingStatus ? 'Activating...' : 'Activate'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Remove User Dialog */}
      <Dialog
        open={removeDialogOpen}
        onClose={handleCancelDialog}
        maxWidth="sm"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: 3,
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.15)',
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: '1.25rem', color: '#111827', px: 3, py: 3, borderBottom: '1px solid #e5e7eb' }}>Remove User</DialogTitle>
        <DialogContent sx={{ px: 3, py: 3 }}>
          <DialogContentText sx={{ color: '#374151', fontSize: '0.938rem', lineHeight: 1.6 }}>Are you sure you want to remove this user? Removing a user will revoke their access but preserve their history in Audit Logs.</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2.5, bgcolor: '#f9fafb', borderTop: '1px solid #e5e7eb', gap: 1.5 }}>
          <Button
            onClick={handleCancelDialog}
            variant="outlined"
            sx={{
              minWidth: 100,
              color: '#374151',
              borderColor: '#d1d5db',
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': {
                borderColor: '#9ca3af',
                bgcolor: 'transparent',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmRemove}
            variant="contained"
            sx={{
              minWidth: 150,
              bgcolor: '#ef4444',
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': {
                bgcolor: '#dc2626',
              },
            }}
          >
            Confirm Remove
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar open={snackbarOpen} autoHideDuration={6000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={handleCloseSnackbar} severity={snackbarSeverity} variant="filled" sx={{ width: '100%', borderRadius: 2, fontWeight: 500 }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ActiveUsers;