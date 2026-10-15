import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobalStore, useTabStore } from '../../store/useStore';
import { StateModel } from '../../models/StateModel';
import { LoadingPagePage, MetricsSkeleton, TableMetricsSkeleton } from '../ui/AllSkeletionList';
import { Box, Typography, Tabs, Tab, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, ToggleButton, ToggleButtonGroup, Tooltip, TextField, InputAdornment, IconButton, Chip } from '@mui/material';
import { GridView, TableRows, Search, Clear, TrendingUp, AccessTime, ChevronRight } from '@mui/icons-material';
import { getAllStates, getStateMetrics, getStateMetricsByUserId, StateMetricsItem } from '../../functions/stateFunctions/getAllStates';
import { usePermissions } from '../../hooks/usePermissions';
import { getAllStatesByUserID } from '../../functions/stateFunctions/getAllStatesByUserId';
import { DocumentsTab, TAB_PATH } from './DocumentsPage/components/DocumentsTabs/constants';

const StatesListContent: React.FC = () => {
  const navigate = useNavigate();

  const { userFromApi, states, setStates, isLoading, fetchStates, setIsLoading } = useGlobalStore();
  const { hasPermission } = usePermissions();

  const { setCurrentState, setCurrentDocument, setCurrentVersion, setPages, setDocuments } = useTabStore();

  const [selectedInitial, setSelectedInitial] = useState<string>('All');
  const getInitialViewMode = (): 'grid' | 'table' => {
    const savedViewMode = localStorage.getItem('statesViewMode');
    return savedViewMode === 'grid' || savedViewMode === 'table' ? savedViewMode : 'grid';
  };
  const [viewMode, setViewMode] = useState<'grid' | 'table'>(getInitialViewMode());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMetricsLoading, setIsMetricsLoading] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleViewModeChange = (mode: 'grid' | 'table') => {
    setViewMode(mode);
    localStorage.setItem('statesViewMode', mode);
  };

  const statesRef = useRef<StateModel[]>(states);
  const metricsMapRef = useRef<Map<string, StateMetricsItem['metrics']>>(new Map());
  const metricsLoadedRef = useRef<boolean>(false);

  useEffect(() => {
    statesRef.current = states;
  }, [states]);

  const mergeStatesWithCachedMetrics = useCallback((statesData: StateModel[]) => {
    if (metricsMapRef.current.size === 0) return statesData;

    return statesData.map((state) => {
      const metricsForState = metricsMapRef.current.get(state.uId);
      if (metricsForState) {
        return { ...state, metrics: metricsForState };
      }
      return state;
    });
  }, []);

  const fetchAllStates = useCallback(
    async (searchQuery?: string, isSearchRequest: boolean = false) => {
      if (!userFromApi || !userFromApi.role || !userFromApi.uId) return;

      const hasLimitedStateAccess = !hasPermission('accessAllStates') && hasPermission('trainingAccess');

      if (hasLimitedStateAccess) {
        try {
          if (!isSearchRequest) {
            setIsLoading(true);
          }

          const shouldFetchMetrics = !metricsLoadedRef.current;
          if (shouldFetchMetrics) {
            setIsMetricsLoading(true);
          }

          if (hasPermission('accessAllStates')) {
            await fetchStates('accessAllStates');
          } else {
            const states = await getAllStatesByUserID(userFromApi.uId);
            if (states && states.length > 0) {
              setStates(states);
            }
          }
          setIsLoading(false);
          setIsSearching(false);

          await new Promise((resolve) => setTimeout(resolve, 100));
          const userStates = statesRef.current;

          if (userStates && userStates.length > 0) {
            if (shouldFetchMetrics) {
              const metricsResponse = await getStateMetricsByUserId(userFromApi.uId);

              if (metricsResponse && metricsResponse.length > 0) {
                metricsResponse.forEach((item) => {
                  if (item && item.stateUId && item.metrics) {
                    metricsMapRef.current.set(item.stateUId, item.metrics);
                  }
                });
                metricsLoadedRef.current = true;
              }
              setIsMetricsLoading(false);
            }

            const latestStates = statesRef.current;
            const statesWithMetrics = mergeStatesWithCachedMetrics(latestStates);
            setStates(statesWithMetrics);
          }
        } catch (error) {
          console.error('Error fetching states/metrics for user:', error);
          setIsLoading(false);
          setIsSearching(false);
          setIsMetricsLoading(false);
        }
        return;
      }

      try {
        if (isSearchRequest) {
          setIsSearching(true);
        } else {
          setIsLoading(true);
        }

        const shouldFetchMetrics = !metricsLoadedRef.current;
        if (shouldFetchMetrics) {
          setIsMetricsLoading(true);
        }

        const statesResponse = await getAllStates({ page: 1, pageSize: 1000, searchQuery: searchQuery });

        if (statesResponse) {
          const allStatesData = statesResponse?.data ?? [];

          if (metricsLoadedRef.current) {
            const statesWithMetrics = mergeStatesWithCachedMetrics(allStatesData);
            setStates(statesWithMetrics);
          } else {
            setStates(allStatesData);
          }

          setIsLoading(false);
          setIsSearching(false);

          if (shouldFetchMetrics) {
            try {
              const metricsResponse = await getStateMetrics({ page: 1, pageSize: 1000 });

              if (metricsResponse && metricsResponse.length > 0) {
                metricsResponse.forEach((item) => {
                  metricsMapRef.current.set(item.stateUId, item.metrics);
                });
                metricsLoadedRef.current = true;

                const latestStates = statesRef.current;
                const statesWithMetrics = mergeStatesWithCachedMetrics(latestStates);
                setStates(statesWithMetrics);
              }
            } catch (error) {
              console.error('Error fetching state metrics:', error);
            } finally {
              setIsMetricsLoading(false);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching states:', error);
        setIsLoading(false);
        setIsSearching(false);
        setIsMetricsLoading(false);
      }
    },
    [userFromApi, fetchStates, setStates, setIsLoading, mergeStatesWithCachedMetrics, hasPermission]
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value);

      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      searchTimeoutRef.current = setTimeout(() => {
        fetchAllStates(value.trim() || undefined, true);
      }, 1500);
    },
    [fetchAllStates]
  );

  const handleSearchChangeForUser = useCallback((value: string) => {
    setSearchQuery(value);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    fetchAllStates(undefined, true);
  }, [fetchAllStates]);

  useEffect(() => {
    if (!userFromApi || !userFromApi.role || !userFromApi.uId) return;

    const initializeStatesData = async () => {
      // Reset cached metrics when user/role context changes.
      metricsMapRef.current.clear();
      metricsLoadedRef.current = false;
      setIsMetricsLoading(false);
      setDocuments([]);
      setPages([]);
      setCurrentDocument(null);
      setCurrentVersion(null);
      setCurrentState(null);
      await fetchAllStates();
    };

    initializeStatesData();
  }, [userFromApi?.role, userFromApi?.uId]);

  const handleStateSelect = (stateName: string, stateUid: string) => {
    setCurrentState(stateName);
    navigate(`/states/${stateUid}`);
  };

  const handlePendingApprovalClick = (e: React.MouseEvent, stateName: string, stateUid: string) => {
    e.stopPropagation();
    setCurrentState(stateName);
    navigate(`/states/${stateUid}/${TAB_PATH[DocumentsTab.NewVersionsToReview]}`);
  };

  if (!userFromApi) {
    return <div className="text-center text-lg">Loading...</div>;
  }

  const initials = Array.from(new Set(states.map((state: StateModel) => state.country).filter(Boolean))).sort() as string[];

  // Filter by country/initial
  const countryFilteredStates = selectedInitial === 'All' ? states : states.filter((state: StateModel) => state.country === selectedInitial);

  // Then filter by search query
  const filteredStates = searchQuery.trim() ? countryFilteredStates.filter((state: StateModel) => state.stateName.toLowerCase().includes(searchQuery.toLowerCase())) : countryFilteredStates;

  if (isLoading) {
    return <LoadingPagePage viewMode={viewMode} />;
  }

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#f8f9fa' }}>
      {/* Header Section */}
      <Box sx={{ px: 3, pt: 1, pb: 2, bgcolor: 'white', borderBottom: '1px solid #e5e7eb' }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h4" sx={{ color: '#111827', fontWeight: 700, mb: 0.5 }}>
            States
          </Typography>
          <Typography variant="body2" sx={{ color: '#6b7280' }}>
            Manage and monitor state documents and metrics
          </Typography>
        </Box>

        {/* Controls Bar */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
          {/* Country Tabs */}
          <Tabs
            value={selectedInitial}
            onChange={(_e, newValue) => setSelectedInitial(newValue)}
            sx={{
              minHeight: 'auto',
              bgcolor: '#f3f4f6',
              borderRadius: '12px',
              p: 0.5,
              '& .MuiTabs-indicator': { display: 'none' },
              '& .MuiTab-root': {
                minHeight: 'auto',
                py: 1,
                px: 2.5,
                fontSize: '0.875rem',
                fontWeight: 600,
                textTransform: 'none',
                color: '#6b7280',
                borderRadius: '8px',
                transition: 'all 0.2s',
                '&.Mui-selected': {
                  color: '#496daf',
                  bgcolor: 'white',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                },
                '&:hover': {
                  bgcolor: selectedInitial === 'All' ? 'white' : '#e5e7eb',
                },
              },
            }}
          >
            <Tab label="All" value="All" />
            {initials.map((initial) => (
              <Tab key={initial} label={initial} value={initial} />
            ))}
          </Tabs>

          {/* Search and View Controls */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {hasPermission('accessAllStates') && (
              <TextField
                size="small"
                placeholder="Search states..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                disabled={isSearching}
                sx={{
                  minWidth: 280,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '10px',
                    bgcolor: 'white',
                    transition: 'all 0.2s',
                    '&:hover': {
                      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    },
                    '&.Mui-focused': {
                      boxShadow: '0 0 0 3px rgba(73,109,175,0.1)',
                    },
                  },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" sx={{ color: isSearching ? '#d1d5db' : '#9ca3af' }} />
                    </InputAdornment>
                  ),
                  endAdornment: searchQuery && (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={handleClearSearch} disabled={isSearching}>
                        <Clear fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            )}
            {!hasPermission('accessAllStates') && (
              <TextField
                size="small"
                placeholder="Search states..."
                value={searchQuery}
                onChange={(e) => handleSearchChangeForUser(e.target.value)}
                disabled={isSearching}
                sx={{
                  minWidth: 280,
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" sx={{ color: isSearching ? '#d1d5db' : '#9ca3af' }} />
                    </InputAdornment>
                  ),
                }}
              />
            )}

            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_: React.MouseEvent<HTMLElement>, newMode: 'grid' | 'table' | null) => {
                if (newMode !== null) {
                  handleViewModeChange(newMode);
                }
              }}
              sx={{
                bgcolor: '#f3f4f6',
                borderRadius: '10px',
                '& .MuiToggleButton-root': {
                  border: 'none',
                  px: 2,
                  py: 1,
                  color: '#6b7280',
                  '&.Mui-selected': {
                    bgcolor: 'white',
                    color: '#496daf',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    '&:hover': {
                      bgcolor: 'white',
                    },
                  },
                },
              }}
            >
              <Tooltip title="Grid View">
                <ToggleButton value="grid">
                  <GridView fontSize="small" />
                </ToggleButton>
              </Tooltip>
              <Tooltip title="Table View">
                <ToggleButton value="table">
                  <TableRows fontSize="small" />
                </ToggleButton>
              </Tooltip>
            </ToggleButtonGroup>
          </Box>
        </Box>
      </Box>

      {/* Content Section */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 3 }}>
        {filteredStates.length > 0 || userFromApi?.role !== 'unassigned' ? (
          filteredStates.length === 0 && searchQuery.trim() ? (
            // Empty State
            <Paper
              elevation={0}
              sx={{
                p: 6,
                textAlign: 'center',
                bgcolor: 'white',
                borderRadius: '16px',
                border: '1px solid #e5e7eb',
              }}
            >
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  bgcolor: '#f3f4f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 3,
                }}
              >
                <Search sx={{ fontSize: 40, color: '#9ca3af' }} />
              </Box>
              <Typography variant="h6" sx={{ color: '#111827', fontWeight: 600, mb: 1 }}>
                No states found
              </Typography>
              <Typography variant="body2" sx={{ color: '#6b7280', mb: 3 }}>
                No states match your search "{searchQuery}". Try a different term.
              </Typography>
              <IconButton
                onClick={handleClearSearch}
                sx={{
                  bgcolor: '#f3f4f6',
                  borderRadius: '8px',
                  px: 2,
                  py: 1,
                  '&:hover': { bgcolor: '#e5e7eb' },
                }}
              >
                <Clear fontSize="small" sx={{ mr: 0.5 }} />
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Clear search
                </Typography>
              </IconButton>
            </Paper>
          ) : viewMode === 'grid' ? (
            // Grid View
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 3 }}>
              {filteredStates.map((state: StateModel) => (
                <Paper
                  key={state.uId}
                  onClick={() => handleStateSelect(state.stateName, state.uId)}
                  elevation={0}
                  sx={{
                    p: 3,
                    borderRadius: '16px',
                    border: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative',
                    overflow: 'hidden',
                    bgcolor: 'white',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 24px rgba(0,0,0,0.1)',
                    },
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '4px',
                      bgcolor: '#496daf',
                      transform: 'scaleX(0)',
                      transition: 'transform 0.3s',
                    },
                    '&:hover::before': {
                      transform: 'scaleX(1)',
                    },
                  }}
                >
                  {/* Header */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                    <Box sx={{ flex: 1, pr: 2 }}>
                      <Typography variant="h6" sx={{ color: '#111827', fontWeight: 700, mb: 0.5, lineHeight: 1.3 }}>
                        {state.stateName || 'State Name'}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <TrendingUp fontSize="small" sx={{ fontSize: 16 }} />
                        {state.totalDocument ?? 0} documents
                      </Typography>
                    </Box>
                    <Chip
                      label={state.stateInitial || 'SN'}
                      sx={{
                        bgcolor: '#496daf',
                        color: 'white',
                        fontWeight: 700,
                        fontSize: '0.75rem',
                        height: 28,
                        borderRadius: '8px',
                      }}
                    />
                  </Box>

                  {/* Metrics Grid */}
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: 1.5,
                      mb: 2,
                      pt: 2,
                      borderTop: '1px solid #f3f4f6',
                    }}
                  >
                    {[
                      { label: 'Training', value: state.metrics?.training, color: '#3b82f6' },
                      { label: 'Escalated', value: state.metrics?.escalated, color: '#ef4444' },
                      { label: 'Ready', value: state.metrics?.readyForProduction, color: '#10b981' },
                      { label: 'Testing', value: state.metrics?.testing, color: '#f59e0b' },
                    ].map((metric) => (
                      <Box
                        key={metric.label}
                        sx={{
                          bgcolor: '#f9fafb',
                          borderRadius: '10px',
                          p: 1.5,
                          transition: 'all 0.2s',
                          '&:hover': {
                            bgcolor: '#f3f4f6',
                          },
                        }}
                      >
                        <Typography variant="caption" sx={{ color: '#6b7280', display: 'block', mb: 0.5, fontSize: '0.7rem' }}>
                          {metric.label}
                        </Typography>
                        {isMetricsLoading && !state.metrics ? (
                          <MetricsSkeleton />
                        ) : (
                          <Typography variant="h6" sx={{ color: metric.color, fontWeight: 700, fontSize: '1.25rem' }}>
                            {metric.value ?? 0}
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Box>

                  {!!state.versionMismatchDetectionEnabled && (state.metrics?.unresolvedProposalCount ?? 0) > 0 && (
                    <Box
                      onClick={(e) => handlePendingApprovalClick(e, state.stateName, state.uId)}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        bgcolor: '#eff6ff',
                        border: '1px solid #dbeafe',
                        borderRadius: '12px',
                        p: 1.5,
                        mb: 2,
                        cursor: 'pointer',
                        transition: 'background-color 0.2s',
                        '&:hover': { bgcolor: '#dbeafe' },
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                        <AccessTime sx={{ color: '#496daf', fontSize: 20, flexShrink: 0 }} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" sx={{ color: '#111827', fontWeight: 700, lineHeight: 1.3, mb: 0 }}>
                            Pending Approval
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#6b7280', mt: 0.25, display: 'block' }}>
                            New versions to review
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                        <Typography variant="h6" sx={{ color: '#496daf', fontWeight: 700 }}>
                          {state.metrics?.unresolvedProposalCount}
                        </Typography>
                        <ChevronRight sx={{ color: '#496daf', fontSize: 20 }} />
                      </Box>
                    </Box>
                  )}

                  {/* Published Section */}
                  <Box
                    sx={{
                      pt: 2,
                      borderTop: '1px solid #f3f4f6',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Typography variant="body2" sx={{ color: '#6b7280', fontWeight: 500 }}>
                      Published
                    </Typography>
                    {isMetricsLoading && !state.metrics ? (
                      <MetricsSkeleton />
                    ) : (
                      <Typography variant="h6" sx={{ color: '#8b5cf6', fontWeight: 700 }}>
                        {state.metrics?.publishedToProduction ?? 0}
                      </Typography>
                    )}
                  </Box>
                </Paper>
              ))}
            </Box>
          ) : (
            // Table View
            <Paper
              elevation={0}
              sx={{
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid #e5e7eb',
              }}
            >
              <TableContainer sx={{ maxHeight: 'calc(100vh - 240px)' }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      {['State', 'Code', 'Training', 'Testing', 'Escalated', 'Ready', 'Published', 'Total'].map((header) => (
                        <TableCell
                          key={header}
                          sx={{
                            bgcolor: '#f9fafb',
                            color: '#374151',
                            fontWeight: 700,
                            fontSize: '0.875rem',
                            borderBottom: '2px solid #e5e7eb',
                            py: 2,
                          }}
                        >
                          {header}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredStates.map((state: StateModel, index) => (
                      <TableRow
                        key={state.uId}
                        onClick={() => handleStateSelect(state.stateName, state.uId)}
                        sx={{
                          cursor: 'pointer',
                          bgcolor: index % 2 === 0 ? 'white' : '#f9fafb',
                          transition: 'all 0.2s',
                          '&:hover': {
                            bgcolor: '#eff6ff',
                            transform: 'scale(1.01)',
                          },
                        }}
                      >
                        <TableCell sx={{ py: 2.5, fontWeight: 600, color: '#111827' }}>{state.stateName || 'State Name'}</TableCell>
                        <TableCell>
                          <Chip
                            label={state.stateInitial || 'SN'}
                            size="small"
                            sx={{
                              bgcolor: '#dbeafe',
                              color: '#1e40af',
                              fontWeight: 600,
                              fontSize: '0.75rem',
                            }}
                          />
                        </TableCell>
                        <TableCell>{isMetricsLoading && !state.metrics ? <TableMetricsSkeleton /> : (state.metrics?.training ?? 0)}</TableCell>
                        <TableCell>{isMetricsLoading && !state.metrics ? <TableMetricsSkeleton /> : (state.metrics?.testing ?? 0)}</TableCell>
                        <TableCell>{isMetricsLoading && !state.metrics ? <TableMetricsSkeleton /> : (state.metrics?.escalated ?? 0)}</TableCell>
                        <TableCell>{isMetricsLoading && !state.metrics ? <TableMetricsSkeleton /> : (state.metrics?.readyForProduction ?? 0)}</TableCell>
                        <TableCell>{isMetricsLoading && !state.metrics ? <TableMetricsSkeleton /> : (state.metrics?.publishedToProduction ?? 0)}</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#496daf' }}>{state.totalDocument ?? 0}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )
        ) : (
          <Paper
            elevation={0}
            sx={{
              p: 4,
              bgcolor: '#fef2f2',
              borderRadius: '16px',
              border: '1px solid #fecaca',
            }}
          >
            <Typography sx={{ color: '#dc2626', fontWeight: 500 }}>No states assigned! Please contact admin.</Typography>
          </Paper>
        )}
      </Box>
    </Box>
  );
};

export default StatesListContent;
