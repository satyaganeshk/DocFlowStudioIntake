import React, { useState, useEffect } from 'react';
import { Box, Typography, Accordion, AccordionSummary, AccordionDetails, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, Stack, CircularProgress, Dialog, DialogTitle, DialogContent, TextField, IconButton, Checkbox, FormControlLabel, Tooltip, Paper, InputAdornment } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SaveIcon from '@mui/icons-material/Save';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import CodeIcon from '@mui/icons-material/Code';
import SchoolIcon from '@mui/icons-material/School';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { useSnackbar } from '../ui/SnackbarProvider';
import { RoleEntity } from '../../models/UserModel';
import { fetchAndStoreRoles } from '../../services/permissionService';
import { addRolePermission, updateRolePermission, deleteRolePermission } from '../../functions/roleFunctions/allrolesapis';
import { usePermissions } from '../../hooks/usePermissions';
import { buildPermissionCatalog, getPermissionMetadata } from '../../constants/permissions';

const roleIcons: Record<string, React.ReactNode> = {
  admin: <AdminPanelSettingsIcon />,
  dev: <CodeIcon />,
  tra: <SchoolIcon />,
  cca: <SchoolIcon />,
  manager: <SupervisorAccountIcon />,
  prod_role: <SupportAgentIcon />,
  unassigned: <SchoolIcon />,
};

const RoleManagement: React.FC = () => {
  const [rolesData, setRolesData] = useState<RoleEntity[]>([]);
  const [initialRolesData, setInitialRolesData] = useState<RoleEntity[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleShortForm, setNewRoleShortForm] = useState('');
  const [addPermissionDialogOpen, setAddPermissionDialogOpen] = useState(false);
  const [newPermissionAction, setNewPermissionAction] = useState('');
  const [newPermissionDisplayName, setNewPermissionDisplayName] = useState('');
  const [newPermissionAllowed, setNewPermissionAllowed] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRoles, setExpandedRoles] = useState<string[]>([]);
  const { showSnackbar } = useSnackbar();
  const { hasPermission } = usePermissions();

  const isAdmin = hasPermission('adminAccess');

  const toggleRole = (roleId: string) => {
    setExpandedRoles((prev) => (prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]));
  };

  // Filter roles based on search query
  const filteredRoles = rolesData.filter((role) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return role.roleName?.toLowerCase().includes(query) || role.roleShortForm?.toLowerCase().includes(query) || role.roleCode?.toLowerCase().includes(query) || role.permissions.some((p) => p.action?.toLowerCase().includes(query) || p.displayName?.toLowerCase().includes(query));
  });

  // Load roles from backend on mount
  const loadRoles = async () => {
    try {
      setLoading(true);
      const roles = await fetchAndStoreRoles();
      const normalizedRoles = roles.map((role) => ({
        ...role,
        permissions: buildPermissionCatalog(role.permissions || []),
      }));
      setRolesData(normalizedRoles);
      setInitialRolesData(JSON.parse(JSON.stringify(normalizedRoles))); // Deep copy
    } catch (error) {
      console.error('Error loading roles:', error);
      showSnackbar('Failed to load roles from backend.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  // Track changes
  useEffect(() => {
    setHasChanges(JSON.stringify(rolesData) !== JSON.stringify(initialRolesData));
  }, [rolesData, initialRolesData]);

  const handlePermissionToggle = (roleIndex: number, permissionIndex: number) => {
    const updatedRoles = [...rolesData];
    const role = updatedRoles[roleIndex];

    // Don't allow editing admin role
    if (role.permissions.some((p) => p.action === 'adminAccess' && p.allowed)) {
      showSnackbar('Admin role permissions cannot be modified.', 'warning');
      return;
    }

    updatedRoles[roleIndex].permissions[permissionIndex].allowed = !updatedRoles[roleIndex].permissions[permissionIndex].allowed;
    setRolesData(updatedRoles);
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Find which roles changed and update them via backend API
      const changedRoles = rolesData.filter((role, index) => {
        return JSON.stringify(role) !== JSON.stringify(initialRolesData[index]);
      });

      // Update each changed role via backend API
      for (const role of changedRoles) {
        if (role.uId) {
          await updateRolePermission(role);
        }
      }

      showSnackbar('Role permissions saved successfully!', 'success');

      // Reload from backend to ensure sync
      await loadRoles();
      setHasChanges(false);
    } catch (error) {
      console.error('Error saving roles:', error);
      showSnackbar('Failed to save role permissions.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRole = async () => {
    try {
      if (!newRoleName.trim() || !newRoleShortForm.trim()) {
        showSnackbar('Role name and short form are required.', 'warning');
        return;
      }

      setSaving(true);
      const defaultPermissions = buildPermissionCatalog([]);
      await addRolePermission({
        roleName: newRoleName.trim(),
        roleShortForm: newRoleShortForm.trim(),
        permissions: defaultPermissions.map((permission) => ({ ...permission, allowed: false })),
      });

      showSnackbar('Role added successfully!', 'success');
      setAddDialogOpen(false);
      setNewRoleName('');
      setNewRoleShortForm('');

      // Reload roles from backend
      await loadRoles();
    } catch (error) {
      console.error('Error adding role:', error);
      showSnackbar('Failed to add role.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async (roleUId: string) => {
    try {
      if (!roleUId) {
        showSnackbar('Cannot delete role without uId.', 'warning');
        return;
      }

      if (!confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
        return;
      }

      setSaving(true);
      await deleteRolePermission(roleUId);
      showSnackbar('Role deleted successfully!', 'success');

      // Reload roles from backend
      await loadRoles();
    } catch (error) {
      console.error('Error deleting role:', error);
      showSnackbar('Failed to delete role.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPermission = () => {
    if (!newPermissionAction.trim() || !newPermissionDisplayName.trim()) {
      showSnackbar('Permission action and display name are required.', 'warning');
      return;
    }

    setRolesData((prev) => {
      const action = newPermissionAction.trim();
      const displayName = newPermissionDisplayName.trim();
      const alreadyInAllRoles = prev.every((role) => role.permissions.some((p) => p.action === action));

      if (alreadyInAllRoles) {
        showSnackbar('Permission action already exists for all roles.', 'warning');
        return prev;
      }

      return prev.map((role) => {
        const exists = role.permissions.some((p) => p.action === action);
        if (exists) return role;

        return {
          ...role,
          permissions: [
            ...role.permissions,
            {
              action,
              displayName,
              allowed: newPermissionAllowed,
              stateUId: '',
            },
          ],
        };
      });
    });

    setAddPermissionDialogOpen(false);
  };

  const getPermissionCount = (role: RoleEntity) => {
    const allowed = role.permissions.filter((p) => p.allowed).length;
    const total = role.permissions.length;
    return { allowed, total };
  };

  const isAdminRole = (role: RoleEntity) => {
    return role.permissions.some((p) => p.action === 'adminAccess' && p.allowed);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2 }}>
        <CircularProgress size={60} thickness={4} />
        <Typography variant="h6" color="text.secondary">
          Loading roles and permissions...
        </Typography>
      </Box>
    );
  }

  // Calculate statistics
  const totalRoles = rolesData.length;
  const totalPermissions = rolesData.reduce((sum, role) => sum + role.permissions.length, 0);
  const activePermissions = rolesData.reduce((sum, role) => sum + role.permissions.filter((p) => p.allowed).length, 0);
  const adminRoles = rolesData.filter((role) => isAdminRole(role)).length;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'white' }}>
      {/* Header Section */}
      <Box sx={{ bgcolor: 'white', borderBottom: '1px solid #e5e7eb' }}>
        <Box sx={{  mx: 'auto', px: 3, py: 4 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
            <Box>
              <Typography variant="h4" sx={{ fontSize: '1.5rem', fontWeight: 600, color: '#111827', mb: 0.5 }}>
                Role & Permission Management
              </Typography>
              <Typography variant="body2" sx={{ color: '#6b7280', fontSize: '0.875rem' }}>
                Configure role-based access control and manage user permissions
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.5} flexWrap="wrap">
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={loadRoles}
                disabled={saving}
                sx={{
                  minWidth: 120,
                  color: '#000000',
                  borderColor: '#d1d5db',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  '&:hover': {
                    borderColor: '#9ca3af',
                  },
                }}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setAddDialogOpen(true)}
                disabled={!isAdmin || saving}
                sx={{
                  minWidth: 120,
                  bgcolor: '#111827',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  '&:hover': {
                    bgcolor: '#1f2937',
                  },
                }}
              >
                Add Role
              </Button>
              {hasChanges && (
                <Button
                  variant="contained"
                  startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                  onClick={handleSave}
                  disabled={saving}
                  sx={{
                    minWidth: 140,
                    bgcolor: '#2563eb',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    '&:hover': {
                      bgcolor: '#1d4ed8',
                    },
                  }}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              )}
            </Stack>
          </Stack>
        </Box>
      </Box>

      <Box sx={{  mx: 'auto', px: 3, py: 4 }}>
        {/* Statistics Dashboard */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr 1fr' },
            gap: 2,
            mb: 3,
          }}
        >
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 3,
              border: '1px solid',
              borderColor: '#e5e7eb',
              bgcolor: 'white',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: '#f3f4f6',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AdminPanelSettingsIcon sx={{ fontSize: 20, color: '#374151' }} />
              </Box>
              <Typography variant="caption" sx={{ fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Total Roles
              </Typography>
            </Box>
            <Typography variant="h3" fontWeight="600" sx={{ color: '#111827' }}>
              {totalRoles}
            </Typography>
          </Paper>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 3,
              border: '1px solid',
              borderColor: '#e5e7eb',
              bgcolor: 'white',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: '#f3f4f6',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <SupervisorAccountIcon sx={{ fontSize: 20, color: '#374151' }} />
              </Box>
              <Typography variant="caption" sx={{ fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Admin Roles
              </Typography>
            </Box>
            <Typography variant="h3" fontWeight="600" sx={{ color: '#111827' }}>
              {adminRoles}
            </Typography>
          </Paper>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 3,
              border: '1px solid',
              borderColor: '#e5e7eb',
              bgcolor: 'white',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: '#f3f4f6',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CancelIcon sx={{ fontSize: 20, color: '#374151' }} />
              </Box>
              <Typography variant="caption" sx={{ fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Total Permissions
              </Typography>
            </Box>
            <Typography variant="h3" fontWeight="600" sx={{ color: '#111827' }}>
              {totalPermissions}
            </Typography>
          </Paper>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 3,
              border: '1px solid',
              borderColor: '#e5e7eb',
              bgcolor: 'white',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: '#eff6ff',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircleIcon sx={{ fontSize: 20, color: '#2563eb' }} />
              </Box>
              <Typography variant="caption" sx={{ fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Active
              </Typography>
            </Box>
            <Typography variant="h3" fontWeight="600" sx={{ color: '#111827' }}>
              {activePermissions}
            </Typography>
          </Paper>
        </Box>

        {/* Search Bar */}
        <Box sx={{ mb: 3 }}>
          <TextField
            fullWidth
            placeholder="Search roles or permissions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            variant="outlined"
            size="medium"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#9ca3af' }} />
                </InputAdornment>
              ),
              endAdornment: searchQuery && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchQuery('')}>
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
              sx: {
                borderRadius: 3,
                bgcolor: 'white',
                border: '1px solid #e5e7eb',
                '& fieldset': {
                  border: 'none',
                },
                '&:hover': {
                  border: '1px solid #d1d5db',
                },
                '&.Mui-focused': {
                  border: '1px solid #2563eb',
                  boxShadow: '0 0 0 3px rgba(37, 99, 235, 0.1)',
                },
              },
            }}
          />
        </Box>

        {/* Roles List */}
        {filteredRoles.length === 0 ? (
          <Box sx={{ p: 6, borderRadius: 3, border: '1px solid #e5e7eb', bgcolor: 'white', textAlign: 'center' }}>
            <SearchIcon sx={{ fontSize: 64, color: '#d1d5db', mb: 2 }} />
            <Typography variant="h6" sx={{ color: '#6b7280', mb: 1 }}>
              No roles found
            </Typography>
            <Typography variant="body2" sx={{ color: '#9ca3af' }}>
              {searchQuery ? 'Try adjusting your search terms' : 'Click "Add Role" to create your first role'}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {filteredRoles.map((role, roleIndex) => {
              const { allowed, total } = getPermissionCount(role);
              const isRoleAdmin = isAdminRole(role);
              const permissionPercentage = total > 0 ? Math.round((allowed / total) * 100) : 0;
              const isExpanded = expandedRoles.includes(role.uId || role.roleCode || '');

              return (
                <Accordion
                  key={role.roleCode}
                  expanded={isExpanded}
                  onChange={() => toggleRole(role.uId || role.roleCode || '')}
                  sx={{
                    boxShadow: 'none',
                    borderRadius: '12px !important',
                    overflow: 'hidden',
                    border: '1px solid #e5e7eb',
                    '&:before': { display: 'none' },
                    bgcolor: 'white',
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMoreIcon sx={{ color: '#9ca3af' }} />}
                    sx={{
                      backgroundColor: 'white',
                      '&:hover': { backgroundColor: '#f9fafb' },
                      transition: 'all 0.2s',
                      minHeight: 80,
                      px: 3,
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={2} flex={1}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 48,
                          height: 48,
                          borderRadius: 2,
                          bgcolor: isRoleAdmin ? '#111827' : '#f3f4f6',
                          color: isRoleAdmin ? 'white' : '#374151',
                        }}
                      >
                        {roleIcons[role.roleCode || ''] || <AdminPanelSettingsIcon sx={{ fontSize: 24 }} />}
                      </Box>
                      <Box flex={1}>
                        <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
                          <Typography variant="h6" fontWeight="600" sx={{ fontSize: '1rem', color: '#111827' }}>
                            {role.roleName}
                          </Typography>
                          {isRoleAdmin && (
                            <Box
                              sx={{
                                px: 1,
                                py: 0.25,
                                bgcolor: '#111827',
                                color: 'white',
                                borderRadius: 1,
                                fontSize: '0.625rem',
                                fontWeight: 600,
                                letterSpacing: '0.05em',
                              }}
                            >
                              ADMIN
                            </Box>
                          )}
                        </Stack>
                        <Stack direction="row" alignItems="center" spacing={2}>
                          <Typography variant="body2" sx={{ color: '#6b7280', fontWeight: 500, fontSize: '0.875rem' }}>
                            {role.roleShortForm} • {allowed} of {total} permissions
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box
                              sx={{
                                width: 96,
                                height: 6,
                                bgcolor: '#e5e7eb',
                                borderRadius: 1,
                                overflow: 'hidden',
                              }}
                            >
                              <Box
                                sx={{
                                  width: `${permissionPercentage}%`,
                                  height: '100%',
                                  bgcolor: '#2563eb',
                                  transition: 'width 0.3s',
                                }}
                              />
                            </Box>
                            <Typography variant="caption" sx={{ fontWeight: 600, color: '#6b7280', fontSize: '0.75rem' }}>
                              {permissionPercentage}%
                            </Typography>
                          </Box>
                        </Stack>
                      </Box>
                      <Box
                        sx={{
                          px: 1.5,
                          py: 0.5,
                          bgcolor: '#f3f4f6',
                          color: '#111827',
                          borderRadius: 2,
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          minWidth: 60,
                          textAlign: 'center',
                        }}
                      >
                        {allowed}/{total}
                      </Box>
                      {isAdmin && role.uId && !isRoleAdmin && (
                        <Tooltip title="Delete Role">
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRole(role.uId!);
                            }}
                            disabled={saving}
                            sx={{
                              color: '#9ca3af',
                              '&:hover': {
                                color: '#ef4444',
                                bgcolor: '#fee2e2',
                              },
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails sx={{ p: 0 }}>
                    <TableContainer sx={{ bgcolor: 'white' }}>
                      <Table>
                        <TableHead>
                          <TableRow
                            sx={{
                              bgcolor: '#f9fafb',
                              '& .MuiTableCell-head': {
                                fontWeight: 600,
                                fontSize: '0.75rem',
                                color: '#6b7280',
                                py: 1.5,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                              },
                            }}
                          >
                            <TableCell sx={{ pl: 3 }}>Permission</TableCell>
                            <TableCell align="center">Status</TableCell>
                            <TableCell align="center">Toggle</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {role.permissions.map((permission, permIndex) => {
                            const metadata = getPermissionMetadata(permission.action);
                            return (
                              <TableRow
                                key={permission.action}
                                sx={{
                                  '&:hover': { bgcolor: '#f9fafb' },
                                  transition: 'background-color 0.2s',
                                  '&:last-child td': { borderBottom: 0 },
                                }}
                              >
                                <TableCell sx={{ pl: 3, py: 2 }}>
                                  <Tooltip title={metadata?.description}>
                                    <Stack direction="row" alignItems="center" spacing={1.5}>
                                      {permission.allowed ? <CheckCircleIcon sx={{ color: '#16a34a', fontSize: 16 }} /> : <CancelIcon sx={{ color: '#d1d5db', fontSize: 16 }} />}
                                      <Typography variant="body2" sx={{ fontWeight: 500, color: '#111827' }}>
                                        {metadata?.displayName || permission.displayName}
                                      </Typography>
                                    </Stack>
                                  </Tooltip>
                                </TableCell>
                                <TableCell align="center" sx={{ py: 2 }}>
                                  <Box
                                    sx={{
                                      display: 'inline-flex',
                                      px: 1.5,
                                      py: 0.5,
                                      bgcolor: permission.allowed ? '#f0fdf4' : '#f3f4f6',
                                      color: permission.allowed ? '#15803d' : '#4b5563',
                                      borderRadius: 20,
                                      fontSize: '0.75rem',
                                      fontWeight: 500,
                                    }}
                                  >
                                    {permission.allowed ? 'Enabled' : 'Disabled'}
                                  </Box>
                                </TableCell>
                                <TableCell align="center" sx={{ py: 2 }}>
                                  <Box
                                    onClick={() => !isRoleAdmin && handlePermissionToggle(roleIndex, permIndex)}
                                    sx={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      width: 44,
                                      height: 24,
                                      borderRadius: 12,
                                      bgcolor: permission.allowed ? '#2563eb' : '#e5e7eb',
                                      cursor: isRoleAdmin ? 'not-allowed' : 'pointer',
                                      opacity: isRoleAdmin ? 0.5 : 1,
                                      transition: 'all 0.2s',
                                      position: 'relative',
                                      '&:hover': isRoleAdmin
                                        ? {}
                                        : {
                                            bgcolor: permission.allowed ? '#1d4ed8' : '#d1d5db',
                                          },
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        width: 16,
                                        height: 16,
                                        borderRadius: '50%',
                                        bgcolor: 'white',
                                        position: 'absolute',
                                        left: permission.allowed ? 24 : 4,
                                        transition: 'left 0.2s',
                                      }}
                                    />
                                  </Box>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    {isRoleAdmin && (
                      <Box
                        sx={{
                          p: 2,
                          bgcolor: '#f9fafb',
                          borderTop: '1px solid #e5e7eb',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.5,
                        }}
                      >
                        <AdminPanelSettingsIcon sx={{ color: '#6b7280', fontSize: 16 }} />
                        <Typography variant="body2" sx={{ color: '#6b7280', fontSize: '0.875rem' }}>
                          Admin roles have unrestricted access and cannot be modified.
                        </Typography>
                      </Box>
                    )}
                  </AccordionDetails>
                </Accordion>
              );
            })}
          </Box>
        )}

        {/* Add Role Dialog */}
        <Dialog
          open={addDialogOpen}
          onClose={() => !saving && setAddDialogOpen(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: 4,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            },
          }}
        >
          <DialogTitle
            sx={{
              px: 3,
              py: 2.5,
              borderBottom: '1px solid #e5e7eb',
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#111827', fontSize: '1.25rem' }}>
              Create New Role
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ p: 3, mt: 2 }}>
            <Stack spacing={2}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 500, color: '#374151', mb: 1 }}>
                  Role Name
                </Typography>
                <TextField
                  fullWidth
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g., Transaction Trainer"
                  required
                  variant="outlined"
                  size="medium"
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      fontSize: '0.875rem',
                      '& fieldset': {
                        borderColor: '#e5e7eb',
                      },
                      '&:hover fieldset': {
                        borderColor: '#d1d5db',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#2563eb',
                        borderWidth: '1px',
                      },
                    },
                  }}
                />
              </Box>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 500, color: '#374151', mb: 1 }}>
                  Role Short Form
                </Typography>
                <TextField
                  fullWidth
                  value={newRoleShortForm}
                  onChange={(e) => setNewRoleShortForm(e.target.value)}
                  placeholder="e.g., TRA"
                  required
                  variant="outlined"
                  size="medium"
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      fontSize: '0.875rem',
                      '& fieldset': {
                        borderColor: '#e5e7eb',
                      },
                      '&:hover fieldset': {
                        borderColor: '#d1d5db',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#2563eb',
                        borderWidth: '1px',
                      },
                    },
                  }}
                />
              </Box>
              <Box sx={{ p: 2, bgcolor: '#eff6ff', borderRadius: 2, border: '1px solid #dbeafe' }}>
                <Typography variant="caption" sx={{ color: '#1e40af', fontSize: '0.75rem' }}>
                  The new role will be created with default permissions. You can customize them after creation.
                </Typography>
              </Box>
            </Stack>
          </DialogContent>
          <Box sx={{ px: 3, py: 2, bgcolor: '#f9fafb', borderTop: '1px solid #e5e7eb', display: 'flex', gap: 1.5, justifyContent: 'flex-end' }}>
            <Button
              onClick={() => setAddDialogOpen(false)}
              disabled={saving}
              variant="outlined"
              sx={{
                minWidth: 100,
                color: '#374151',
                borderColor: '#d1d5db',
              }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleAddRole}
              disabled={saving || !newRoleName.trim() || !newRoleShortForm.trim()}
              startIcon={saving ? <CircularProgress size={20} color="inherit" /> : null}
              sx={{
                minWidth: 120,
                bgcolor: '#111827',
                '&:hover': {
                  bgcolor: '#1f2937',
                },
              }}
            >
              {saving ? 'Creating...' : 'Create Role'}
            </Button>
          </Box>
        </Dialog>

        {/* Add Permission Dialog */}
        <Dialog
          open={addPermissionDialogOpen}
          onClose={() => !saving && setAddPermissionDialogOpen(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: 4,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            },
          }}
        >
          <DialogTitle
            sx={{
              px: 3,
              py: 2.5,
              borderBottom: '1px solid #e5e7eb',
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600, color: '#111827', fontSize: '1.25rem' }}>
              Add New Permission
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ p: 3, mt: 2 }}>
            <Stack spacing={2}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 500, color: '#374151', mb: 1 }}>
                  Permission Action
                </Typography>
                <TextField
                  fullWidth
                  value={newPermissionAction}
                  onChange={(e) => setNewPermissionAction(e.target.value)}
                  placeholder="e.g., accessAllStates"
                  required
                  variant="outlined"
                  size="medium"
                  helperText="Unique identifier for this permission"
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      fontSize: '0.875rem',
                      '& fieldset': {
                        borderColor: '#e5e7eb',
                      },
                      '&:hover fieldset': {
                        borderColor: '#d1d5db',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#2563eb',
                        borderWidth: '1px',
                      },
                    },
                  }}
                />
              </Box>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 500, color: '#374151', mb: 1 }}>
                  Display Name
                </Typography>
                <TextField
                  fullWidth
                  value={newPermissionDisplayName}
                  onChange={(e) => setNewPermissionDisplayName(e.target.value)}
                  placeholder="e.g., Access All States"
                  required
                  variant="outlined"
                  size="medium"
                  helperText="Human-readable name shown in the UI"
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      fontSize: '0.875rem',
                      '& fieldset': {
                        borderColor: '#e5e7eb',
                      },
                      '&:hover fieldset': {
                        borderColor: '#d1d5db',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#2563eb',
                        borderWidth: '1px',
                      },
                    },
                  }}
                />
              </Box>
              <Box sx={{ p: 2, bgcolor: '#f3f4f6', borderRadius: 2 }}>
                <FormControlLabel
                  control={<Checkbox checked={newPermissionAllowed} onChange={(e) => setNewPermissionAllowed(e.target.checked)} sx={{ color: '#16a34a' }} />}
                  label={
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#374151' }}>
                      Enable this permission by default
                    </Typography>
                  }
                />
              </Box>
            </Stack>
          </DialogContent>
          <Box sx={{ px: 3, py: 2, bgcolor: '#f9fafb', borderTop: '1px solid #e5e7eb', display: 'flex', gap: 1.5, justifyContent: 'flex-end' }}>
            <Button
              onClick={() => setAddPermissionDialogOpen(false)}
              disabled={saving}
              variant="outlined"
              sx={{
                minWidth: 100,
                color: '#374151',
                borderColor: '#d1d5db',
                '&:hover': {
                  borderColor: '#9ca3af',
                  bgcolor: '#f9fafb',
                },
              }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleAddPermission}
              disabled={saving || !newPermissionAction.trim() || !newPermissionDisplayName.trim()}
              sx={{
                minWidth: 140,
                bgcolor: '#111827',
                '&:hover': {
                  bgcolor: '#1f2937',
                },
              }}
            >
              Add Permission
            </Button>
          </Box>
        </Dialog>
      </Box>
    </Box>
  );
};

export default RoleManagement;
