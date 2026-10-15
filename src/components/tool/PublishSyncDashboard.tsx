import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Paper, TextField, InputAdornment, FormControl, InputLabel, Select, MenuItem, Button, Chip, IconButton, Collapse, Checkbox, Tooltip, SelectChangeEvent, CircularProgress, Link } from '@mui/material';
import { Search, Sync, ExpandMore, ExpandLess, Clear, CheckCircle, Schedule, Error as ErrorIcon, SyncAlt, Refresh, Description, ChevronLeft, ChevronRight, FileDownload, DeleteOutline } from '@mui/icons-material';
import { useGlobalStore } from '../../store/useStore';
import { PublishSyncTask, changeTypeLabels } from '../../models/PublishSyncTaskModel';
import { getAllPublishSyncTasks } from '../../functions/publishSyncFunctions/getAllPublishSyncTasks';
import { triggerSync } from '../../functions/publishSyncFunctions/triggerSync';
import { deleteSyncCard } from '../../functions/publishSyncFunctions/deleteSyncCard';
import { useSnackbar } from '../ui/SnackbarProvider';
import { format } from 'date-fns';
import { SyncColumnLoadingMore, PublishSyncDashboardSkeleton } from '../ui/AllSkeletionList';

// Helper function to format user name from email
const formatUserName = (email: string): string => {
  if (!email) return 'Unknown';
  if (!email.includes('@')) return email;
  const namePart = email.split('@')[0];
  return namePart
    .split(/[._]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Helper function to get change type display info
const getChangeTypeInfo = (changeType: string) => {
  return (
    changeTypeLabels[changeType] || {
      label: changeType.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      color: 'var(--grey-300)',
      bgColor: 'var(--grey-100)',
    }
  );
};

// Version-level change types
const versionLevelChangeTypes = ['version_activation', 'version_deactivation', 'ready_for_production', 'publish_to_production', 'training_approval'];

// Helper function to determine if task has version-level changes
const hasVersionLevelChanges = (changeDetails: { changeType: string }[]): boolean => {
  return changeDetails.some((change) => versionLevelChangeTypes.includes(change.changeType));
};

// Column configuration using escalations Kanban board colors
const columnConfig: Record<
  string,
  {
    title: string;
    icon: React.ReactNode;
    color: string;
    bgColor: string;
    borderColor: string;
    chipBg: string;
  }
> = {
  pending: {
    title: 'Pending',
    icon: <Schedule sx={{ color: '#895D0B' }} />,
    color: '#d97706',
    bgColor: '#faf8ed',
    borderColor: '#f5e6b3',
    chipBg: '#895D0B',
  },
  in_progress: {
    title: 'In Progress',
    icon: <Sync sx={{ color: '#1565c0' }} />,
    color: '#1565c0',
    bgColor: '#e3f2fd',
    borderColor: '#bbdefb',
    chipBg: '#1565c0',
  },
  synced: {
    title: 'Synced',
    icon: <CheckCircle />,
    color: '#2e7d32',
    bgColor: '#e8f5e9',
    borderColor: '#c8e6c9',
    chipBg: '#2e7d32',
  },
  failed: {
    title: 'Failed',
    icon: <ErrorIcon />,
    color: '#c62828',
    bgColor: '#ffebee',
    borderColor: '#ffcdd2',
    chipBg: '#c62828',
  },
};

// Sync Task Card Component
interface SyncTaskCardProps {
  task: PublishSyncTask;
  isSelected: boolean;
  onSelect: (taskId: string) => void;
  onSync: (task: PublishSyncTask) => void;
  onRetry?: (task: PublishSyncTask) => void;
  onDelete?: (task: PublishSyncTask) => void;
  isSyncing?: boolean;
  isDeleting?: boolean;
  onNavigate: (task: PublishSyncTask) => void;
}

const SyncTaskCard: React.FC<SyncTaskCardProps> = ({ task, isSelected, onSelect, onSync, onRetry, onDelete, isSyncing = false, isDeleting = false, onNavigate }) => {
  const [expanded, setExpanded] = useState(false);
  const latestChange = task.changeDetails[0];
  const normalizedStatus = task.syncedStatus?.toLowerCase().replace(/[_\s]/g, '');
  const isFailed = normalizedStatus === 'failed';
  const isPending = normalizedStatus === 'pending';
  const isInProgress = normalizedStatus === 'inprogress';
  const showCheckbox = isPending || isFailed;
  const hasLeftMargin = showCheckbox;

  return (
    <Paper
      elevation={isSelected ? 2 : 1}
      sx={{
        p: 2,
        mb: 1.5,
        borderRadius: '8px',
        border: isSelected ? '2px solid #496daf' : '1px solid #e5e7eb',
        backgroundColor: '#fff',
        transition: 'all 0.2s ease',
        opacity: isSyncing ? 0.7 : 1,
        boxShadow: isSelected ? 2 : '0 1px 3px rgba(0,0,0,0.08)',
        '&:hover': {
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          borderColor: isSelected ? '#496daf' : '#d1d5db',
        },
      }}
    >
      {/* Header Row */}
      <Box display="flex" alignItems="flex-start" justifyContent="space-between" gap={1}>
        <Box display="flex" alignItems="flex-start" gap={1} flex={1}>
          {showCheckbox && <Checkbox size="small" checked={isSelected} onChange={() => onSelect(task.uId)} disabled={isSyncing || isDeleting} sx={{ mt: -0.5, ml: -0.5 }} />}
          <Box flex={1}>
            {/* Document Name */}
            <Box display="flex" alignItems="flex-start" gap={1} mb={0.5} minWidth={0}>
              <Description sx={{ fontSize: 16, color: 'var(--primary-main)', mt: 0.25, flexShrink: 0 }} />
              <Tooltip title={task.documentName} placement="top">
                <Link
                  component="button"
                  variant="subtitle2"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate(task);
                  }}
                  sx={{
                    fontWeight: 600,
                    color: 'var(--grey-300)',
                    lineHeight: 1.4,
                    textDecoration: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    wordBreak: 'break-word',
                    maxWidth: '100%',
                    minWidth: 0,
                    '&:hover': {
                      color: 'var(--primary-main)',
                      textDecoration: 'underline',
                    },
                  }}
                >
                  {task.documentName}
                </Link>
              </Tooltip>
            </Box>

            {/* State & Version */}
            <Box display="flex" alignItems="center" gap={1} flexWrap="wrap" mb={1} ml={3}>
              <Chip
                label={task.stateName}
                size="small"
                sx={{
                  height: 22,
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--common-white)',
                }}
              />
              <Typography variant="caption" color="text.secondary">
                {task.versionName ? `v${task.versionName}` : ''}
              </Typography>
            </Box>

            {/* Change Type Badges - Show all unique change types */}
            <Box ml={3} display="flex" flexWrap="wrap" gap={0.5}>
              {/* Get unique change types */}
              {Array.from(new Set(task.changeDetails.map((c) => c.changeType))).map((changeType) => {
                const info = getChangeTypeInfo(changeType);
                return (
                  <Chip
                    key={changeType}
                    label={info.label}
                    size="small"
                    sx={{
                      height: 24,
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      backgroundColor: info.bgColor,
                      color: info.color,
                    }}
                  />
                );
              })}
            </Box>
          </Box>
        </Box>

        {/* Action Buttons */}
        {isPending && (
          <Tooltip title="Sync this item">
            <span>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onSync(task);
                }}
                disabled={isSyncing}
                sx={{
                  color: 'var(--primary-main)',
                  border: '1px solid var(--primary-light)',
                  '&:hover': {
                    backgroundColor: 'var(--primary-main)',
                    color: '#fff',
                  },
                }}
              >
                {isSyncing ? <CircularProgress size={16} /> : <Sync fontSize="small" />}
              </IconButton>
            </span>
          </Tooltip>
        )}
        {isFailed && (
          <Box display="flex" alignItems="center" gap={0.75}>
            {onDelete && (
              <Tooltip title="Delete failed sync card">
                <span>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(task);
                    }}
                    disabled={isSyncing || isDeleting}
                    sx={{
                      color: 'var(--error-main)',
                      border: '1px solid #fecaca',
                      '&:hover': {
                        backgroundColor: 'var(--error-main)',
                        color: '#fff',
                      },
                    }}
                  >
                    {isDeleting ? <CircularProgress size={16} /> : <DeleteOutline fontSize="small" />}
                  </IconButton>
                </span>
              </Tooltip>
            )}
            {onRetry && (
              <Tooltip title="Retry sync">
                <span>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRetry(task);
                    }}
                    disabled={isSyncing || isDeleting}
                    sx={{
                      color: 'var(--warning-main)',
                      border: '1px solid var(--warning-light)',
                      '&:hover': {
                        backgroundColor: 'var(--warning-main)',
                        color: '#fff',
                      },
                    }}
                  >
                    {isSyncing ? <CircularProgress size={16} /> : <Refresh fontSize="small" />}
                  </IconButton>
                </span>
              </Tooltip>
            )}
          </Box>
        )}
        {isInProgress && (
          <Chip
            icon={<Sync sx={{ fontSize: 14, animation: 'spin 2s linear infinite', '@keyframes spin': { '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } } }} />}
            label="Syncing..."
            size="small"
            sx={{
              height: 24,
              fontSize: '0.7rem',
              fontWeight: 600,
              backgroundColor: '#fef3c7',
              color: '#d97706',
              '& .MuiChip-icon': {
                color: '#d97706',
              },
            }}
          />
        )}
      </Box>

      {/* Changed By & Date */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mt={1.5} ml={hasLeftMargin ? 3 : 0}>
        <Typography variant="caption" color="text.secondary">
          By: {formatUserName(latestChange?.changedBy || task.createdBy || '')}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {latestChange?.changedAt ? format(new Date(latestChange.changedAt), 'MMM d, yyyy h:mm a') : task.createdOn ? format(new Date(task.createdOn), 'MMM d, yyyy h:mm a') : 'N/A'}
        </Typography>
      </Box>

      {/* Changes Dropdown */}
      {task.changeDetails.length > 0 && (
        <>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            onClick={() => setExpanded(!expanded)}
            sx={{
              cursor: 'pointer',
              mt: 1,
              py: 0.5,
              px: 1,
              ml: isPending || isFailed ? 2 : -1,
              mr: -1,
              borderRadius: 1,
              backgroundColor: expanded ? 'var(--grey-100)' : 'transparent',
              '&:hover': {
                backgroundColor: 'var(--grey-100)',
              },
            }}
          >
            <Typography variant="caption" fontWeight={500} color="text.secondary">
              Changes ({task.changeDetails.length})
            </Typography>
            {expanded ? <ExpandLess fontSize="small" color="action" /> : <ExpandMore fontSize="small" color="action" />}
          </Box>

          <Collapse in={expanded}>
            <Box
              sx={{
                mt: 1,
                p: 1.5,
                backgroundColor: 'var(--grey-100)',
                borderRadius: 1,
                ml: hasLeftMargin ? 3 : 0,
              }}
            >
              {task.changeDetails.map((change, index) => {
                const info = getChangeTypeInfo(change.changeType);
                return (
                  <Box
                    key={index}
                    sx={{
                      mb: index < task.changeDetails.length - 1 ? 1.5 : 0,
                      pb: index < task.changeDetails.length - 1 ? 1.5 : 0,
                      borderBottom: index < task.changeDetails.length - 1 ? '1px solid var(--grey-200)' : 'none',
                    }}
                  >
                    <Chip
                      label={info.label}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.65rem',
                        fontWeight: 600,
                        backgroundColor: info.bgColor,
                        color: info.color,
                        mb: 1,
                      }}
                    />
                    <Typography variant="caption" display="block" color="text.secondary" sx={{ mb: 0.3 }}>
                      <strong>From:</strong> {change.oldValue || 'N/A'} → <strong>To:</strong> {change.newValue || 'N/A'}
                    </Typography>
                    <Typography variant="caption" display="block" color="text.secondary" sx={{ mb: 0.3 }}>
                      <strong>By:</strong> {formatUserName(change.changedBy)}
                    </Typography>
                    <Typography variant="caption" display="block" color="text.secondary">
                      <strong>At:</strong> {change.changedAt ? format(new Date(change.changedAt), 'MMM d, yyyy h:mm a') : 'N/A'}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Collapse>
        </>
      )}

      {/* Synced Info for Synced/Failed tasks */}
      {(normalizedStatus === 'completed' || normalizedStatus === 'failed') && task.syncedOn && (
        <Box mt={1.5} pt={1} borderTop="1px solid var(--grey-200)">
          <Box display="flex" alignItems="center" gap={0.5}>
            {normalizedStatus === 'completed' ? <CheckCircle sx={{ fontSize: 14, color: 'var(--success-main)' }} /> : <ErrorIcon sx={{ fontSize: 14, color: 'var(--error-main)' }} />}
            <Typography variant="caption" color={normalizedStatus === 'completed' ? 'var(--success-main)' : 'var(--error-main)'}>
              {normalizedStatus === 'completed' ? 'Synced' : 'Failed'} on {format(new Date(task.syncedOn), 'MMM d, yyyy h:mm a')}
              {task.syncedBy && ` by ${formatUserName(task.syncedBy)}`}
            </Typography>
          </Box>
          {/* Sync Error Message for Failed tasks */}
          {normalizedStatus === 'failed' && task.syncError && (
            <Box
              mt={1}
              p={1}
              sx={{
                backgroundColor: '#fef2f2',
                borderRadius: 1,
                border: '1px solid #fecaca',
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  color: '#b91c1c',
                  display: 'block',
                  wordBreak: 'break-word',
                }}
              >
                <strong>Error:</strong> {task.syncError.trim()}
              </Typography>
            </Box>
          )}
        </Box>
      )}
    </Paper>
  );
};

// Column Component
interface SyncColumnProps {
  status: 'pending' | 'in_progress' | 'synced' | 'failed';
  tasks: PublishSyncTask[];
  selectedTasks: string[];
  onSelectTask: (taskId: string) => void;
  onSyncTask: (task: PublishSyncTask) => void;
  onRetryTask: (task: PublishSyncTask) => void;
  onDeleteTask?: (task: PublishSyncTask) => void;
  syncingTasks: string[];
  deletingTasks?: string[];
  isCollapsible?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate: (task: PublishSyncTask) => void;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  hasMore?: boolean;
  totalCount?: number;
}

const SyncColumn: React.FC<SyncColumnProps> = ({ status, tasks, selectedTasks, onSelectTask, onSyncTask, onRetryTask, onDeleteTask, syncingTasks, deletingTasks = [], isCollapsible = false, isCollapsed = false, onToggleCollapse, onNavigate, onLoadMore, isLoadingMore = false, hasMore = false, totalCount = 0 }) => {
  const config = columnConfig[status];
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Handle scroll event for lazy loading
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current || isLoadingMore || !hasMore || !onLoadMore) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    // Load more when scrolled to bottom (within 50px threshold)
    if (scrollHeight - scrollTop - clientHeight < 50) {
      onLoadMore();
    }
  }, [isLoadingMore, hasMore, onLoadMore]);

  // Collapsed view
  if (isCollapsible && isCollapsed) {
    return (
      <Box
        sx={{
          width: 56,
          minWidth: 56,
          maxWidth: 56,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: config.bgColor,
          borderRadius: '8px',
          border: `2px solid ${config.borderColor}`,
          overflow: 'hidden',
          transition: 'all 0.3s ease',
          cursor: 'pointer',
          '&:hover': {
            borderColor: config.color,
          },
        }}
        onClick={onToggleCollapse}
      >
        {/* Collapsed Header */}
        <Box
          sx={{
            p: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Tooltip title={`Expand ${config.title} column`} placement="left">
            <IconButton size="small" sx={{ color: config.color }}>
              <ChevronLeft fontSize="small" />
            </IconButton>
          </Tooltip>
          <Box sx={{ color: config.color, display: 'flex' }}>{config.icon}</Box>
          <Chip
            label={totalCount > 0 ? totalCount : tasks.length}
            size="small"
            sx={{
              height: 24,
              minWidth: 24,
              backgroundColor: '#fff',
              color: config.color,
              fontWeight: 600,
              border: `1px solid ${config.borderColor}`,
              '& .MuiChip-label': {
                px: 0.5,
              },
            }}
          />
        </Box>
        {/* Vertical Title */}
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
          }}
        >
          <Typography
            variant="caption"
            fontWeight={600}
            sx={{
              color: config.color,
              writingMode: 'vertical-rl',
              textOrientation: 'mixed',
              transform: 'rotate(180deg)',
              letterSpacing: 1,
            }}
          >
            {config.title}
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 300,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#fff',
        borderRadius: '8px',
        border: '2px solid #e5e7eb',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        overflowX: 'auto',
      }}
    >
      {/* Column Header */}
      <Box
        sx={{
          backgroundColor: config.bgColor,
          p: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          border: `2px solid ${config.borderColor}`,
          borderRadius: '8px',
          m: 1,
          flexShrink: 0,
        }}
      >
        <Box display="flex" alignItems="center" gap={1}>
          <Box sx={{ color: config.color, display: 'flex' }}>{config.icon}</Box>
          <Typography variant="subtitle1" fontWeight={600} sx={{ color: '#374151' }}>
            {config.title}
          </Typography>
        </Box>
        <Box display="flex" alignItems="center" gap={0.5}>
          <Chip
            label={totalCount > 0 ? totalCount : tasks.length}
            size="small"
            sx={{
              height: 24,
              minWidth: 28,
              backgroundColor: '#fff',
              color: config.color,
              fontWeight: 600,
              border: `1px solid ${config.borderColor}`,
            }}
          />
          {isCollapsible && onToggleCollapse && (
            <Tooltip title={`Collapse ${config.title} column`}>
              <IconButton size="small" onClick={onToggleCollapse} sx={{ color: config.color }}>
                <ChevronRight fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Box>

      {/* Tasks List - Scrollable */}
      <Box
        ref={scrollContainerRef}
        onScroll={handleScroll}
        sx={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          p: 2,
          backgroundColor: '#fff',
        }}
      >
        {tasks.length === 0 && !isLoadingMore ? (
          <Box display="flex" alignItems="center" justifyContent="center" height={100} bgcolor="#fff" borderRadius={2} border="1px dashed var(--grey-200)">
            <Typography variant="body2" color="text.secondary">
              No {status.replace('_', ' ')} tasks
            </Typography>
          </Box>
        ) : (
          <>
            {tasks.map((task) => (
              <SyncTaskCard
                key={task.uId}
                task={task}
                isSelected={selectedTasks.includes(task.uId)}
                onSelect={onSelectTask}
                onSync={onSyncTask}
                onRetry={status === 'failed' ? onRetryTask : undefined}
                onDelete={status === 'failed' ? onDeleteTask : undefined}
                isSyncing={syncingTasks.includes(task.uId)}
                isDeleting={deletingTasks.includes(task.uId)}
                onNavigate={onNavigate}
              />
            ))}
            {/* Loading skeleton for more cards */}
            {isLoadingMore && <SyncColumnLoadingMore count={2} />}
            {/* End of list indicator */}
            {!hasMore && tasks.length > 0 && (
              <Box display="flex" justifyContent="center" py={1}>
                <Typography variant="caption" color="text.secondary">
                  No more items
                </Typography>
              </Box>
            )}
          </>
        )}
      </Box>
    </Box>
  );
};

// Main Dashboard Component
const PublishSyncDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { showSnackbar } = useSnackbar();
  const { states, fetchAllStates } = useGlobalStore();

  // State
  const [loading, setLoading] = useState(true);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [syncingTasks, setSyncingTasks] = useState<string[]>([]);
  const [deletingTasks, setDeletingTasks] = useState<string[]>([]);
  const [failedColumnCollapsed, setFailedColumnCollapsed] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Initial page size for lazy loading
  const INITIAL_PAGE_SIZE = 10;
  const PAGE_SIZE_INCREMENT = 10;

  // Status values for API calls
  const statusValues = ['Pending', 'InProgress', 'Completed', 'Failed'] as const;
  type StatusType = (typeof statusValues)[number];

  // Per-column state for lazy loading
  interface ColumnState {
    tasks: PublishSyncTask[];
    pageSize: number;
    totalCount: number;
    hasMore: boolean;
    isLoading: boolean;
  }

  const [columnStates, setColumnStates] = useState<Record<StatusType, ColumnState>>({
    Pending: { tasks: [], pageSize: INITIAL_PAGE_SIZE, totalCount: 0, hasMore: true, isLoading: false },
    InProgress: { tasks: [], pageSize: INITIAL_PAGE_SIZE, totalCount: 0, hasMore: true, isLoading: false },
    Completed: { tasks: [], pageSize: INITIAL_PAGE_SIZE, totalCount: 0, hasMore: true, isLoading: false },
    Failed: { tasks: [], pageSize: INITIAL_PAGE_SIZE, totalCount: 0, hasMore: true, isLoading: false },
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterState, setFilterState] = useState('');
  const [filterChangeType, setFilterChangeType] = useState('');
  const [stateFilterTouched, setStateFilterTouched] = useState(false);
  const [changeTypeFilterTouched, setChangeTypeFilterTouched] = useState(false);

  // Fetch tasks for a specific status
  const fetchTasksForStatus = useCallback(
    async (status: StatusType, pageSize: number) => {
      // Set loading state for this column
      setColumnStates((prev) => ({
        ...prev,
        [status]: { ...prev[status], isLoading: true },
      }));

      try {
        const response = await getAllPublishSyncTasks({
          page: 1,
          pageSize,
          syncedStatus: status as any,
          ...(filterState && { stateUId: filterState }),
          ...(filterChangeType && { changeType: filterChangeType }),
          ...(searchQuery && { searchQuery }),
        });

        if (response && response.success && response.data && Array.isArray(response.data.data)) {
          const tasksData = response.data.data;
          const totalCount = response.data.totalCount || 0;
          const hasMore = tasksData.length < totalCount;

          setColumnStates((prev) => ({
            ...prev,
            [status]: {
              tasks: tasksData,
              pageSize,
              totalCount,
              hasMore,
              isLoading: false,
            },
          }));
        } else {
          setColumnStates((prev) => ({
            ...prev,
            [status]: { ...prev[status], isLoading: false, hasMore: false },
          }));
        }
      } catch (error) {
        console.error(`Error fetching ${status} tasks:`, error);
        setColumnStates((prev) => ({
          ...prev,
          [status]: { ...prev[status], isLoading: false, hasMore: false },
        }));
      }
    },
    [filterState, filterChangeType, searchQuery]
  );

  // Fetch all tasks initially - calls 4 times for each status
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      // Make 4 parallel API calls for each status with initial page size
      const statusPromises = statusValues.map((status) =>
        getAllPublishSyncTasks({
          page: 1,
          pageSize: INITIAL_PAGE_SIZE,
          syncedStatus: status as any,
          ...(filterState && { stateUId: filterState }),
          ...(filterChangeType && { changeType: filterChangeType }),
          ...(searchQuery && { searchQuery }),
        })
      );

      const responses = await Promise.all(statusPromises);

      // Update column states with responses
      const newColumnStates: Record<StatusType, ColumnState> = {
        Pending: { tasks: [], pageSize: INITIAL_PAGE_SIZE, totalCount: 0, hasMore: true, isLoading: false },
        InProgress: { tasks: [], pageSize: INITIAL_PAGE_SIZE, totalCount: 0, hasMore: true, isLoading: false },
        Completed: { tasks: [], pageSize: INITIAL_PAGE_SIZE, totalCount: 0, hasMore: true, isLoading: false },
        Failed: { tasks: [], pageSize: INITIAL_PAGE_SIZE, totalCount: 0, hasMore: true, isLoading: false },
      };

      responses.forEach((response, index) => {
        const status = statusValues[index];
        if (response && response.success && response.data && Array.isArray(response.data.data)) {
          const tasksData = response.data.data;
          const totalCount = response.data.totalCount || 0;
          newColumnStates[status] = {
            tasks: tasksData,
            pageSize: INITIAL_PAGE_SIZE,
            totalCount,
            hasMore: tasksData.length < totalCount,
            isLoading: false,
          };
        }
      });

      setColumnStates(newColumnStates);
    } catch (error) {
      console.error('Error fetching sync tasks:', error);
      showSnackbar('Failed to fetch sync tasks', 'error');
    } finally {
      setLoading(false);
    }
  }, [filterState, filterChangeType, searchQuery, showSnackbar]);

  // Load more handler for each column
  const handleLoadMore = useCallback(
    (status: StatusType) => {
      const currentState = columnStates[status];
      if (currentState.isLoading || !currentState.hasMore) return;

      const newPageSize = currentState.pageSize + PAGE_SIZE_INCREMENT;
      fetchTasksForStatus(status, newPageSize);
    },
    [columnStates, fetchTasksForStatus]
  );

  useEffect(() => {
    fetchTasks();
    if (states.length === 0) {
      fetchAllStates();
    }
  }, []);

  // Refetch when filters change (debounced) - reset page sizes
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!loading) {
        fetchTasks();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [filterState, filterChangeType, searchQuery]);

  // Auto-refresh when there are in-progress tasks (every 10 seconds)
  useEffect(() => {
    const inProgressCount = columnStates.InProgress.totalCount || columnStates.InProgress.tasks.length;

    if (inProgressCount > 0 && !loading) {
      const intervalId = setInterval(() => {
        console.log('Auto-refreshing due to in-progress tasks...');
        fetchTasks();
      }, 10000); // 10 seconds

      return () => clearInterval(intervalId);
    }
  }, [columnStates.InProgress.totalCount, columnStates.InProgress.tasks.length, loading, fetchTasks]);

  // Get tasks from column states
  const pendingTasks = columnStates.Pending.tasks;
  const inProgressTasks = columnStates.InProgress.tasks;
  const syncedTasks = columnStates.Completed.tasks;
  const failedTasks = columnStates.Failed.tasks;

  // Combined tasks for export and other operations
  const tasks = useMemo(() => [...pendingTasks, ...inProgressTasks, ...syncedTasks, ...failedTasks], [pendingTasks, inProgressTasks, syncedTasks, failedTasks]);

  // Auto-collapse/expand failed column based on task count
  useEffect(() => {
    if (failedTasks.length === 0) {
      setFailedColumnCollapsed(true);
    } else {
      setFailedColumnCollapsed(false);
    }
  }, [failedTasks.length]);

  // Get unique change types
  const uniqueChangeTypes = useMemo(() => {
    const types = new Set<string>();
    tasks.forEach((task) => {
      task.changeDetails.forEach((change) => {
        types.add(change.changeType);
      });
    });
    return Array.from(types);
  }, [tasks]);

  // Handlers
  const handleSelectTask = (taskId: string) => {
    setSelectedTasks((prev) => (prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]));
  };

  const handleSelectAllPending = () => {
    const pendingIds = pendingTasks.map((t) => t.uId);
    const allSelected = pendingIds.every((id) => selectedTasks.includes(id));
    if (allSelected) {
      setSelectedTasks((prev) => prev.filter((id) => !pendingIds.includes(id)));
    } else {
      setSelectedTasks((prev) => [...new Set([...prev, ...pendingIds])]);
    }
  };

  const handleNavigateToDocument = (task: PublishSyncTask) => {
    // Check if any of the changes are version-level
    const isVersionLevel = hasVersionLevelChanges(task.changeDetails);

    if (isVersionLevel) {
      // Navigate to version list page for the document
      navigate(`/documents/${task.documentTypeUId}/${task.stateUId}`);
    } else {
      // Navigate to document list page for the state
      navigate(`/states/${task.stateUId}`);
    }
  };

  const handleSyncTask = async (task: PublishSyncTask) => {
    setSyncingTasks((prev) => [...prev, task.uId]);

    try {
      const syncResponse = await triggerSync({
        uIds: [task.uId],
        stateUId: task.stateUId,
      });

      // Update task status immediately based on triggerSync response
      if (syncResponse && Array.isArray(syncResponse) && syncResponse.length > 0) {
        const updatedTask = syncResponse.find((t: PublishSyncTask) => t.uId === task.uId);
        if (updatedTask) {
          const normalizedStatus = updatedTask.syncedStatus?.toLowerCase().replace(/[_\s]/g, '');

          // Update the task in column states immediately
          setColumnStates((prev) => {
            const newStates = { ...prev };
            // Update task in all columns (it might have moved)
            statusValues.forEach((status) => {
              newStates[status] = {
                ...newStates[status],
                tasks: newStates[status].tasks.map((t: PublishSyncTask) => (t.uId === task.uId ? { ...t, syncedStatus: updatedTask.syncedStatus, syncedOn: updatedTask.syncedOn, syncedBy: updatedTask.syncedBy } : t)),
              };
            });
            return newStates;
          });

          if (normalizedStatus === 'inprogress') {
            showSnackbar(`Syncing: ${task.documentName}`, 'info');
          } else if (normalizedStatus === 'completed') {
            showSnackbar(`Successfully synced: ${task.documentName}`, 'success');
          } else if (normalizedStatus === 'failed') {
            showSnackbar(`Failed to sync: ${task.documentName}`, 'error');
          } else {
            showSnackbar(`Sync initiated: ${task.documentName}`, 'success');
          }
        }
      } else {
        showSnackbar(`Sync initiated: ${task.documentName}`, 'success');
        // Refresh tasks if no immediate response
        await fetchTasks();
      }
    } catch (error) {
      console.error('Error syncing task:', error);
      showSnackbar(`Failed to sync: ${task.documentName}`, 'error');
    } finally {
      setSyncingTasks((prev) => prev.filter((id) => id !== task.uId));
      setSelectedTasks((prev) => prev.filter((id) => id !== task.uId));
    }
  };

  const handleRetryTask = async (task: PublishSyncTask) => {
    await handleSyncTask(task);
  };

  const handleDeleteTask = async (task: PublishSyncTask) => {
    setDeletingTasks((prev) => [...prev, task.uId]);
    try {
      const deleteResult = await deleteSyncCard({ stateUId: task.stateUId, syncUIds: [task.uId] });
      if (!deleteResult.ok) {
        showSnackbar(`Failed to delete card: ${task.documentName}`, 'error');
        return;
      }

      setColumnStates((prev) => ({
        ...prev,
        Failed: {
          ...prev.Failed,
          tasks: prev.Failed.tasks.filter((t) => t.uId !== task.uId),
          totalCount: Math.max((prev.Failed.totalCount || 0) - 1, 0),
        },
      }));
      setSelectedTasks((prev) => prev.filter((id) => id !== task.uId));
      if (deleteResult.notFound.includes(task.uId)) {
        showSnackbar('Sync card already removed', 'success');
      } else {
        showSnackbar('Failed sync card deleted', 'success');
      }
    } catch (error) {
      console.error('Error deleting sync card:', error);
      showSnackbar(`Failed to delete card: ${task.documentName}`, 'error');
    } finally {
      setDeletingTasks((prev) => prev.filter((id) => id !== task.uId));
    }
  };

  const handleSyncSelected = async () => {
    if (selectedTasks.length === 0) {
      showSnackbar('Please select tasks to sync', 'warning');
      return;
    }

    // Include both pending and failed tasks for sync
    const tasksToSync = [...pendingTasks, ...failedTasks].filter((t) => selectedTasks.includes(t.uId));
    if (tasksToSync.length === 0) {
      showSnackbar('No pending or failed tasks selected', 'warning');
      return;
    }

    setSyncingTasks((prev) => [...prev, ...selectedTasks]);

    try {
      // Group by stateUId and sync
      const tasksByState = tasksToSync.reduce(
        (acc, task) => {
          if (!acc[task.stateUId]) acc[task.stateUId] = [];
          acc[task.stateUId].push(task.uId);
          return acc;
        },
        {} as Record<string, string[]>
      );

      let allUpdatedTasks: PublishSyncTask[] = [];

      for (const [stateUId, uIds] of Object.entries(tasksByState)) {
        const syncResponse = await triggerSync({ uIds, stateUId });
        if (syncResponse && Array.isArray(syncResponse)) {
          allUpdatedTasks = [...allUpdatedTasks, ...syncResponse];
        }
      }
      // Update tasks in column states based on response
      if (allUpdatedTasks.length > 0) {
        setColumnStates((prev) => {
          const newStates = { ...prev };
          // Update tasks in all columns
          statusValues.forEach((status) => {
            newStates[status] = {
              ...newStates[status],
              tasks: newStates[status].tasks.map((t: PublishSyncTask) => {
                const updatedTask = allUpdatedTasks.find((ut) => ut.uId === t.uId);
                if (updatedTask) {
                  return {
                    ...t,
                    syncedStatus: updatedTask.syncedStatus,
                    syncedOn: updatedTask.syncedOn,
                    syncedBy: updatedTask.syncedBy,
                  };
                }
                return t;
              }),
            };
          });
          return newStates;
        });

        const inProgressCount = allUpdatedTasks.filter((t) => t.syncedStatus?.toLowerCase().replace(/[_\s]/g, '') === 'inprogress').length;
        const completedCount = allUpdatedTasks.filter((t) => t.syncedStatus?.toLowerCase() === 'completed').length;
        const failedCount = allUpdatedTasks.filter((t) => t.syncedStatus?.toLowerCase() === 'failed').length;

        if (inProgressCount > 0) {
          showSnackbar(`${inProgressCount} task(s) syncing...`, 'info');
        }
        if (completedCount > 0) {
          showSnackbar(`${completedCount} task(s) synced successfully`, 'success');
        }
        if (failedCount > 0) {
          showSnackbar(`${failedCount} task(s) failed to sync`, 'error');
        }
      } else {
        showSnackbar(`Syncing ${selectedTasks.length} tasks...`, 'success');
        await fetchTasks();
      }
    } catch (error) {
      console.error('Error syncing tasks:', error);
      showSnackbar('Failed to sync some tasks', 'error');
    } finally {
      setSyncingTasks([]);
      setSelectedTasks([]);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterState('');
    setFilterChangeType('');
    setStateFilterTouched(false);
    setChangeTypeFilterTouched(false);
  };

  const hasActiveFilters = searchQuery || filterState || filterChangeType;

  // Export handler
  const handleExport = async () => {
    setExporting(true);
    try {
      // Fetch the full filtered result set for each status, not just what's loaded on screen
      const statusResponses = await Promise.all(
        statusValues.map((status) => {
          const totalCount = columnStates[status].totalCount;
          if (totalCount === 0) {
            return Promise.resolve({ success: true, data: { data: [], totalCount: 0 } });
          }
          return getAllPublishSyncTasks({
            page: 1,
            pageSize: totalCount,
            syncedStatus: status as any,
            ...(filterState && { stateUId: filterState }),
            ...(filterChangeType && { changeType: filterChangeType }),
            ...(searchQuery && { searchQuery }),
          });
        })
      );

      const allTasks: PublishSyncTask[] = [];
      statusResponses.forEach((response) => {
        if (response && response.success && response.data && Array.isArray(response.data.data)) {
          allTasks.push(...response.data.data);
        } else {
          throw new Error('Failed to fetch complete export data');
        }
      });

      // Prepare data for export
      const exportData = allTasks.map((task) => ({
        'Document Name': task.documentName,
        State: task.stateName,
        Version: task.versionName || '',
        Status: task.syncedStatus,
        'Change Types': task.changeDetails.map((c) => c.changeType).join(', '),
        'Changed By': task.changeDetails[0]?.changedBy || '',
        'Changed At': task.changeDetails[0]?.changedAt ? format(new Date(task.changeDetails[0].changedAt), 'yyyy-MM-dd HH:mm:ss') : '',
        'Synced On': task.syncedOn ? format(new Date(task.syncedOn), 'yyyy-MM-dd HH:mm:ss') : '',
        'Synced By': task.syncedBy || '',
      }));

      // Convert to CSV
      if (exportData.length === 0) {
        showSnackbar('No data to export', 'warning');
        return;
      }

      const headers = Object.keys(exportData[0]);
      const csvContent = [
        headers.join(','),
        ...exportData.map((row) =>
          headers
            .map((header) => {
              const value = row[header as keyof typeof row] || '';
              // Escape quotes and wrap in quotes if contains comma
              const escaped = String(value).replace(/"/g, '""');
              return escaped.includes(',') || escaped.includes('\n') ? `"${escaped}"` : escaped;
            })
            .join(',')
        ),
      ].join('\n');

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `publish-sync-tasks-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showSnackbar(`Exported ${exportData.length} tasks`, 'success');
    } catch (error) {
      console.error('Error exporting tasks:', error);
      showSnackbar('Failed to export tasks', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <Box sx={{ p: 2, height: 'calc(100vh - 80px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <Box mb={2}>
          <Box>
            <Typography variant="h5" fontWeight={600} color="var(--grey-300)">
              Publish Sync
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track and synchronize document changes
            </Typography>
          </Box>
        </Box>

        {/* Filters & Actions Bar */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            borderRadius: 2,
            backgroundColor: '#fff',
            border: '1px solid var(--grey-200)',
          }}
        >
          <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
            {/* Search */}
            <TextField
              size="small"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ minWidth: 220 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />

            {/* State Filter */}
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel shrink={stateFilterTouched || undefined}>State</InputLabel>
              <Select
                value={filterState}
                label="State"
                displayEmpty={stateFilterTouched}
                onChange={(e: SelectChangeEvent) => {
                  setFilterState(e.target.value);
                  setStateFilterTouched(true);
                }}
                onClose={() => setTimeout(() => (document.activeElement as HTMLElement)?.blur(), 300)}
              >
                <MenuItem value="" onClick={() => setStateFilterTouched(true)}>
                  All States
                </MenuItem>
                {states.map((state) => (
                  <MenuItem key={state.uId} value={state.uId}>
                    {state.stateName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel shrink={changeTypeFilterTouched || undefined}>Change Type</InputLabel>
              <Select
                value={filterChangeType}
                label="Change Type"
                displayEmpty={changeTypeFilterTouched}
                onChange={(e: SelectChangeEvent) => {
                  setFilterChangeType(e.target.value);
                  setChangeTypeFilterTouched(true);
                }}
                onClose={() => setTimeout(() => (document.activeElement as HTMLElement)?.blur(), 300)}
              >
                <MenuItem value="" onClick={() => setChangeTypeFilterTouched(true)}>
                  All Types
                </MenuItem>
                {uniqueChangeTypes.map((type) => (
                  <MenuItem key={type} value={type}>
                    {getChangeTypeInfo(type).label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Tooltip title="Clear filters">
                <IconButton onClick={handleClearFilters} size="small">
                  <Clear fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            <Box flex={1} />
            {/* Refresh Button */}
            <Tooltip title="Refresh">
              <IconButton onClick={() => fetchTasks()} size="small" disabled={loading}>
                <Refresh fontSize="small" />
              </IconButton>
            </Tooltip>

            {/* Action Buttons */}
            <Button variant="outlined" size="small" onClick={handleSelectAllPending} disabled={pendingTasks.length === 0 || syncingTasks.length > 0}>
              {pendingTasks.every((t) => selectedTasks.includes(t.uId)) && pendingTasks.length > 0 ? 'Deselect All' : 'Select All'}
            </Button>

            <Button variant="outlined" size="small" onClick={handleSyncSelected} startIcon={syncingTasks.length > 0 ? <CircularProgress size={16} /> : <SyncAlt />} disabled={selectedTasks.length === 0 || syncingTasks.length > 0}>
              Sync Selected ({selectedTasks.length})
            </Button>

            <Button variant="outlined" size="small" onClick={handleExport} startIcon={exporting ? <CircularProgress size={16} /> : <FileDownload />} disabled={tasks.length === 0 || exporting}>
              Export
            </Button>
          </Box>
        </Paper>

        {/* Main Content - Kanban Board */}
        {loading ? (
          <PublishSyncDashboardSkeleton />
        ) : (
          <Box
            display="flex"
            gap={2}
            sx={{
              height: 'calc(100vh - 220px)',
              minHeight: 450,
              overflow: 'auto',
            }}
          >
            <SyncColumn status="pending" tasks={pendingTasks} selectedTasks={selectedTasks} onSelectTask={handleSelectTask} onSyncTask={handleSyncTask} onRetryTask={handleRetryTask} onDeleteTask={handleDeleteTask} syncingTasks={syncingTasks} deletingTasks={deletingTasks} onNavigate={handleNavigateToDocument} onLoadMore={() => handleLoadMore('Pending')} isLoadingMore={columnStates.Pending.isLoading} hasMore={columnStates.Pending.hasMore} totalCount={columnStates.Pending.totalCount} />
            <SyncColumn status="in_progress" tasks={inProgressTasks} selectedTasks={selectedTasks} onSelectTask={handleSelectTask} onSyncTask={handleSyncTask} onRetryTask={handleRetryTask} onDeleteTask={handleDeleteTask} syncingTasks={syncingTasks} deletingTasks={deletingTasks} onNavigate={handleNavigateToDocument} onLoadMore={() => handleLoadMore('InProgress')} isLoadingMore={columnStates.InProgress.isLoading} hasMore={columnStates.InProgress.hasMore} totalCount={columnStates.InProgress.totalCount} />
            <SyncColumn status="synced" tasks={syncedTasks} selectedTasks={selectedTasks} onSelectTask={handleSelectTask} onSyncTask={handleSyncTask} onRetryTask={handleRetryTask} onDeleteTask={handleDeleteTask} syncingTasks={syncingTasks} deletingTasks={deletingTasks} onNavigate={handleNavigateToDocument} onLoadMore={() => handleLoadMore('Completed')} isLoadingMore={columnStates.Completed.isLoading} hasMore={columnStates.Completed.hasMore} totalCount={columnStates.Completed.totalCount} />
            <SyncColumn status="failed" tasks={failedTasks} selectedTasks={selectedTasks} onSelectTask={handleSelectTask} onSyncTask={handleSyncTask} onRetryTask={handleRetryTask} onDeleteTask={handleDeleteTask} syncingTasks={syncingTasks} deletingTasks={deletingTasks} isCollapsible={true} isCollapsed={failedColumnCollapsed} onToggleCollapse={() => setFailedColumnCollapsed((prev) => !prev)} onNavigate={handleNavigateToDocument} onLoadMore={() => handleLoadMore('Failed')} isLoadingMore={columnStates.Failed.isLoading} hasMore={columnStates.Failed.hasMore} totalCount={columnStates.Failed.totalCount} />
          </Box>
        )}
      </Box>
    </>
  );
};

export default PublishSyncDashboard;
