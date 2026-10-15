// UserManagement.tsx
import React, { useEffect, useState } from 'react';
import DeleteDialog from '../ui/DeleteDailog';
import { Box, Tabs, Tab, Paper } from '@mui/material';
import FormDialog from '../ui/FormDialog';
import EditUserDialog from '../ui/EditUserDialog';
import { FieldConfig } from '../../models/FieldConfig';
import { useStore } from '../../store/useStore';
import { AllUsersModel, UserUpdateModel } from '../../models/AllUsers';
import { useSnackbar } from '../ui/SnackbarProvider';
import { assignUserStateAndRole } from '../../functions/userFunctions/assignUserStateAndRole';
import { deleteUserById } from '../../functions/userFunctions/deleteUserById';
import ActiveUsers from './ActiveUsers';
import InvitedUsers from './InvitedUsers';
import { deleteInvitedUserById } from '../../functions/userFunctions/deleteInvitedUserById';
import { updateInvitedUser } from '../../functions/userFunctions/updateInvitedUser';
import { usePermissions } from '../../hooks/usePermissions';
import { getAllRolePermissions } from '../../functions/roleFunctions/allrolesapis';

interface DialogInputs {
  params?: any;
  isOpen: boolean;
}
interface DeleteDialogInputs {
  isOpen: boolean;
  user?: AllUsersModel;
}

const UserManagement: React.FC = () => {
  const [editDialogOpen, setEditDialogOpen] = useState<DialogInputs>();
  const [editUserDialogOpen, setEditUserDialogOpen] = useState<boolean>(false);
  const [dialogMode, setDialogMode] = useState<'editRoles' | 'assignStates' | 'both'>('both');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<DeleteDialogInputs>({
    isOpen: false,
  });
  const [deleteDialogInvitedOpen, setDeleteInvitedDialogOpen] = useState<DeleteDialogInputs>({
    isOpen: false,
  });
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<0 | 1>(0);
  const [selectedUser, setSelectedUser] = useState<AllUsersModel>();
  const [loading, setLoading] = useState<{
    edit?: boolean;
    delete?: boolean;
  }>();
  const [roleOptions, setRoleOptions] = useState<{ label: string; value: string }[]>([]);
  const { states, fetchAllUsers, fetchAllInvitedUsers } = useStore();
  const { hasPermission } = usePermissions();
  const { showSnackbar } = useSnackbar();

  useEffect(() => {
    const run = async () => {
      await fetchAllUsers();
      await fetchAllInvitedUsers();
      try {
        const roles = await getAllRolePermissions();
        const options = roles.map((role) => ({
          label: role.roleName,
          value: role.uId || role.roleName,
        }));
        setRoleOptions(options);
      } catch (error) {
        console.error('Failed to load role options:', error);
      }
    };
    run();
  }, []);

  const handleConfirmDelete = async (uId: string, isInvited?: boolean) => {
    try {
      setLoading({ delete: true });
      await deleteUser(uId, isInvited || false);
    } catch (error) {
      console.error('Error deleting user:', error);
      showSnackbar('User could not be deleted!', 'error');
      setLoading({ delete: false });
    }
  };

  const handleCancelDelete = () => {
    setDeleteDialogOpen({ isOpen: false });
    setDeleteInvitedDialogOpen({ isOpen: false });
  };

  const handleDeleteClick = (uId: string, isInvited?: boolean) => {
    setUserToDelete(uId);
    if (isInvited) {
      setDeleteInvitedDialogOpen({ isOpen: true });
    } else {
      setDeleteDialogOpen({ isOpen: true });
    }
  };

  const normalizeRoleValue = (role: any): string => {
    if (!role) return '';
    if (typeof role === 'string') return role;
    if (typeof role === 'object') {
      return role.roleName || role.roleShortForm || role.roleCode || '';
    }
    return '';
  };

  const handleFormSubmit = async (formData: Record<string, any>) => {
    try {
      setLoading({ edit: true });

      if (activeTab === 0) {
        // Handle Active Users
        const roles = formData.roles || [formData.role];

        const metadata: UserUpdateModel = {
          rolesUIds: Array.isArray(roles) ? roles.map((r: any) => normalizeRoleValue(r)).filter(Boolean) : [normalizeRoleValue(roles)].filter(Boolean),
          stateList: formData.assignStates.map((state: any) => ({
            stateUId: state.uId,
            stateName: state.label,
          })),
          uId: editDialogOpen?.params,
        };
        const response = await assignUserStateAndRole(metadata);
        if (response) {
          showSnackbar('Changes saved successfully', 'success');
          setEditDialogOpen({ isOpen: false });
          await fetchAllUsers();
        }
      } else {
        // Handle Invited Users
        if (!selectedUser?.email) {
          showSnackbar('User email is missing. Cannot update invited user.', 'error');
          setLoading({ edit: false });
          return;
        }

        const roles = formData.roles || [formData.role];
        const normalizedRoles = Array.isArray(roles) ? roles.map((r: any) => normalizeRoleValue(r)).filter(Boolean) : [normalizeRoleValue(roles)].filter(Boolean);

        const payload = {
          ...selectedUser,
          email: selectedUser.email,
          rolesUIds: normalizedRoles,
          assignedStates: formData.assignStates.map((state: any) => ({
            stateName: state.label,
            stateUId: state.uId,
          })),
        };
        const response = await updateInvitedUser(payload);
        if (response) {
          showSnackbar('Changes saved successfully', 'success');
          setEditDialogOpen({ isOpen: false });
          await fetchAllInvitedUsers();
        }
      }
    } catch (error) {
      console.error('Error updating user:', error);
      showSnackbar("Couldn't save changes. Please try again", 'error');
    } finally {
      setLoading({ edit: false });
    }
  };

  const handleEditUserSubmit = async (formData: any) => {
    try {
      setLoading({ edit: true });

      if (activeTab === 0) {
        // Handle Active Users
        const metadata: UserUpdateModel = {
          rolesUIds: formData.roles.map((r: any) => normalizeRoleValue(r)).filter(Boolean),
          stateList: formData.assignStates,
          uId: selectedUser?.uId || '',
        };
        const response = await assignUserStateAndRole(metadata);
        if (response) {
          showSnackbar('Changes saved successfully', 'success');
          setEditUserDialogOpen(false);
          await fetchAllUsers();
        }
      } else {
        // Handle Invited Users
        if (!selectedUser?.email) {
          showSnackbar('User email is missing. Cannot update invited user.', 'error');
          setLoading({ edit: false });
          return;
        }

        const payload = {
          ...selectedUser,
          email: selectedUser.email,
          rolesUIds: formData.roles.map((r: any) => normalizeRoleValue(r)).filter(Boolean),
          assignedStates: formData.assignStates.map((state: any) => ({
            stateName: state.stateName,
            stateUId: state.stateUId,
          })),
        };
        const response = await updateInvitedUser(payload);
        if (response) {
          showSnackbar('Changes saved successfully', 'success');
          setEditUserDialogOpen(false);
          await fetchAllInvitedUsers();
        }
      }
    } catch (error) {
      console.error('Error updating user:', error);
      showSnackbar("Couldn't save changes. Please try again", 'error');
    } finally {
      setLoading({ edit: false });
    }
  };

  const deleteUser = async (uId: string, isInvited: boolean, showSuccessMessage: boolean = true) => {
    try {
      if (!isInvited) {
        await deleteUserById(uId);
        setDeleteDialogOpen({ isOpen: false });
        await fetchAllUsers();
      } else {
        await deleteInvitedUserById(uId);
        setDeleteInvitedDialogOpen({ isOpen: false });
        if (showSuccessMessage) {
          showSnackbar('Invited user deleted successfully!', 'success');
        }
        await fetchAllInvitedUsers();
      }
    } catch (error) {
      showSnackbar('User could not be deleted!', 'error');
    }
  };

  const handleDirectDelete = async (uId: string, isInvited?: boolean) => {
    await deleteUser(uId, isInvited || false);
  };

  const getRoleOptions = () => {
    const allRoles = roleOptions;
    if (!hasPermission('adminAccess')) {
      return allRoles.filter((role) => role.label.toLowerCase() !== 'admin');
    }
    return allRoles;
  };

  const editFields: FieldConfig[] = [
    {
      name: 'roles',
      label: 'Roles',
      type: 'checkbox',
      multiple: true,
      required: true,
      options: getRoleOptions(),
    },
    {
      name: 'assignStates',
      label: 'Assign States',
      type: 'chips',
      required: true,
      placeholder: 'Add...',
      options: [
        { label: 'Select All', uId: 'select-all' },
        ...states.map((state) => ({
          uId: state.uId,
          label: state.stateName,
        })),
      ],
    },
  ];

  return (
    <Box sx={{ p: 2, pt: 0 }}>
      {/* Enhanced Header Section */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2.5,
                  bgcolor: '#e0e7ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Box
                  component="svg"
                  sx={{ width: 24, height: 24, color: '#4f46e5' }}
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </Box>
              </Box>
              <Box>
                <Box
                  sx={{
                    fontSize: '1.875rem',
                    fontWeight: 700,
                    color: '#111827',
                    lineHeight: 1.2,
                  }}
                >
                  User Management
                </Box>
                <Box sx={{ fontSize: '0.938rem', color: '#6b7280', mt: 0.5 }}>
                  Manage active and invited users across your organization
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Enhanced Tabs */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: 3,
            border: '1px solid #e5e7eb',
            bgcolor: '#f9fafb',
            p: 0.75,
            display: 'inline-flex',
          }}
        >
          <Tabs
            value={activeTab}
            onChange={(_e, newValue) => setActiveTab(newValue)}
            sx={{
              minHeight: 'auto',
              '& .MuiTabs-indicator': {
                display: 'none',
              },
            }}
          >
            <Tab
              label="Active Users"
              value={0}
              sx={{
                minHeight: 'auto',
                py: 1.25,
                px: 3,
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.875rem',
                color: activeTab === 0 ? '#111827' : '#6b7280',
                bgcolor: activeTab === 0 ? 'white' : 'transparent',
                boxShadow: activeTab === 0 ? '0 1px 3px rgba(0, 0, 0, 0.1)' : 'none',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: activeTab === 0 ? 'white' : '#f3f4f6',
                },
              }}
            />
            <Tab
              label="Invited Users"
              value={1}
              sx={{
                minHeight: 'auto',
                py: 1.25,
                px: 3,
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.875rem',
                color: activeTab === 1 ? '#111827' : '#6b7280',
                bgcolor: activeTab === 1 ? 'white' : 'transparent',
                boxShadow: activeTab === 1 ? '0 1px 3px rgba(0, 0, 0, 0.1)' : 'none',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: activeTab === 1 ? 'white' : '#f3f4f6',
                },
              }}
            />
          </Tabs>
        </Paper>
      </Box>

      {/* Content Area */}
      <Box>
        {activeTab === 0 ? (
          <ActiveUsers
            setSelectedUser={setSelectedUser}
            handleDirectDelete={handleDirectDelete}
            setEditUserDialogOpen={setEditUserDialogOpen}
            setDialogMode={setDialogMode}
          />
        ) : (
          <InvitedUsers setSelectedUser={setSelectedUser} handleDeleteClick={handleDeleteClick} setEditDialogOpen={setEditDialogOpen} />
        )}
      </Box>

      {/* Dialogs */}
      <FormDialog
        key={selectedUser?.uId}
        open={editDialogOpen?.isOpen || false}
        title={`Assign Role and States to ${selectedUser?.name}`}
        fields={editFields}
        onClose={() => setEditDialogOpen({ isOpen: false })}
        onSubmit={handleFormSubmit}
        loading={loading?.edit}
        formData={{
          role: (() => {
            const normalizeRole = (role: any): string => {
              if (!role) return 'unassigned';
              if (typeof role === 'string') return role.toLowerCase();
              if (typeof role === 'object') {
                return (role.roleCode || role.roleShortForm || role.roleName || 'unassigned').toString().toLowerCase();
              }
              return 'unassigned';
            };

            if (Array.isArray(selectedUser?.role)) {
              return normalizeRole(selectedUser.role[0]);
            }
            return normalizeRole(selectedUser?.role);
          })(),
          roles: selectedUser?.roles || (Array.isArray(selectedUser?.role) ? selectedUser.role : [selectedUser?.role]),
          assignStates: selectedUser?.stateList.map((state: any) => ({
            uId: state.stateUId,
            label: state.stateName,
          })),
        }}
      />

      <EditUserDialog
        open={editUserDialogOpen}
        onClose={() => setEditUserDialogOpen(false)}
        onSubmit={handleEditUserSubmit}
        user={selectedUser}
        states={states.map((state) => ({
          stateUId: state.uId,
          stateName: state.stateName,
        }))}
        loading={loading?.edit}
        roleOptions={getRoleOptions()}
        mode={dialogMode}
      />

      <DeleteDialog open={deleteDialogOpen?.isOpen || false} title={`Delete User`} onConfirm={() => handleConfirmDelete(userToDelete || '')} onClose={handleCancelDelete} />

      <DeleteDialog open={deleteDialogInvitedOpen?.isOpen || false} title={`Delete Invited User`} onConfirm={() => handleConfirmDelete(userToDelete || '', true)} onClose={handleCancelDelete} />
    </Box>
  );
};

export default UserManagement;