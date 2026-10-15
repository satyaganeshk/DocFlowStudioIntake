import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserDetailsModel } from '../../models/UserModel';
import { Box, Typography, CircularProgress, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Menu, MenuItem, ToggleButton, Tooltip, ToggleButtonGroup, Chip, TextField, InputAdornment } from '@mui/material';
import { GridView, MoreVert, TableRows, Warning, CheckCircle, CalendarToday, Person, LocationOn, TimerOutlined, Search, Clear } from '@mui/icons-material';
import { useSnackbar } from '../ui/SnackbarProvider';
import { assignEscalationToMe } from '../../functions/escalationFunctions/assignEscalationToMe';
import { getAllEscalations, EscalationStatus } from '../../functions/escalationFunctions/getAllEscalations';
import { resolveEscalation } from '../../functions/escalationFunctions/resolveEscalation';
import { normalizeRoleToString } from '../../utils/roleHelpers';
import { LoadingEscalationsPage, LoadingMoreSkeleton } from '../ui/AllSkeletionList';
import { usePermissions } from '../../hooks/usePermissions';

interface EscalationApiResponse {
  uId: string;
  stateUId: string;
  stateName: string;
  documentTypeUId: string;
  documentName: string;
  versionUId: string;
  pageUId: string;
  escalatedBy: string;
  escalatedOn: string;
  escalationComment: string;
  resolvedBy: string;
  resolvedOn: string;
  status: string;
  jiraCardUrl: string;
  assignedTo?: string;
  assignedOn?: string;
}

interface EscalationDocument {
  uId: string;
  stateUId: string;
  stateName: string;
  documentTypeUId: string;
  documentName: string;
  versionUId: string;
  escalatedBy: string;
  assignedTo: string;
  assignedOn: string;
  escalatedOn: string;
  escalationComment: string;
  status: string;
  resolvedBy: string;
  resolvedOn: string;
  jiraCardUrl: string;
}

// Per-column state interface
interface ColumnState {
  data: EscalationDocument[];
  page: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  totalCount: number;
}

interface MyEscalationProps {
  onNavigateToState: (versionUId: string, stateUId: string) => void;
  userFromApi: UserDetailsModel | null;
  viewMode?: 'grid' | 'table';
  onViewModeChange?: (mode: 'grid' | 'table') => void;
}

const PAGE_SIZE = 10;

const MyEscalation: React.FC<MyEscalationProps> = ({ onNavigateToState, userFromApi, viewMode: propViewMode, onViewModeChange }) => {
  const navigate = useNavigate();
  const getInitialViewMode = (): 'grid' | 'table' => {
    const savedViewMode = localStorage.getItem('escalationViewMode');
    return savedViewMode === 'grid' || savedViewMode === 'table' ? savedViewMode : 'grid';
  };
  const [internalViewMode, setInternalViewMode] = useState<'grid' | 'table'>(getInitialViewMode());
  const viewMode = propViewMode ?? internalViewMode;

  const handleViewModeChange = (mode: 'grid' | 'table') => {
    if (onViewModeChange) {
      onViewModeChange(mode);
    } else {
      setInternalViewMode(mode);
    }
    localStorage.setItem('escalationViewMode', mode);
  };
  const { showSnackbar } = useSnackbar();
  const { hasPermission } = usePermissions();
  // Initial loading state (for skeleton page)
  const [initialLoading, setInitialLoading] = useState(true);

  // Per-column states
  const [columnStates, setColumnStates] = useState<Record<EscalationStatus, ColumnState>>({
    Escalated: { data: [], page: 1, hasMore: true, loading: true, loadingMore: false, totalCount: 0 },
    InProgress: { data: [], page: 1, hasMore: true, loading: true, loadingMore: false, totalCount: 0 },
    Resolved: { data: [], page: 1, hasMore: true, loading: true, loadingMore: false, totalCount: 0 },
  });

  // Refs for scroll containers
  const scrollRefs = useRef<Record<EscalationStatus, HTMLDivElement | null>>({
    Escalated: null,
    InProgress: null,
    Resolved: null,
  });

  const [assigningEscalation, setAssigningEscalation] = useState<string | null>(null);
  const [resolvingEscalation, setResolvingEscalation] = useState<string | null>(null);
  const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedEscalationId, setSelectedEscalationId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const mapApiToEscalation = (item: EscalationApiResponse): EscalationDocument => ({
    uId: item.uId,
    stateUId: item.stateUId,
    stateName: item.stateName || 'Unknown State',
    documentTypeUId: item.documentTypeUId,
    documentName: item.documentName,
    versionUId: item.versionUId,
    escalatedBy: item.escalatedBy || 'Unknown',
    assignedTo: item.assignedTo || '',
    assignedOn: item.assignedOn || '',
    escalatedOn: item.escalatedOn || '',
    escalationComment: item.escalationComment || '',
    status: item.status || 'Escalated',
    resolvedBy: item.resolvedBy || '',
    resolvedOn: item.resolvedOn || '',
    jiraCardUrl: item.jiraCardUrl || '',
  });

  const fetchEscalationsByStatus = useCallback(
    async (status: EscalationStatus, page: number, isLoadMore: boolean = false, searchQuery?: string) => {
      if (!userFromApi) return;

      const userRole = normalizeRoleToString(userFromApi.currentRole ?? userFromApi.role);

      if (!userRole) return;

      // Set loading state
      setColumnStates((prev) => ({
        ...prev,
        [status]: {
          ...prev[status],
          loading: !isLoadMore && page === 1,
          loadingMore: isLoadMore,
        },
      }));

      try {
        const response = await getAllEscalations(userRole, page, PAGE_SIZE, status, searchQuery);

        if (response && response.success && response.data) {
          const apiData: EscalationApiResponse[] = response.data.data || [];
          const total = response.data.totalCount || 0;
          const escalations = apiData.map(mapApiToEscalation);

          setColumnStates((prev) => {
            const currentData = isLoadMore ? [...prev[status].data, ...escalations] : escalations;
            return {
              ...prev,
              [status]: {
                data: currentData,
                page: page,
                hasMore: currentData.length < total,
                loading: false,
                loadingMore: false,
                totalCount: total,
              },
            };
          });
        } else {
          setColumnStates((prev) => ({
            ...prev,
            [status]: {
              ...prev[status],
              loading: false,
              loadingMore: false,
              hasMore: false,
            },
          }));
        }
      } catch (error) {
        console.error(`Error fetching ${status} escalations:`, error);
        showSnackbar(`Error fetching ${status} escalations. Please try again.`, 'error');
        setColumnStates((prev) => ({
          ...prev,
          [status]: {
            ...prev[status],
            loading: false,
            loadingMore: false,
          },
        }));
      }
    },
    [userFromApi, showSnackbar]
  );

  // Initial fetch for all columns
  useEffect(() => {
    if (userFromApi) {
      const fetchAll = async () => {
        setInitialLoading(true);
        await Promise.all([fetchEscalationsByStatus('Escalated', 1), fetchEscalationsByStatus('InProgress', 1), fetchEscalationsByStatus('Resolved', 1)]);
        setInitialLoading(false);
      };
      fetchAll();
    }
  }, [userFromApi?.role, userFromApi?.currentRole]);

  // Scroll handler for infinite loading
  const handleScroll = useCallback(
    (status: EscalationStatus) => {
      const container = scrollRefs.current[status];
      if (!container) return;

      const { scrollTop, scrollHeight, clientHeight } = container;
      const columnState = columnStates[status];

      // Check if we're near the bottom (within 100px)
      if (scrollHeight - scrollTop - clientHeight < 100 && !columnState.loadingMore && !columnState.loading && columnState.hasMore) {
        fetchEscalationsByStatus(status, columnState.page + 1, true);
      }
    },
    [columnStates, fetchEscalationsByStatus]
  );

  // Refresh all columns after an action
  const refreshAllColumns = useCallback(
    async (searchQuery?: string) => {
      await Promise.all([fetchEscalationsByStatus('Escalated', 1, false, searchQuery), fetchEscalationsByStatus('InProgress', 1, false, searchQuery), fetchEscalationsByStatus('Resolved', 1, false, searchQuery)]);
    },
    [fetchEscalationsByStatus]
  );

  // Handle search with debounce
  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value);

      // Clear previous timeout
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      // Debounce API call (500ms delay)
      searchTimeoutRef.current = setTimeout(async () => {
        setIsSearching(true);
        await refreshAllColumns(value.trim() || undefined);
        setIsSearching(false);
      }, 500);
    },
    [refreshAllColumns]
  );

  // Clear search
  const handleClearSearch = useCallback(async () => {
    setSearchQuery('');
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    setIsSearching(true);
    await refreshAllColumns(undefined);
    setIsSearching(false);
  }, [refreshAllColumns]);

  const handleAssignToMe = async (uId: string, stateUId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    setAssigningEscalation(uId);
    handleMenuClose();

    if (!userFromApi || !userFromApi.email) {
      showSnackbar('User information not available', 'error');
      setAssigningEscalation(null);
      return;
    }

    try {
      const response = await assignEscalationToMe(uId, stateUId);

      if (response && response.success) {
        showSnackbar('Escalation assigned to you successfully', 'success');
        await refreshAllColumns();
      } else {
        showSnackbar('Failed to assign escalation', 'error');
        await refreshAllColumns();
      }
    } catch (error) {
      console.error('Error assigning escalation:', error);
      showSnackbar('Error assigning escalation. Please try again.', 'error');
      await refreshAllColumns();
    } finally {
      setAssigningEscalation(null);
    }
  };

  const handleResolve = async (uId: string, stateUId: string, versionUId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    setResolvingEscalation(uId);
    handleMenuClose();

    try {
      const response = await resolveEscalation(uId, stateUId);

      if (response && response.success) {
        showSnackbar('Escalation resolved successfully', 'success');
        await refreshAllColumns();
      } else {
        showSnackbar('Failed to resolve escalation', 'error');
        await refreshAllColumns();
      }
    } catch (error) {
      console.error('Error resolving escalation:', error);
      showSnackbar("Test the validation's first before resolving the escalation", 'error');
      navigate('/test-editor/' + versionUId + '/' + stateUId);
      await refreshAllColumns();
    } finally {
      setResolvingEscalation(null);
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, uId: string) => {
    event.stopPropagation();
    setMenuAnchorEl(event.currentTarget);
    setSelectedEscalationId(uId);
  };

  const handleMenuClose = () => {
    setMenuAnchorEl(null);
    setSelectedEscalationId(null);
  };

  if (initialLoading) {
    return <LoadingEscalationsPage viewMode={viewMode} />;
  }

  const totalEscalations = columnStates.Escalated.totalCount + columnStates.InProgress.totalCount + columnStates.Resolved.totalCount;
  const isAnyColumnLoading = columnStates.Escalated.loading || columnStates.InProgress.loading || columnStates.Resolved.loading;

  // Show no escalations message when there are genuinely no escalations (not from search, not while loading)
  if (totalEscalations === 0 && !initialLoading && !searchQuery.trim() && !isSearching && !isAnyColumnLoading) {
    return (
      <Box
        sx={{
          mx: 5,
          mt: 3,
          p: 2,
          bgcolor: 'var(--common-white)',
          borderRadius: 2,
          border: '1px solid var(--grey-200)',
          textAlign: 'center',
        }}
      >
        <Typography color="var(--text-secondary)" className="flex items-center justify-between gap-2">
          <span className=" text-center w-full">No Escalations Found.</span>
        </Typography>
      </Box>
    );
  }

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'Escalated':
        return {
          backgroundColor: '#ffebee',
          color: '#c62828',
          icon: <Warning fontSize="small" sx={{ fontSize: '14px' }} />,
        };
      case 'InProgress':
        return {
          backgroundColor: '#e3f2fd',
          color: '#1565c0',
          icon: <TimerOutlined fontSize="small" sx={{ fontSize: '14px' }} />,
        };
      case 'Resolved':
        return {
          backgroundColor: '#e8f5e9',
          color: '#2e7d32',
          icon: <CheckCircle fontSize="small" sx={{ fontSize: '14px' }} />,
        };
      default:
        return {
          backgroundColor: '#f5f5f5',
          color: '#616161',
          icon: null,
        };
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatEmailToName = (email: string) => {
    if (!email || email.trim() === '' || email === 'Unassigned') return email || 'N/A';
    const namePart = email.split('@')[0];
    return namePart
      .split('.')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  };

  const getCardsByStatus = (status: EscalationStatus) => {
    // Search is now done via API, no local filtering needed
    const cards = columnStates[status].data;

    if (status === 'InProgress' && userFromApi?.email) {
      return [...cards].sort((a, b) => {
        const aAssignedToUser = a.assignedTo === userFromApi.email;
        const bAssignedToUser = b.assignedTo === userFromApi.email;

        // If one is assigned to user and other is not, assigned one comes first
        if (aAssignedToUser && !bAssignedToUser) return -1;
        if (!aAssignedToUser && bAssignedToUser) return 1;

        // If both have same assignment status, sort by date (newest first)
        const dateA = new Date(a.escalatedOn);
        const dateB = new Date(b.escalatedOn);
        return dateB.getTime() - dateA.getTime();
      });
    }

    // For other statuses, just sort by date
    return [...cards].sort((a, b) => {
      const dateA = new Date(a.escalatedOn);
      const dateB = new Date(b.escalatedOn);
      return dateB.getTime() - dateA.getTime();
    });
  };

  // Inline skeleton card for loading more
  const renderGridView = () => {
    const hasAccess = hasPermission('allEscalations');

    const columns: { id: EscalationStatus; title: string; color: string; borderColor: string }[] = [
      { id: 'Escalated', title: 'Escalated', color: 'bg-red-50', borderColor: 'border-red-200' },
      { id: 'InProgress', title: 'In Progress', color: 'bg-yellow-50', borderColor: 'border-yellow-200' },
      { id: 'Resolved', title: 'Resolved', color: 'bg-green-50', borderColor: 'border-green-200' },
    ];

    return (
      <>
        <div className=" px-6 mb-4">
          <div className="text-2xl font-semibold">Escalations</div>

          {/* Search Input */}
          <div className="flex items-center justify-between mt-4">
            <TextField
              size="small"
              placeholder="Search escalations..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              disabled={isSearching}
              sx={{
                flex: 1,
                maxWidth: 350,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  backgroundColor: 'var(--common-white)',
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" sx={{ color: isSearching ? 'var(--grey-300)' : 'var(--grey-500)' }} />
                  </InputAdornment>
                ),
                endAdornment: searchQuery && (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={handleClearSearch} edge="end" disabled={isSearching}>
                      <Clear fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <div className="flex gap-2">
              <ToggleButtonGroup
                value={viewMode}
                exclusive
                onChange={(_: React.MouseEvent<HTMLElement>, newMode: 'grid' | 'table' | null) => {
                  if (newMode !== null) {
                    handleViewModeChange(newMode);
                  }
                }}
                aria-label="view mode"
                sx={{
                  border: '1px solid var(--grey-300)',
                  borderRadius: 1,
                  '& .MuiToggleButton-root': {
                    border: 'none',
                    padding: '8px 12px',
                    '&.Mui-selected': {
                      backgroundColor: 'var(--grey-200)',
                      color: 'var(--info-dark)',
                      '&:hover': {
                        backgroundColor: 'var(--grey-200)',
                      },
                    },
                    '&:not(.Mui-selected)': {
                      backgroundColor: 'var(--common-white)',
                      '&:hover': {
                        backgroundColor: 'var(--grey-50)',
                      },
                    },
                  },
                }}
              >
                <Tooltip title="Grid View">
                  <ToggleButton value="grid" aria-label="grid view">
                    <GridView fontSize="small" />
                  </ToggleButton>
                </Tooltip>
                <Tooltip title="Table View">
                  <ToggleButton value="table" aria-label="table view">
                    <TableRows fontSize="small" />
                  </ToggleButton>
                </Tooltip>
              </ToggleButtonGroup>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 px-6 pb-6 h-[calc(100vh-200px)] overflow-y-auto">
          {columns.map((column) => {
            const cards = getCardsByStatus(column.id);
            const columnState = columnStates[column.id];
            return (
              <div key={column.id} className="flex flex-col p-2 bg-white border-2 border-gray-200 rounded-lg max-h-[calc(100vh-200px)] overflow-y-auto">
                <div className={`${column.color} ${column.borderColor} border-2 rounded-lg p-3 m-2`}>
                  <h2 className="font-semibold text-gray-700 flex items-center justify-between">
                    {column.title}
                    <span className="bg-white px-2 py-1 rounded text-sm">{columnState.totalCount}</span>
                  </h2>
                </div>

                <div
                  ref={(el) => {
                    scrollRefs.current[column.id] = el;
                  }}
                  onScroll={() => handleScroll(column.id)}
                  className="bg-white p-4 min-h-[600px] space-y-3 max-h-full overflow-y-auto"
                >
                  {cards.length === 0 && !columnState.loadingMore ? (
                    <Box display="flex" alignItems="center" justifyContent="center" height={100} bgcolor="#fff" borderRadius={2} border="1px dashed var(--grey-200)">
                      <Typography variant="body2" color="text.secondary">
                        No {column.title.toLowerCase()} escalations
                      </Typography>
                    </Box>
                  ) : (
                    <>
                      {cards.map((escalation) => {
                        const statusStyle = getStatusBadgeStyle(escalation.status);
                        const escalatedDate = formatDate(escalation.escalatedOn);
                        const assignedDate = escalation.assignedTo && escalation.assignedOn ? formatDate(escalation.assignedOn) : 'N/A';
                        const resolvedDate = escalation.status === 'Resolved' && escalation.resolvedOn ? formatDate(escalation.resolvedOn) : null;

                        return (
                          <div
                            key={escalation.uId}
                            className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                            onClick={() => {
                              onNavigateToState(escalation.versionUId, escalation.stateUId);
                            }}
                          >
                            <div className="flex items-start justify-start mb-3">
                              <h3 className="font-medium text-gray-800 text-sm flex-1">{escalation.documentName}</h3>
                              <div className="flex items-center text-gray-600">
                                <LocationOn sx={{ fontSize: '12px', mr: 0.5 }} />
                                <span className="text-sm">{escalation.stateName}</span>
                              </div>
                            </div>

                            <div className="space-y-2 text-xs">
                              <div className="flex items-start justify-between mb-2 mt-4 gap-2">
                                <Chip
                                  label={escalation.status === 'InProgress' ? 'In Progress' : escalation.status}
                                  {...(statusStyle.icon && { icon: statusStyle.icon })}
                                  size="small"
                                  sx={{
                                    backgroundColor: statusStyle.backgroundColor,
                                    color: statusStyle.color,
                                    fontWeight: 500,
                                    fontSize: '0.65rem',
                                    height: '20px',
                                    '& .MuiChip-icon': {
                                      color: statusStyle.color,
                                      fontSize: '12px',
                                    },
                                  }}
                                />
                                <div className="">
                                  <div className="flex items-center text-gray-600 mb-1">
                                    <span className="truncate" style={{ textWrap: 'wrap' }}>
                                      Escalation Reason: {escalation.escalationComment ? escalation.escalationComment : "' '"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="pt-2 border-t border-gray-100 flex flex-wrap justify-between items-center gap-2">
                                <div className="pt-2 pb-2">
                                  <div className="flex items-center text-gray-600 mb-1">
                                    <Person sx={{ fontSize: '12px', mr: 0.5 }} />
                                    <span className="truncate">Escalated By: {escalation.escalatedBy.split('@')[0]}</span>
                                  </div>
                                  <div className="flex items-center text-gray-600">
                                    <CalendarToday sx={{ fontSize: '12px', mr: 0.5 }} />
                                    <span>{escalatedDate}</span>
                                  </div>
                                </div>
                                <div className="pt-2 pb-2">
                                  {escalation.assignedTo && escalation.assignedTo !== '' && (
                                    <div>
                                      <div className="text-gray-600 mb-1 truncate">
                                        <span>Assigned To: {escalation.assignedTo === 'Unassigned' ? 'Unassigned' : escalation.assignedTo.split('@')[0]}</span>
                                      </div>
                                      <div className="text-gray-600">{assignedDate}</div>
                                    </div>
                                  )}
                                </div>
                                <div className="pt-2 pb-2">
                                  {escalation.resolvedBy && (
                                    <div>
                                      <div className="text-gray-600 mb-1 truncate">
                                        <span>Resolved By: {escalation.resolvedBy.split('@')[0]}</span>
                                      </div>
                                      <div className="text-gray-600">{resolvedDate || 'N/A'}</div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100" onClick={(e) => e.stopPropagation()}>
                              {hasAccess && (
                                <>
                                  {escalation.status === 'InProgress' && escalation.assignedTo === userFromApi?.email ? (
                                    <button onClick={(e) => handleResolve(escalation.uId, escalation.stateUId, escalation.versionUId, e)} disabled={resolvingEscalation === escalation.uId} className="w-fit px-3 py-2 rounded-md text-xs font-semibold bg-[#fffad6] text-yellow-600 border border-yellow-200 hover:bg-yellow-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer">
                                      {resolvingEscalation === escalation.uId ? (
                                        <>
                                          <CircularProgress size={12} sx={{ color: 'white' }} />
                                          <span>Resolving...</span>
                                        </>
                                      ) : (
                                        'Resolve'
                                      )}
                                    </button>
                                  ) : escalation.status === 'Resolved' ? (
                                    <button disabled={true} className="w-fit px-3 py-2 rounded-md text-xs font-semibold bg-[#2e7d32] text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                      Resolved
                                    </button>
                                  ) : (
                                    <button onClick={(e) => handleAssignToMe(escalation.uId, escalation.stateUId, e)} disabled={assigningEscalation === escalation.uId || escalation.assignedTo !== ''} className="w-fit px-3 py-2 rounded-md text-xs font-semibold bg-[#496daf] text-white hover:bg-[#0c3a8e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer">
                                      {assigningEscalation === escalation.uId ? (
                                        <>
                                          <CircularProgress size={12} sx={{ color: 'white' }} />
                                          <span>Assigning...</span>
                                        </>
                                      ) : escalation.assignedTo !== '' ? (
                                        'Assigned'
                                      ) : (
                                        'Assign to me'
                                      )}
                                    </button>
                                  )}
                                </>
                              )}
                              {escalation.jiraCardUrl && (
                                <a href={escalation.jiraCardUrl} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-center gap-1 text-xs text-blue-600 hover:text-blue-800">
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                    <path fill="#2684FF" d="M12.0002 2L3 11.0002L6.75 14.7498L12.0002 9.5002L17.25 14.7498L21 11.0002L12.0002 2Z" />
                                    <path fill="#0052CC" d="M6.75 14.7498L12.0002 20L17.25 14.7498L12.0002 9.5002L6.75 14.7498Z" />
                                  </svg>
                                  View Jira Card
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {/* Loading more skeleton */}
                      {columnState.loadingMore && <LoadingMoreSkeleton />}
                      {/* End of list indicator */}
                      {!columnState.hasMore && cards.length > 0 && <div className="text-center text-gray-400 text-xs py-2">No more escalations</div>}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </>
    );
  };

  const renderTableView = () => {
    const hasAccess = hasPermission('allEscalations');

    // Combine all documents for table view - search is done via API
    const allDocuments = [...columnStates.Escalated.data, ...columnStates.InProgress.data, ...columnStates.Resolved.data].sort((a, b) => new Date(b.escalatedOn).getTime() - new Date(a.escalatedOn).getTime());

    return (
      <div className="flex flex-col">
        <div className="flex items-center justify-between px-6 pt-6 mb-4 gap-4">
          <div className="text-2xl font-bold">Escalations</div>

          {/* Search Input */}
          <TextField
            size="small"
            placeholder="Search escalations..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            disabled={isSearching}
            sx={{
              flex: 1,
              maxWidth: 350,
              '& .MuiOutlinedInput-root': {
                borderRadius: '8px',
                backgroundColor: 'var(--common-white)',
              },
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" sx={{ color: isSearching ? 'var(--grey-300)' : 'var(--grey-500)' }} />
                </InputAdornment>
              ),
              endAdornment: searchQuery && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={handleClearSearch} edge="end" disabled={isSearching}>
                    <Clear fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <div className="flex gap-2">
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_: React.MouseEvent<HTMLElement>, newMode: 'grid' | 'table' | null) => {
                if (newMode !== null) {
                  handleViewModeChange(newMode);
                }
              }}
              aria-label="view mode"
              sx={{
                border: '1px solid var(--grey-300)',
                borderRadius: 1,
                '& .MuiToggleButton-root': {
                  border: 'none',
                  padding: '8px 12px',
                  '&.Mui-selected': {
                    backgroundColor: 'var(--grey-200)',
                    color: 'var(--info-dark)',
                    '&:hover': {
                      backgroundColor: 'var(--grey-200)',
                    },
                  },
                  '&:not(.Mui-selected)': {
                    backgroundColor: 'var(--common-white)',
                    '&:hover': {
                      backgroundColor: 'var(--grey-50)',
                    },
                  },
                },
              }}
            >
              <Tooltip title="Grid View">
                <ToggleButton value="grid" aria-label="grid view">
                  <GridView fontSize="small" />
                </ToggleButton>
              </Tooltip>
              <Tooltip title="Table View">
                <ToggleButton value="table" aria-label="table view">
                  <TableRows fontSize="small" />
                </ToggleButton>
              </Tooltip>
            </ToggleButtonGroup>
          </div>
        </div>
        <Box sx={{ mx: 3, mt: 2 }}>
          <Paper elevation={2} sx={{ borderRadius: 2, overflow: 'hidden' }}>
            <TableContainer sx={{ maxHeight: 'calc(100vh - 200px)' }}>
              <Table stickyHeader>
                <TableHead>
                  <TableRow sx={{ backgroundColor: 'var(--grey-500)' }}>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        State
                        <Box sx={{ display: 'flex', flexDirection: 'column', ml: 0.5 }}></Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        Document Name
                        <Box sx={{ display: 'flex', flexDirection: 'column', ml: 0.5 }}></Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        Status
                        <Box sx={{ display: 'flex', flexDirection: 'column', ml: 0.5 }}></Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        Escalated By
                        <Box sx={{ display: 'flex', flexDirection: 'column', ml: 0.5 }}></Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        Escalated On
                        <Box sx={{ display: 'flex', flexDirection: 'column', ml: 0.5 }}></Box>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>Assigned To</TableCell>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>Assigned On</TableCell>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>Resolved By</TableCell>
                    <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>Resolved On</TableCell>
                    {hasAccess && <TableCell sx={{ backgroundColor: 'var(--grey-100)', fontWeight: 600 }}>Action</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {allDocuments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={hasAccess ? 10 : 9}>
                        <Box display="flex" alignItems="center" justifyContent="center" height={100} bgcolor="#fff" borderRadius={2} border="1px dashed var(--grey-200)">
                          <Typography variant="body2" color="text.secondary">
                            No escalations found
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ) : (
                    allDocuments.map((escalation) => {
                      const statusStyle = getStatusBadgeStyle(escalation.status);
                      return (
                        <TableRow
                          key={escalation.uId}
                          onClick={() => onNavigateToState(escalation.versionUId, escalation.stateUId)}
                          sx={{
                            cursor: 'pointer',
                            '&:hover': {
                              backgroundColor: 'var(--info-light)',
                            },
                          }}
                        >
                          <TableCell sx={{ fontSize: '14px', fontWeight: 600 }}>{escalation.stateName}</TableCell>
                          <TableCell>{escalation.documentName || 'No name'}</TableCell>
                          <TableCell>
                            <Chip
                              label={escalation.status}
                              {...(statusStyle.icon && { icon: statusStyle.icon })}
                              size="small"
                              sx={{
                                backgroundColor: statusStyle.backgroundColor,
                                color: statusStyle.color,
                                fontWeight: 500,
                                '& .MuiChip-icon': {
                                  color: statusStyle.color,
                                },
                              }}
                            />
                          </TableCell>
                          <TableCell>{formatEmailToName(escalation.escalatedBy)}</TableCell>
                          <TableCell>{formatDate(escalation.escalatedOn)}</TableCell>
                          <TableCell>{formatEmailToName(escalation.assignedTo)}</TableCell>
                          <TableCell>{escalation.assignedOn ? formatDate(escalation.assignedOn) : 'N/A'}</TableCell>
                          <TableCell>{formatEmailToName(escalation.resolvedBy)}</TableCell>
                          <TableCell>{escalation.resolvedOn ? formatDate(escalation.resolvedOn) : 'N/A'}</TableCell>
                          {hasAccess && (
                            <TableCell onClick={(e) => e.stopPropagation()}>
                              <IconButton onClick={(e) => handleMenuOpen(e, escalation.uId)} size="small" sx={{ padding: '4px' }}>
                                <MoreVert fontSize="small" />
                              </IconButton>
                              <Menu anchorEl={menuAnchorEl} open={Boolean(menuAnchorEl) && selectedEscalationId === escalation.uId} onClose={handleMenuClose} onClick={(e) => e.stopPropagation()}>
                                {escalation.status === 'InProgress' && escalation.assignedTo === userFromApi?.email ? (
                                  <MenuItem
                                    onClick={() => {
                                      if (selectedEscalationId) {
                                        handleResolve(selectedEscalationId, escalation.stateUId, escalation.versionUId);
                                      }
                                    }}
                                    disabled={resolvingEscalation === escalation.uId}
                                  >
                                    {resolvingEscalation === escalation.uId ? (
                                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <CircularProgress size={14} />
                                        <span>Resolving...</span>
                                      </Box>
                                    ) : (
                                      'Resolve'
                                    )}
                                  </MenuItem>
                                ) : escalation.status === 'Resolved' ? (
                                  <MenuItem disabled>Resolved</MenuItem>
                                ) : (
                                  <MenuItem
                                    onClick={() => {
                                      if (selectedEscalationId) {
                                        handleAssignToMe(selectedEscalationId, escalation.stateUId);
                                      }
                                    }}
                                    disabled={assigningEscalation === escalation.uId || escalation.assignedTo !== ''}
                                  >
                                    {assigningEscalation === escalation.uId ? (
                                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <CircularProgress size={14} />
                                        <span>Assigning...</span>
                                      </Box>
                                    ) : escalation.assignedTo !== '' ? (
                                      'Assigned'
                                    ) : (
                                      'Assign to me'
                                    )}
                                  </MenuItem>
                                )}
                                <MenuItem onClick={() => window.open(escalation.jiraCardUrl, '_blank')} disabled={!escalation.jiraCardUrl}>
                                  View Jira card
                                </MenuItem>
                              </Menu>
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>
      </div>
    );
  };

  return <div className="flex flex-col relative bottom-0">{viewMode === 'grid' ? renderGridView() : renderTableView()}</div>;
};

export default MyEscalation;
