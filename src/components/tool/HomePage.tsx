import { useState, useEffect } from 'react';
import { Box, Tab, Tabs, Fade, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import { Home, AdminPanelSettings, People, FormatListBulleted, Settings, Add, Sync, Assignment, PermIdentity } from '@mui/icons-material';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import MainLayout from '../layout/Layout';
import { useGlobalStore } from '../../store/useStore';
import StatesList from './StatesList';
import UserManagement from './UserManagement';
import StateAccessManagement from './StateAccessManagement';
import PromptsManagementPage from './PromptManagementPage';
import TransactionFieldsPage from './TransactionFieldsPage';
import FormDialog from '../ui/FormDialog';
import InviteUserDialogBox from '../ui/InviteUserDailogBox';
import { FieldConfig } from '../../models/FieldConfig';
import { addNewState } from '../../functions/stateFunctions/addNewState';
import { inviteUsers } from '../../functions/userFunctions/inviteUsers';
import { ALL_STATES } from '../../models/statesAndInitials';
import { useSnackbar } from '../ui/SnackbarProvider';
import EscalationsPage from './EscalationsPage';
import PublishSyncDashboard from './PublishSyncDashboard';
import DocumentTrainingStatusPage from './DocumentTrainingStatusPage';
import { usePermissions } from '../../hooks/usePermissions';
import RoleManagement from './roleManagament';

const StyledTabs = styled(Tabs)(({ theme }) => ({
  '& .MuiTabs-indicator': {
    display: 'none',
  },
  '& .MuiTab-root': {
    minWidth: 'auto',
    padding: theme.spacing(1.5, 2),
    marginBottom: theme.spacing(0.5),
    borderRadius: '12px 0 0 12px',
    textTransform: 'none',
    fontSize: '0.95rem',
    fontWeight: 500,
    color: 'var(--secondary-light)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    position: 'relative',
    overflow: 'hidden',
    textAlign: 'left',
    justifyContent: 'flex-start',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: `linear-gradient(45deg, var(--primary-main) 0%, var(--primary-dark) 100%)`,
      opacity: 0,
      transition: 'opacity 0.3s ease',
      zIndex: -1,
    },
    '&:hover': {
      color: 'var(--secondary-main)',
      backgroundColor: 'var(--common-white)',
      transform: 'translateX(4px)',
      boxShadow: '0 4px 12px rgba(27, 72, 155, 0.1)',
    },
    '&.Mui-selected': {
      color: 'var(--grey-300)',
      backgroundColor: 'var(--common-white)',
      boxShadow: '0 4px 12px rgba(27, 72, 155, 0.1)',
      '&::before': {
        opacity: 1,
      },
      '&:hover': {
        color: 'var(--primary-contrast-text)',
        transform: 'translateX(4px)',
      },
    },
  },
}));

const MainContent = styled(Box)(({ theme }) => ({
  flex: 1,
  marginLeft: theme.spacing(3),
  borderRadius: '0px 16px 16px 16px',
  backgroundColor: 'var(--common-white)',
  boxShadow: '0 4px 20px rgba(12, 15, 36, 0.08)',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  height: 'calc(100vh - 64px)',
}));

const TabIconWrapper = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isActive',
})<{ isActive: boolean }>(({ isActive }) => ({
  marginRight: '12px',
  transition: 'all 0.3s ease',
  transform: isActive ? 'scale(1.1)' : 'scale(1)',
  '& .MuiSvgIcon-root': {
    fontSize: '1.2rem',
    color: isActive ? 'var(--grey-300)' : 'var(--secondary-light)',
    transition: 'all 0.3s ease',
    filter: isActive ? 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.3))' : 'none',
  },
}));

const PageHeader = styled(Box)({
  marginBottom: '24px',
  padding: '16px',
  background: `#ffffff`,
  borderRadius: '12px',
});

const HomePage: React.FC = () => {
  const { userFromApi, fetchStates, fetchAllInvitedUsers } = useGlobalStore();
  const { hasPermission, hasAnyPermission } = usePermissions();
  const { showSnackbar } = useSnackbar();
  const location = useLocation();
  const navigate = useNavigate();
  const [contentKey, setContentKey] = useState(0);
  const [openDialog, setOpenDialog] = useState(false);
  const [openInviteDialog, setOpenInviteDialog] = useState(false);
  const [formData, setFormData] = useState<Record<string, any>>({});

  const handleInviteSubmit = async (users: any) => {
    console.log('Invited users:', users);
    await inviteUsers(users);
    await fetchAllInvitedUsers();
    setOpenInviteDialog(false);
  };

  const handleAddState = () => {
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setFormData({});
  };

  const handleFormSubmit = async (formData: any) => {
    const formDataToSend = new FormData();
    formDataToSend.append('blankdocument', formData.file);
    let selectedState = ALL_STATES.find((state) => formData.stateName.label === state.name);
    const jsonToSend = {
      stateName: selectedState?.name,
      stateInitial: selectedState?.abbreviation,
      country: selectedState?.country,
    };
    formDataToSend.append('stateData', JSON.stringify(jsonToSend));
    const response = await addNewState(formDataToSend);
    if (response) {
      showSnackbar(`${selectedState?.name} sucessfully added in ${selectedState?.country}!`, 'success');
    } else {
      showSnackbar('Failed to add state', 'error');
      console.error('Failed to add state');
    }
    fetchStates('admin');
    setOpenDialog(false);
    setFormData({});
  };

  const fields: FieldConfig[] = [
    {
      name: 'stateName',
      label: 'State Name',
      type: 'autocomplete',
      options: ALL_STATES.map((state) => ({
        label: state.name,
      })),
      required: true,
      multiple: false,
      validation: {
        errorMessage: 'Please select a country',
      },
    },
    {
      name: 'file',
      label: 'Upload File',
      type: 'file',
      required: true,
      validation: { fileType: '.xls,.xlsx' },
    },
  ];

  // Determine if user has limited state access (tra/cca roles)
  const hasLimitedStateAccess = hasAnyPermission(['trainingAccess']) && !hasPermission('accessAllStates');

  // Get available tabs based on user permissions
  console.log('🏠 [HomePage] Building tabs...');
  const getAvailableTabs = () => {
    const tabs: Array<{
      label: string;
      path: string;
      value: number;
      icon: any;
      component: React.ReactNode;
      permission?: string;
      showHeader?: boolean;
      headerActions?: React.ReactNode;
    }> = [
      {
        label: hasLimitedStateAccess ? 'My States' : 'States',
        path: '/',
        value: 0,
        icon: Home,
        component: <StatesList />,
        // All roles can see states - no specific permission needed
      },
    ];

    console.log('🏠 [HomePage] Base tabs created (States tab)');

    // Add Escalations tab - check for escalations permission
    if (hasAnyPermission(['allEscalations', 'trainingAccess'])) {
      tabs.push({
        label: hasLimitedStateAccess ? 'My Escalations' : 'Escalations',
        path: '/escalations',
        value: tabs.length,
        icon: WarningAmberOutlinedIcon,
        component: <EscalationsPage />,
        permission: 'allEscalations',
      });
    }

    // Add Document Training Status tab - accessible to all authenticated users for now
    if (hasPermission('documentTrainingBoardAccess') && !hasPermission('adminAccess')) {
      tabs.push({
        label: 'Document Training',
        path: '/document-training',
        value: tabs.length,
        icon: Assignment,
        component: <DocumentTrainingStatusPage />,
      });
    }

    // Add Publish Sync tab - check for sync dashboard access
    if (hasPermission('syncDashboard')) {
      tabs.push({
        label: 'Publish Sync',
        path: '/publish-sync-dashboard',
        value: tabs.length,
        icon: Sync,
        component: <PublishSyncDashboard />,
        permission: 'syncDashboard',
      });
    }

    // Add User Management tab
    if (hasPermission('userManagement')) {
      tabs.push({
        label: 'User Management',
        path: '/user-management',
        value: tabs.length,
        icon: People,
        component: <UserManagement />,
        permission: 'userManagement',
        showHeader: true,
        headerActions: (
          <Button variant="contained" color="primary" startIcon={<Add />} sx={{ borderRadius: '4px' }} onClick={() => setOpenInviteDialog(true)}>
            Invite User
          </Button>
        ),
      });
    }

    // Add Role Management tab
    if (hasPermission('roleManagement')) {
      tabs.push({
        label: 'Role Management',
        path: '/role-management',
        value: tabs.length,
        icon: PermIdentity,
        component: <RoleManagement />,
        permission: 'roleManagement',
      });
    }
    // Add State Access Control tab
    if (hasPermission('stateAccessManagement')) {
      tabs.push({
        label: 'State Access Control',
        path: '/state-access-control',
        value: tabs.length,
        icon: AdminPanelSettings,
        component: <StateAccessManagement />,
        permission: 'stateAccessManagement',
        showHeader: true,
        headerActions: (
          <Button variant="contained" color="primary" startIcon={<Add />} sx={{ borderRadius: '4px' }} onClick={handleAddState}>
            Add State
          </Button>
        ),
      });
    }

    // Add Manage Prompts tab
    if (hasPermission('modifyPrompt')) {
      tabs.push({
        label: 'Manage Prompts',
        path: '/manage-prompts',
        value: tabs.length,
        icon: FormatListBulleted,
        component: <PromptsManagementPage />,
        permission: 'modifyPrompt',
        showHeader: true,
      });
    }

    // Add Transaction Fields tab
    if (hasPermission('transactionfeilds')) {
      tabs.push({
        label: 'Transaction Fields',
        path: '/transaction-fields',
        value: tabs.length,
        icon: Settings,
        component: <TransactionFieldsPage />,
        permission: 'transactionfeilds',
        showHeader: true,
      });
    }

    return tabs;
  };

  const availableTabs = getAvailableTabs();

  // Get current tab based on pathname
  const getCurrentTabFromPath = () => {
    const currentPath = location.pathname;
    const tab = availableTabs.find((t) => t.path === currentPath);

    // If path doesn't match any tab or tab doesn't exist in available tabs, return null
    if (!tab) {
      return null;
    }

    return tab;
  };

  // Handle path changes and redirect unauthorized users
  useEffect(() => {
    const currentPath = location.pathname;
    const currentTab = getCurrentTabFromPath();

    // Only redirect if we're not already on home and the path is invalid or unauthorized
    if (!currentTab && currentPath !== '/') {
      navigate('/', { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, userFromApi]);

  const currentTab = getCurrentTabFromPath() || availableTabs.find((t) => t.path === '/');

  const handleTabChange = (_e: React.SyntheticEvent, newValue: number) => {
    const tab = availableTabs.find((t) => t.value === newValue);
    if (tab) {
      setContentKey((prev) => prev + 1);
      navigate(tab.path);
    }
  };

  // Get tab value from current path
  const tabValue = currentTab?.value ?? 0;

  return (
    <MainLayout showBreadcrumbs={false}>
      <Fade in timeout={600}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'row',
            padding: 1,
            backgroundColor: 'var(--grey-100)',
            height: 'calc(100vh - 64px)',
          }}
        >
          {/* Enhanced Sidebar with brand colors */}
          <Box sx={{ mb: 2 }}>
            <StyledTabs orientation="vertical" value={tabValue} onChange={handleTabChange} variant="fullWidth">
              {availableTabs.map((tab) => {
                const IconComponent = tab.icon;
                return (
                  <Tab
                    key={tab.value}
                    label={
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-start',
                          width: '100%',
                        }}
                      >
                        <TabIconWrapper isActive={tabValue === tab.value}>
                          <IconComponent />
                        </TabIconWrapper>
                        {tab.label}
                      </Box>
                    }
                    value={tab.value}
                  />
                );
              })}
            </StyledTabs>
          </Box>

          <MainContent sx={{ margin: 0, padding: 3 }}>
            {currentTab?.showHeader && (
              <PageHeader>
                <Box
                  sx={{
                    fontSize: '1.25rem',
                    fontWeight: 600,
                    color: 'var(--primary-main)',
                    mb: 1,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  {currentTab?.label || ''}
                  {currentTab?.headerActions}
                </Box>
              </PageHeader>
            )}
            <Fade in key={contentKey} timeout={400} style={{ transitionDelay: '200ms' }}>
              <Box
                sx={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: 'auto',
                  scrollbarWidth: 'none',
                  '&::-webkit-scrollbar': {
                    display: 'none',
                  },
                }}
              >
                {currentTab?.component || <StatesList />}
              </Box>
            </Fade>
          </MainContent>
        </Box>
      </Fade>
      <FormDialog open={openDialog} title={'Add New State'} fields={fields} onClose={handleCloseDialog} formData={formData} onSubmit={handleFormSubmit} />
      <InviteUserDialogBox open={openInviteDialog} onClose={() => setOpenInviteDialog(false)} onSubmit={handleInviteSubmit} />
    </MainLayout>
  );
};

export default HomePage;
