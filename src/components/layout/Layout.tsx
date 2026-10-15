import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Box, Toolbar, Typography, Breadcrumbs, Link, Avatar, IconButton, MenuItem, Select, FormControl, Tooltip, Menu, ListItemText, Button } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { UserRoles, useGlobalStore, useTabStore } from '../../store/useStore';
import DefaultAvatar from '../common/ProfilePhoto';
import PersonIcon from '@mui/icons-material/Person';
import { getRoleDisplayName } from '../../utils/roleUtils';
import { LocalStorageHelper } from '../../utils/localStorageHelper';
import { getAllEscalations } from '../../functions/escalationFunctions/getAllEscalations';

interface MainLayoutProps {
  children: React.ReactNode;
  showBreadcrumbs?: boolean;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, showBreadcrumbs = true }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();

  const { currentState, currentStateUid, currentDocument, documents, currentVersion, currentDocumentVersionUid, versions, documentMetadata, fetchDocumentVersions, fetchDocumentTypes, setCurrentState, setCurrentStateUid } = useTabStore();

  const { userFromApi, states, getAvailableRoles, hasMultipleRoles, isFetchingUsers } = useGlobalStore();
  const [role, setRole] = useState<UserRoles>(() => {
    const toRoleName = (roleValue: any): string => {
      if (!roleValue) return '';
      if (typeof roleValue === 'string') return roleValue;
      if (typeof roleValue === 'object') {
        return roleValue.roleName || roleValue.roleShortForm || roleValue.roleCode || '';
      }
      return '';
    };

    if (userFromApi?.currentRole) {
      const current = toRoleName(userFromApi.currentRole);
      if (current) return current as UserRoles;
    }

    if (userFromApi?.roleEntities?.length) {
      const firstRoleName = userFromApi.roleEntities[0]?.roleName;
      if (firstRoleName) return firstRoleName as UserRoles;
    }

    if (Array.isArray(userFromApi?.role) && userFromApi.role.length > 0) {
      const roleName = toRoleName(userFromApi.role[0]);
      if (roleName) return roleName as UserRoles;
    }

    if (userFromApi?.role && !Array.isArray(userFromApi.role)) {
      const roleName = toRoleName(userFromApi.role);
      if (roleName) return roleName as UserRoles;
    }

    return 'unassigned';
  });
  const [isEditingRole, setIsEditingRole] = useState(false);
  const previousRoleRef = useRef<UserRoles | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const [escalationData, setEscalationData] = useState<{
    stateName: string;
    documentName: string;
    versionUId: string;
    stateUId: string;
    documentTypeUId: string;
    versionNumber: number | null;
  } | null>(null);

  const availableRoles = getAvailableRoles();
  const userHasMultipleRoles = hasMultipleRoles();

  // Update role when user data changes
  useEffect(() => {
    if (userFromApi && availableRoles.length > 0) {
      if (!role || !availableRoles.includes(role)) {
        setRole(availableRoles[0]);
      }
    }
  }, [userFromApi, availableRoles, role]);

  const handleLogout = () => {
    // Preserve SkySlope data
    const skyslopeData = localStorage.getItem('skyslope-form-data');

    // Clear localStorage
    localStorage.clear();

    // Restore SkySlope data if it exists
    if (skyslopeData) {
      localStorage.setItem('skyslope-form-data', skyslopeData);
    }

    sessionStorage.clear();
    useTabStore.getState().resetTabState();
    window.location.reload();
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setIsEditingRole(false);
  };

  const handleRoleChange = () => {
    setIsEditingRole(true);
  };

  const handleLogoutClick = () => {
    handleMenuClose();
    handleLogout();
  };

  useEffect(() => {
    if (!role) return;

    if (previousRoleRef.current !== role) {
      previousRoleRef.current = role;
      LocalStorageHelper.setUserRole(role);
      useGlobalStore
        .getState()
        .changeRole(role)
        .catch((error) => {
          console.error('Error changing role:', error);
        });
    }
  }, [role]);

  // Check for both possible Synced List URL patterns
  const isSyncedList = window.location.pathname.includes('/syncedData') || window.location.pathname.includes('/syncedList');

  // Get state information from URL parameters or store
  const getStateInfo = () => {
    // For test-editor route, get state info from URL params
    if (location.pathname.includes('/test-editor/') && params.stateUId) {
      const stateFromUrl = states.find((state) => state.uId === params.stateUId);
      return {
        stateName: stateFromUrl?.stateName || 'Unknown State',
        stateUId: params.stateUId,
      };
    }

    // For documents and versions routes, get state info from URL params
    if ((location.pathname.includes('/documents/') || location.pathname.includes('/versions/')) && params.stateId) {
      const stateFromUrl = states.find((state) => state.uId === params.stateId);
      return {
        stateName: stateFromUrl?.stateName || 'Unknown State',
        stateUId: params.stateId,
      };
    }

    // For other routes, use store values
    return {
      stateName: currentState,
      stateUId: currentStateUid,
    };
  };

  const { stateName, stateUId } = getStateInfo();

  // Get document name from versions or documents array
  // PRIORITY: Use URL parameters first to prevent cross-tab conflicts
  const getDocumentName = () => {
    // 1. For test-editor route, use versionId from URL params (highest priority)
    if (location.pathname.includes('/test-editor/') && params.versionId) {
      // 1a. Try to get from versions array first (most reliable for test-editor)
      if (versions.length > 0) {
        const version = versions.find((v) => v.uId === params.versionId);
        if (version?.DocumentName) {
          return version.DocumentName;
        }
      }

      // 1b. Try using pdfDocumentTypeUId from documentMetadata
      if (documentMetadata?.pdfDocumentTypeUId && documents.length > 0) {
        const document = documents.find((d) => d.uId === documentMetadata.pdfDocumentTypeUId);
        if (document?.documentName) {
          return document.documentName;
        }
      }

      // 1c. Use documentName directly from documentMetadata if available
      if (documentMetadata?.documentName) {
        return documentMetadata.documentName;
      }

      // Only show loading if we don't have any metadata yet
      if (!documentMetadata) {
        return 'Loading...';
      }
      if (versions.length > 0) {
        const version = versions.find((v) => v.uId === params.versionId);
        if (version?.DocumentName) {
          return version.DocumentName;
        }
      }

      // If we have metadata but no name found, return null to hide breadcrumb
      return null;
    }

    // 2. For documents/versions routes, use documentId from URL params
    if (location.pathname.includes('/documents/') && params.documentId) {
      // Try documents array first
      if (documents.length > 0) {
        const document = documents.find((d) => d.uId === params.documentId);
        if (document?.documentName) {
          return document.documentName;
        }
      }
      // Fall back to versions array — VersionListPage fetches versions on mount
      if (versions.length > 0) {
        const name = versions[0]?.DocumentName;
        if (name) return name;
      }
      // Nothing loaded yet
      return 'Loading...';
    }

    // 3. Try using pdfDocumentTypeUId from documentMetadata (reliable source)
    if (documentMetadata?.pdfDocumentTypeUId && documents.length > 0) {
      const document = documents.find((d) => d.uId === documentMetadata.pdfDocumentTypeUId);
      if (document?.documentName) {
        return document.documentName;
      }
    }

    // 4. Use documentName directly from documentMetadata if available
    if (documentMetadata?.documentName) {
      return documentMetadata.documentName;
    }

    // 5. Try to get from versions array using currentDocumentVersionUid (store fallback)
    if (currentDocumentVersionUid && versions.length > 0) {
      const version = versions.find((v) => v.uId === currentDocumentVersionUid);
      if (version?.DocumentName) {
        return version.DocumentName;
      }
    }

    // 6. Fallback to documents array using currentDocument (store fallback)
    if (currentDocument && documents.length > 0) {
      const document = documents.find((d) => d.uId === currentDocument);
      if (document?.documentName) {
        return document.documentName;
      }
    }

    return null;
  };

  const documentName = getDocumentName();

  // Update store state when URL parameters change
  useEffect(() => {
    if ((location.pathname.includes('/documents/') || location.pathname.includes('/versions/')) && params.stateId) {
      const stateFromUrl = states.find((state) => state.uId === params.stateId);
      if (stateFromUrl && stateFromUrl.stateName !== currentState) {
        setCurrentState(stateFromUrl.stateName);
        setCurrentStateUid(params.stateId);
      }
    }
  }, [location.pathname, params.stateId, states, currentState, setCurrentState, setCurrentStateUid]);

  // Fetch documents list when directly navigating to /documents/:documentId/:stateId with empty store
  useEffect(() => {
    if (!location.pathname.includes('/documents/') || !params.documentId || !params.stateId) return;
    if (documents.some((d) => d.uId === params.documentId)) return;

    fetchDocumentTypes({
      page: 1,
      pageSize: 1000,
      Searchquery: '',
      filter: { uId: params.stateId as string },
    }).catch((error) => {
      console.error('Error fetching documents for breadcrumb:', error);
    });
  }, [params.documentId, params.stateId, location.pathname]);

  // Fetch document versions when documentMetadata has pdfDocumentTypeUId but document name not found
  useEffect(() => {
    const fetchVersionsForBreadcrumb = async () => {
      // Only fetch if we're on test-editor route and have documentMetadata
      if (!location.pathname.includes('/test-editor/') || !documentMetadata?.pdfDocumentTypeUId) {
        return;
      }

      const stateId = params.stateUId || currentStateUid;
      if (!stateId) {
        return;
      }

      // Check if we need to fetch - if document is not in documents array or versions is empty
      const documentExists = documents.some((d) => d.uId === documentMetadata.pdfDocumentTypeUId);
      const versionExists = versions.some((v) => v.uId === params.versionId);

      if (!documentExists || !versionExists) {
        try {
          await fetchDocumentVersions(documentMetadata.pdfDocumentTypeUId, stateId);
        } catch (error) {
          console.error('Error fetching document versions for breadcrumb:', error);
        }
      }
    };

    fetchVersionsForBreadcrumb();
  }, [documentMetadata?.pdfDocumentTypeUId, params.versionId, params.stateUId, currentStateUid, location.pathname]);

  // Check if we're on the test-editor route
  const isTestEditorRoute = location.pathname.includes('/test-editor/');

  // Check if we're on the escalations route
  const isEscalationsRoute = location.pathname === '/escalations';

  // Check if we came from escalations
  const fromEscalations = (location.state as any)?.fromEscalations || (isTestEditorRoute && sessionStorage.getItem('fromEscalations') === 'true') || false;

  // Store fromEscalations flag in sessionStorage when navigating from escalations
  useEffect(() => {
    if (isTestEditorRoute && (location.state as any)?.fromEscalations) {
      sessionStorage.setItem('fromEscalations', 'true');
    } else if (isEscalationsRoute) {
      // Clear the flag when on escalations page
      sessionStorage.removeItem('fromEscalations');
    }
  }, [isTestEditorRoute, isEscalationsRoute, location.state]);

  useEffect(() => {
    const fetchEscalationData = async () => {
      if (isTestEditorRoute && fromEscalations && params.versionId && params.stateUId && userFromApi) {
        try {
          // Helper to normalize role (can be string or RoleEntity object)
          const normalizeRole = (role: any): string => {
            if (!role) return '';
            if (typeof role === 'string') return role;
            if (typeof role === 'object') {
              return (role.roleCode || role.roleShortForm || role.roleName || '').toString();
            }
            return '';
          };

          const currentRoleValue = userFromApi.currentRole || (Array.isArray(userFromApi.role) ? userFromApi.role[0] : userFromApi.role);
          const userRole = normalizeRole(currentRoleValue);

          if (!userRole) return;

          // Fetch all escalations to find the matching one
          const response = await getAllEscalations(userRole, 1, 100);

          if (response && response.success && response.data) {
            const escalations = response.data.data || [];
            const matchingEscalation = escalations.find((esc: any) => esc.versionUId === params.versionId && esc.stateUId === params.stateUId);

            if (matchingEscalation) {
              // Get version number from versions array
              const version = versions.find((v) => v.uId === params.versionId);
              const versionNumber = version?.versionNumber || null;

              setEscalationData({
                stateName: matchingEscalation.stateName || 'Unknown State',
                documentName: matchingEscalation.documentName || 'Unknown Document',
                versionUId: matchingEscalation.versionUId,
                stateUId: matchingEscalation.stateUId,
                documentTypeUId: matchingEscalation.documentTypeUId || '',
                versionNumber: versionNumber,
              });
            }
          }
        } catch (error) {
          console.error('Error fetching escalation data:', error);
        }
      } else if (!fromEscalations && !isTestEditorRoute) {
        setEscalationData(null);
      }
    };

    fetchEscalationData();
  }, [isTestEditorRoute, fromEscalations, params.versionId, params.stateUId, userFromApi]);

  // Update version number when versions are loaded
  useEffect(() => {
    if (escalationData && params.versionId && versions.length > 0) {
      const version = versions.find((v) => v.uId === params.versionId);
      if (version?.versionNumber && escalationData.versionNumber !== version.versionNumber) {
        setEscalationData({
          ...escalationData,
          versionNumber: version.versionNumber,
        });
      }
    }
  }, [versions, params.versionId, escalationData]);

  // Define breadcrumbs based on the path
  const breadcrumbs = isEscalationsRoute
    ? [
        {
          label: 'Escalations',
          path: '/escalations',
          active: true,
        },
      ]
    : isSyncedList
      ? [
          {
            label: 'States',
            path: '/',
            active: false,
          },
          { label: 'Synced List', path: window.location.pathname, active: true },
        ]
      : isTestEditorRoute
        ? fromEscalations && escalationData
          ? ([
              {
                label: 'Escalations',
                path: '/escalations',
                active: false,
              },
              escalationData.stateName && {
                label: escalationData.stateName,
                path: `/states/${escalationData.stateUId}`,
                active: false,
              },
              escalationData.documentName && {
                label: escalationData.documentName,
                path: `/documents/${escalationData.documentTypeUId}/${escalationData.stateUId}`,
                active: false,
              },
              escalationData.versionNumber && {
                label: `Version ${escalationData.versionNumber}`,
                path: `/versions/${escalationData.versionUId}/pages/${escalationData.stateUId}`,
                active: false,
              },
              {
                label: 'Test Validation Results',
                path: location.pathname,
                active: true,
              },
            ].filter(Boolean) as { label: string; path: string; active: boolean }[])
          : ([
              {
                label: 'States',
                path: '/',
                active: false,
              },
              stateName && {
                label: `${stateName} Documents`,
                path: `/states/${params.stateUId || stateUId}`,
                active: false,
              },
              // Use URL parameter for document, fall back to store
              (params.versionId || currentDocument) &&
                documentName && {
                  label: documentName,
                  path: `/documents/${currentDocument || params.versionId}/${params.stateUId || stateUId}`,
                  active: false,
                },
              // Get version number from URL-based version lookup
              (() => {
                const versionIdFromUrl = params.versionId;
                if (versionIdFromUrl && versions.length > 0) {
                  const version = versions.find((v) => v.uId === versionIdFromUrl);
                  if (version) {
                    return {
                      label: `Version ${version.versionNumber}`,
                      path: `/versions/${versionIdFromUrl}/pages/${params.stateUId || stateUId}`,
                      active: false,
                    };
                  }
                }
                // Fallback to store-based version
                if (currentVersion) {
                  return {
                    label: `Version ${currentVersion}`,
                    path: `/versions/${params.versionId || ''}/pages/${params.stateUId || stateUId}`,
                    active: false,
                  };
                }
                return null;
              })(),
              {
                label: 'Test Validation Results',
                path: location.pathname,
                active: true,
              },
            ].filter(Boolean) as { label: string; path: string; active: boolean }[])
        : ([
            {
              label: 'States',
              path: '/',
              active: !stateName,
            },
            stateName && {
              label: `${stateName} Documents`,
              path: `/states/${stateUId}`,
              active: !!stateName && !currentDocument,
            },
            currentDocument && {
              label: documentName,
              path: `/documents/${currentDocument}/${stateUId}`,
              active: !!currentDocument && !currentVersion,
            },
            currentVersion && {
              label: `Version ${currentVersion}`,
              path: `/versions/${currentDocumentVersionUid}/pages/${stateUId}`,
            },
          ].filter(Boolean) as { label: string; path: string; active: boolean }[]);

  return (
    <Box display="flex" flexDirection="column" minHeight="100vh" bgcolor="var(--grey-100)" width="100vw">
      <Box sx={{ boxShadow: 1 }}>
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box display="flex" flexDirection="row">
            <img
              src="/logo.svg"
              onClick={() => navigate('/')}
              alt="DocFlow Studio"
              style={{
                height: '3rem',
                marginLeft: 0,
                marginRight: 16,
                paddingBottom: 6,
                marginTop: 3,
              }}
            />
          </Box>

          {userFromApi && (
            <Box display="flex" alignItems="center" gap={5}>
              <Box display="flex" alignItems="center" gap={1}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Box>
                    <Typography variant="body2" fontWeight={500} color="text.primary">
                      {userFromApi.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {isFetchingUsers ? 'Loading...' : getRoleDisplayName(Array.isArray(role) ? role[0] : role)}
                    </Typography>
                  </Box>
                  <Tooltip title="User Menu">
                    <IconButton onClick={handleMenuOpen} sx={{ p: 0 }}>
                      <Avatar
                        sx={{
                          width: 45,
                          height: 45,
                          cursor: 'pointer',
                          border: 'none',
                          bgcolor: 'transparent',
                          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                          transition: 'all 0.3s ease-in-out',
                          '&:hover': {
                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
                            transform: 'translateY(-2px)',
                          },
                        }}
                      >
                        {userFromApi ? <DefaultAvatar name={userFromApi.name} /> : <PersonIcon fontSize="small" color="action" />}
                      </Avatar>
                    </IconButton>
                  </Tooltip>
                </Box>

                {/* User Menu Dropdown */}
                <Menu
                  anchorEl={anchorEl}
                  open={open}
                  onClose={handleMenuClose}
                  transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                  anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                  PaperProps={{
                    elevation: 3,
                    sx: {
                      mt: 1.5,
                      minWidth: 320,
                      maxWidth: 360,
                      borderRadius: 3,
                      overflow: 'visible',
                      filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.15))',
                      '&::before': {
                        content: '""',
                        display: 'block',
                        position: 'absolute',
                        top: 0,
                        right: 14,
                        width: 10,
                        height: 10,
                        bgcolor: 'background.paper',
                        transform: 'translateY(-50%) rotate(45deg)',
                        zIndex: 0,
                      },
                    },
                  }}
                >
                  {/* User Info Header */}
                  <Box
                    sx={{
                      px: 3,
                      pt: 3,
                      pb: 2,
                      textAlign: 'center',
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <Box display="flex" flexDirection="column" alignItems="center" gap={1.5}>
                      <Avatar
                        sx={{
                          width: 64,
                          height: 64,
                          fontSize: '1.5rem',
                          border: 'none',
                          bgcolor: 'transparent',
                          boxShadow: '0 2px 8px 0 rgba(0,0,0,0.10)', // subtle shadow
                        }}
                      >
                        {userFromApi ? <DefaultAvatar name={userFromApi.name} /> : <AccountCircleIcon fontSize="large" />}
                      </Avatar>
                      <Box>
                        <Typography variant="h6" fontWeight={500} color="text.primary" sx={{ mb: 0.5 }}>
                          Hi, {userFromApi.name}!
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            px: 2,
                            py: 0.5,
                            borderRadius: 1,
                            bgcolor: 'action.hover',
                            display: 'inline-block',
                          }}
                        >
                          {isFetchingUsers ? 'Loading...' : getRoleDisplayName(Array.isArray(role) ? role[0] : role)}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>

                  {/* Action Buttons */}
                  <Box sx={{ px: 2, py: 2 }}>
                    <Box
                      display="flex"
                      gap={1}
                      sx={{
                        '& > button': {
                          flex: 1,
                          borderRadius: 2,
                          textTransform: 'none',
                          py: 1,
                          fontWeight: 500,
                          border: '1px solid',
                          borderColor: 'divider',
                          '&:hover': {
                            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.15), 0 2px 4px rgba(0, 0, 0, 0.1)',
                            bgcolor: 'action.hover',
                          },
                        },
                      }}
                    >
                      {userHasMultipleRoles && !isEditingRole && (
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRoleChange();
                          }}
                          startIcon={<AdminPanelSettingsIcon />}
                          variant="outlined"
                          color="primary"
                          sx={{
                            '&:hover': {
                              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
                              transform: 'translateY(-2px)',
                              color: '#000000',
                            },
                          }}
                        >
                          Switch Role
                        </Button>
                      )}
                      <Button
                        onClick={handleLogoutClick}
                        startIcon={<LogoutIcon />}
                        variant="outlined"
                        color="error"
                        fullWidth={!userHasMultipleRoles}
                        sx={{
                          '&:hover': {
                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
                            transform: 'translateY(-2px)',
                            color: '#000000',
                          },
                        }}
                      >
                        Logout
                      </Button>
                    </Box>

                    {/* Role Selector when editing */}
                    {isEditingRole && userHasMultipleRoles && (
                      <Box sx={{ mt: 2 }}>
                        <FormControl fullWidth size="small">
                          <Select
                            value={role}
                            onChange={(e) => {
                              setRole(e.target.value as UserRoles);
                              setIsEditingRole(false);
                              handleMenuClose();
                            }}
                            onBlur={() => setIsEditingRole(false)}
                            autoFocus
                            sx={{ borderRadius: 2 }}
                            renderValue={(selected) => <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{getRoleDisplayName(selected)}</Box>}
                          >
                            {availableRoles.map((r: UserRoles) => (
                              <MenuItem
                                key={r}
                                value={r}
                                sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 1,
                                }}
                              >
                                <ListItemText primary={getRoleDisplayName(r)} sx={{ margin: 0 }} />
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Box>
                    )}
                  </Box>
                </Menu>
              </Box>
            </Box>
          )}
        </Toolbar>
      </Box>

      {/* Main Content */}
      <div className="w-auto overflow-x-hidden">
        {showBreadcrumbs && breadcrumbs.length > 0 && (
          <Breadcrumbs aria-label="breadcrumb" sx={{ mt: 1, ml: 3 }}>
            {breadcrumbs.map((crumb, idx) =>
              crumb.active ? (
                <Typography key={idx} color="var(--info-dark)" sx={{ fontWeight: 600, fontSize: 16 }}>
                  {crumb.label}
                </Typography>
              ) : (
                <Link key={idx} color="var(--primary-main)" underline="hover" component="button" onClick={() => navigate(crumb.path)} sx={{ fontWeight: 400, fontSize: 16 }}>
                  {crumb.label}
                </Link>
              )
            )}
          </Breadcrumbs>
        )}
        <div className="overflow-x-auto">{children}</div>
      </div>
    </Box>
  );
};

export default MainLayout;
