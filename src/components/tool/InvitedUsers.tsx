import { Paper, TableContainer, Table, TableHead, TableRow, TableCell, TableBody, Box, Avatar, Typography, IconButton, Chip, Popover } from '@mui/material';
import { useGlobalStore } from '../../store/useStore';
import { Delete, Edit, Person, ReportGmailerrorred } from '@mui/icons-material';
import { useState } from 'react';
import { StateList } from '../../models/StatesList';
import { AllUsersModel } from '../../models/AllUsers'; // Import UserRoles type
import { InvitedUsers as InvitedUsersType } from '../../models/AllUsers';
import { getRoleDisplayName } from '../../utils/roleUtils';
import { ActiveUsersSkeleton } from '../ui/AllSkeletionList';
interface DialogInputs {
  params?: any;
  isOpen: boolean;
}

interface InvitedUsersProps {
  setSelectedUser: React.Dispatch<React.SetStateAction<AllUsersModel | undefined>>;
  handleDeleteClick: (uId: string, isInvited?: boolean) => void;
  setEditDialogOpen: React.Dispatch<React.SetStateAction<DialogInputs | undefined>>;
}

const InvitedUsers: React.FC<InvitedUsersProps> = ({ handleDeleteClick, setEditDialogOpen, setSelectedUser }) => {
  const { invitedUsers, isFetchingUsers } = useGlobalStore();
  const [rolePopoverAnchor, setRolePopoverAnchor] = useState<HTMLElement | null>(null);
  const [selectedUserRoles, setSelectedUserRoles] = useState<string[]>([]);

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

  // Function to display multiple roles
  const getMultipleRolesDisplay = (user: AllUsersModel) => {
    const roles = extractRoles(user);

    if (roles.length === 0 || (roles.length === 1 && roles[0].label.toLowerCase() === 'unassigned')) {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', color: 'warning.main' }}>
          <ReportGmailerrorred fontSize="large" sx={{ mr: 0.5 }} />
          <Typography variant="body2">No role assigned</Typography>
        </Box>
      );
    }

    if (roles.length === 1) {
      return (
        <Chip
          label={roles[0].label}
          size="small"
          sx={{
            paddingX: 1,
            paddingTop: 0.5,
            backgroundColor: '#2563eb !important',
            color: 'white',
            fontWeight: 500,
            alignItems: 'center',
          }}
        />
      );
    }

    if (roles.length) {
      return (
        <Chip
          label={`Roles (${roles.length})`}
          size="small"
          clickable
          onClick={(event) =>
            handleRoleChipClick(
              event,
              roles.map((r) => r.label)
            )
          }
          sx={{
            paddingX: 1,
            paddingTop: 0.5,
            backgroundColor: '#2563eb !important',
            color: 'white',
            fontWeight: 500,
            alignItems: 'center',
            cursor: 'pointer',
            '&:hover': {
              backgroundColor: '#1d4ed8 !important',
            },
          }}
        />
      );
    }

    return null;
  };

  // Function to generate state display
  const getStateDisplay = (states: StateList[]) => {
    if (states.length === 0) {
      return (
        <Typography variant="body2" color="text.secondary">
          None assigned
        </Typography>
      );
    }

    return states.map((state) => (
      <Chip
        key={state.stateUId}
        label={state.stateName}
        size="small"
        sx={{
          mr: 0.5,
          mb: 0.5,
          paddingX: 1,
          fontWeight: 500,
          backgroundColor: '#1d4ed8 !important',
          color: 'white',
        }}
      />
    ));
  };

  // Maps an invited user to the AllUsersModel structure
  function mapInvitedUserToAllUser(user: InvitedUsersType): AllUsersModel {
    const roleEntitiesCandidate = Array.isArray((user as any).role) ? (user as any).role : user.roleEntities;
    const normalizedRoles = Array.isArray(roleEntitiesCandidate) ? roleEntitiesCandidate : user.role ? [user.role] : [];

    return {
      uId: user.uId,
      name: user.email.split('@')[0], // Derive name from email
      role: normalizedRoles as any, // Keep raw roles for compatibility
      roles: normalizedRoles as any,
      roleEntities: roleEntitiesCandidate as any,
      currentRole: undefined, // current role can be chosen later if needed
      registeredOn: '', // Not registered yet
      email: user.email,
      stateList: user.assignedStates, // assignedStates = stateList equivalent
    };
  }

  if (isFetchingUsers) {
    return <ActiveUsersSkeleton />;
  }

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: 3,
        maxWidth: '100%',
        boxSizing: 'border-box',
        overflow: 'hidden',
        maxHeight: '68vh',
        display: 'flex',
        flexDirection: 'column',
        border: '1px solid #e5e7eb',
      }}
    >
      {invitedUsers.length > 0 ? (
        <TableContainer sx={{ maxHeight: '53rem', overflowY: 'auto' }}>
          <Table stickyHeader style={{ width: '100%', tableLayout: 'fixed' }}>
            <TableHead>
              <TableRow>
                <TableCell
                  width="30%"
                  sx={{
                    position: 'sticky',
                    top: 0,
                    backgroundColor: 'var(--grey-100)',
                    zIndex: 1,
                  }}
                >
                  USER EMAIL
                </TableCell>
                <TableCell
                  width="20%"
                  sx={{
                    position: 'sticky',
                    top: 0,
                    backgroundColor: 'var(--grey-100)',
                    zIndex: 1,
                  }}
                >
                  INVITED BY
                </TableCell>
                <TableCell
                  width="15%"
                  sx={{
                    position: 'sticky',
                    top: 0,
                    backgroundColor: '#f9fafb',
                    zIndex: 1,
                    fontWeight: 600,
                    fontSize: '0.75rem',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  INVITED AS (ROLE)
                </TableCell>
                <TableCell
                  width="20%"
                  sx={{
                    position: 'sticky',
                    top: 0,
                    backgroundColor: '#f9fafb',
                    zIndex: 1,
                    fontWeight: 600,
                    fontSize: '0.75rem',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  Status
                </TableCell>
                <TableCell
                  width="25%"
                  sx={{
                    position: 'sticky',
                    top: 0,
                    backgroundColor: '#f9fafb',
                    zIndex: 1,
                    fontWeight: 600,
                    fontSize: '0.75rem',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  STATES
                </TableCell>
                <TableCell
                  align="right"
                  width="10%"
                  sx={{
                    position: 'sticky',
                    top: 0,
                    backgroundColor: '#f9fafb',
                    zIndex: 1,
                    fontWeight: 600,
                    fontSize: '0.75rem',
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  ACTIONS
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {invitedUsers?.map((user) => (
                <TableRow key={user.uId} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar
                        sx={{
                          width: 32,
                          height: 32,
                          bgcolor: '#f3f4f6',
                          mr: 1,
                        }}
                      >
                        <Person fontSize="small" sx={{ color: '#6b7280' }} />
                      </Avatar>
                      <Typography>{user.email}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    {user.invitedByName
                      .split('.')
                      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
                      .join(' ')}
                  </TableCell>
                  <TableCell>{getMultipleRolesDisplay(mapInvitedUserToAllUser(user))}</TableCell>
                  <TableCell>{user.status.charAt(0).toUpperCase() + user.status.slice(1).toLowerCase()}</TableCell>
                  <TableCell>{getStateDisplay(user.assignedStates)}</TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => {
                        setSelectedUser(mapInvitedUserToAllUser(user));
                        setEditDialogOpen({
                          params: user.uId,
                          isOpen: true,
                        });
                      }}
                      sx={{
                        color: '#2563eb',
                        '&:hover': {
                          bgcolor: '#eff6ff',
                        },
                      }}
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => {
                        handleDeleteClick(user.uId, true);
                      }}
                      sx={{
                        color: '#ef4444',
                        '&:hover': {
                          bgcolor: '#fee2e2',
                        },
                      }}
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Box p={4} textAlign="center">
          <Typography color="text.secondary">No users found.</Typography>
        </Box>
      )}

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
            minWidth: 250,
            maxWidth: 350,
            borderRadius: 2,
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
            border: '1px solid #e5e7eb',
            backgroundColor: 'white',
          },
        }}
      >
        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5, color: '#111827' }}>
            User Roles
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {selectedUserRoles.map((role, index) => (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  p: 1,
                  borderRadius: 1,
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  minHeight: 40,
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 500, color: '#111827' }}>
                  {getRoleDisplayName(role)}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Popover>
    </Paper>
  );
};

export default InvitedUsers;
