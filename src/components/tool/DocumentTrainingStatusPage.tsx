import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Box, Typography, TextField, InputAdornment, Chip, IconButton, Avatar, Tooltip, Autocomplete, Select, MenuItem, FormControl, InputLabel, SelectChangeEvent, ToggleButtonGroup, ToggleButton, Skeleton, Button } from '@mui/material';
import { School, Handshake, PersonOutline, LocationOn, Schedule, CheckCircleOutline, PendingActions, ScienceOutlined, FileOpen, PersonAddAlt, ChevronLeft, ChevronRight } from '@mui/icons-material';
import { useGlobalStore } from '../../store/useStore';
import { DocumentType, DocumentStatus, DocumentTrainingItem } from '../../models/DocumentTrainingModel';
import { getAllDocumentVersionsAll, GetAllDocumentVersionsPayload } from '../../functions/versionFunctions/getAllDocumentVersionsAll';
import { DocumentVersionModel } from '../../models/DocumentVersionModel';
import { updateDocumentVersionDetails } from '../../functions/versionFunctions/updateDocumentVersionDate';
import { useSnackbar } from '../ui/SnackbarProvider';
import { usePermissions } from '../../hooks/usePermissions';
import { normalizeRoleToString } from '../../utils/roleHelpers';
import { Search, Clear } from '@mui/icons-material';

const PAGE_SIZE = 10;
/** Max parallel API calls per batch to avoid throttling (2 columns at a time) */
const STATUS_FETCH_BATCH_SIZE = 2;

interface ColumnState {
  data: DocumentTrainingItem[];
  page: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  totalCount: number;
}

const INITIAL_COLUMN_STATE: ColumnState = {
  data: [],
  page: 1,
  hasMore: true,
  loading: true,
  loadingMore: false,
  totalCount: 0,
};

function mapDocumentVersionToTrainingItem(row: DocumentVersionModel, stateName: string, documentType: DocumentType | '' = ''): DocumentTrainingItem {
  return {
    id: row.uId,
    uId: row.uId,
    documentName: row.DocumentName ?? '',
    state: stateName,
    stateUIDs: row.stateUId ? [row.stateUId] : [],
    status: row.status as DocumentStatus,
    documentType: (documentType || 'all') as DocumentType,
    assignedTo: row.assignedTo ?? '',
    assignedToName: row.assignedToName ?? '',
    versionUId: row.uId,
    classificationName: row.classificationName,
    updatedOn: row.updatedOn,
    pdfDocumentUId: row.pdfDocumentUId,
    totalPages: row.totalPages,
    pendingPages: row.pendingPages,
    completedPages: row.completedPages,
    reviewedBy: row.reviewedBy,
    isActualDocumentversionPresent: row.isActualDocumentversionPresent,
    versionNumber: row.versionNumber,
    versionName: row.versionName,
    usedinFewShot: row.usedinFewShot,
    isActive: row.isActive === true,
    validFrom: row.validFrom,
    validTo: row.validTo,
    versionDate: row.versionDate,
    updatedBy: row.updatedBy,
    updatedByName: row.updatedByName,
    syncedOn: row.syncedOn,
    esclationComment: row.esclationComment,
    esclatedBy: row.esclatedBy,
    esclatedOn: row.esclatedOn,
    JiraEscationCardLink: row.JiraEscationCardLink,
    isDocumentVersionStretched: row.isDocumentVersionStretched,
    formVersionDatePresentOn: row.formVersionDatePresentOn,
    assigneeHistory: row.assigneeHistory,
  };
}

// ── Skeleton Components ──────────────────────────────────────────────────────

/** Card-shaped skeleton for initial column load */
const CardSkeleton: React.FC<{ color?: string }> = ({ color = '#e2e8f0' }) => (
  <Box
    sx={{
      backgroundColor: '#ffffff',
      border: `1px solid ${color}`,
      borderRadius: '12px',
      p: 2,
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
    }}
  >
    {/* Header row */}
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Skeleton variant="rectangular" width={20} height={20} sx={{ borderRadius: '4px', flexShrink: 0 }} />
      <Skeleton variant="text" sx={{ flex: 1, fontSize: '0.9375rem' }} />
    </Box>
    {/* State row */}
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 3.5 }}>
      <Skeleton variant="circular" width={14} height={14} />
      <Skeleton variant="text" width={90} sx={{ fontSize: '0.8125rem' }} />
    </Box>
    {/* Chips */}
    <Box sx={{ display: 'flex', gap: 1 }}>
      <Skeleton variant="rounded" width={80} height={24} sx={{ borderRadius: '6px' }} />
      <Skeleton variant="rounded" width={70} height={24} sx={{ borderRadius: '6px' }} />
    </Box>
    {/* Divider */}
    <Box sx={{ borderTop: '1px solid #f1f5f9', pt: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
      <Skeleton variant="circular" width={32} height={32} />
      <Box sx={{ flex: 1 }}>
        <Skeleton variant="text" width={60} sx={{ fontSize: '0.75rem' }} />
        <Skeleton variant="text" width={110} sx={{ fontSize: '0.875rem' }} />
      </Box>
    </Box>
  </Box>
);

const LoadingSkeleton: React.FC<{ color?: string }> = ({ color }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
    {[1, 2, 3].map((i) => (
      <CardSkeleton key={i} color={color} />
    ))}
  </Box>
);

/** Slim skeleton strip shown at the bottom of a column when loading more */
const LoadMoreSkeleton: React.FC<{ color?: string }> = ({ color = '#e2e8f0' }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 0.5 }}>
    {[1, 2].map((i) => (
      <Box
        key={i}
        sx={{
          backgroundColor: '#ffffff',
          border: `1px solid ${color}`,
          borderRadius: '12px',
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          opacity: i === 2 ? 0.6 : 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Skeleton variant="rectangular" width={20} height={20} sx={{ borderRadius: '4px', flexShrink: 0 }} />
          <Skeleton variant="text" sx={{ flex: 1, fontSize: '0.9375rem' }} />
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Skeleton variant="rounded" width={80} height={22} sx={{ borderRadius: '6px' }} />
          <Skeleton variant="rounded" width={65} height={22} sx={{ borderRadius: '6px' }} />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, borderTop: '1px solid #f1f5f9', pt: 1 }}>
          <Skeleton variant="circular" width={28} height={28} />
          <Skeleton variant="text" width={100} sx={{ fontSize: '0.875rem' }} />
        </Box>
      </Box>
    ))}
  </Box>
);

// ── Main Component ────────────────────────────────────────────────────────────

const DocumentTrainingStatusPage: React.FC = () => {
  const { userFromApi, users, fetchAllUsers, states, fetchStates } = useGlobalStore();
  const { hasPermission } = usePermissions();

  const statesFetchedForUserRef = useRef<string | null>(null);
  const roleKey = userFromApi?.currentRole ?? (userFromApi?.roleEntity as { roleShortForm?: string } | undefined)?.roleShortForm ?? (userFromApi?.role as string | undefined) ?? '';
  useEffect(() => {
    const uid = userFromApi?.uId;
    if (!uid) return;
    const fetchKey = hasPermission('accessAllStates') ? `${uid}:accessAllStates` : `${uid}:${normalizeRoleToString(userFromApi.roleEntity ?? userFromApi.currentRole ?? userFromApi.role)}`;
    if (statesFetchedForUserRef.current === fetchKey) return;
    statesFetchedForUserRef.current = fetchKey;

    const fetchData = async () => {
      try {
        fetchAllUsers();
        if (hasPermission('accessAllStates')) {
          await fetchStates('accessAllStates');
        } else {
          const roleForFetch = normalizeRoleToString(userFromApi.roleEntity ?? userFromApi.currentRole ?? userFromApi.role);
          await fetchStates(roleForFetch, uid);
        }
      } catch (error) {
        console.error('Error fetching states:', error);
        statesFetchedForUserRef.current = null;
      }
    };
    fetchData();
    // Re-run when user or role changes so states and data refresh for new role
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userFromApi?.uId, roleKey]);

  const [selectedDocumentType, setSelectedDocumentType] = useState<DocumentType | ''>('');
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedStatesDebounced, setSelectedStatesDebounced] = useState<string[]>([]);
  const statesDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const STATES_DEBOUNCE_MS = 3000;
  useEffect(() => {
    if (statesDebounceRef.current) clearTimeout(statesDebounceRef.current);
    statesDebounceRef.current = setTimeout(() => setSelectedStatesDebounced(selectedStates), STATES_DEBOUNCE_MS);
    return () => {
      if (statesDebounceRef.current) clearTimeout(statesDebounceRef.current);
    };
  }, [selectedStates]);
  const [searchInputValue, setSearchInputValue] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [publishedCollapsed, setPublishedCollapsed] = useState(true);
  const [inactiveCollapsed, setInactiveCollapsed] = useState(true);

  const [columnStates, setColumnStates] = useState<Record<DocumentStatus, ColumnState>>({
    Training: { ...INITIAL_COLUMN_STATE },
    Testing: { ...INITIAL_COLUMN_STATE },
    'Ta-Ready': { ...INITIAL_COLUMN_STATE },
    'Ta-Testing': { ...INITIAL_COLUMN_STATE },
    'Ready-For-Production': { ...INITIAL_COLUMN_STATE },
    'Publish-To-Production': { ...INITIAL_COLUMN_STATE },
    Inactive: { ...INITIAL_COLUMN_STATE },
  });

  const [initialLoading, setInitialLoading] = useState(true);

  const scrollRefs = useRef<Record<DocumentStatus, HTMLDivElement | null>>({
    Training: null,
    Testing: null,
    'Ta-Ready': null,
    'Ta-Testing': null,
    'Ready-For-Production': null,
    'Publish-To-Production': null,
    Inactive: null,
  });

  const { showSnackbar } = useSnackbar();
  const availableStates = useMemo(() => states.map((s) => s.stateName), [states]);
  const availableUsers = useMemo(() => users.map((u) => (u as any).name || (u as any).email).filter(Boolean) as string[], [users]);

  if (!userFromApi) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
        <Typography>Loading…</Typography>
      </Box>
    );
  }

  // ── Status config ──────────────────────────────────────────────────────────
  type DocumentTrainingStatusConfig = {
    label: string;
    color: string;
    bgColor: string;
    lightBg: string;
    borderColor: string;
    icon: typeof PendingActions | typeof ScienceOutlined | typeof CheckCircleOutline | typeof School;
    columnBg: string;
    columnBorder: string;
  };

  const getStatusConfig = (status: DocumentStatus): DocumentTrainingStatusConfig => {
    const map: Record<DocumentStatus, DocumentTrainingStatusConfig> = {
      Training: { label: 'Training', color: '#f59e0b', bgColor: '#fef3c7', lightBg: '#fffbeb', borderColor: '#fcd34d', icon: PendingActions, columnBg: '#fffbeb', columnBorder: '#fde68a' },
      Testing: { label: 'Testing', color: '#3b82f6', bgColor: '#dbeafe', lightBg: '#eff6ff', borderColor: '#93c5fd', icon: ScienceOutlined, columnBg: '#eff6ff', columnBorder: '#bfdbfe' },
      'Ta-Ready': { label: 'TA Ready', color: '#8b5cf6', bgColor: '#ede9fe', lightBg: '#f5f3ff', borderColor: '#c4b5fd', icon: CheckCircleOutline, columnBg: '#f5f3ff', columnBorder: '#ddd6fe' },
      'Ta-Testing': { label: 'TA Testing', color: '#06b6d4', bgColor: '#cffafe', lightBg: '#ecfeff', borderColor: '#67e8f9', icon: ScienceOutlined, columnBg: '#ecfeff', columnBorder: '#a5f3fc' },
      'Ready-For-Production': { label: 'Ready for Production', color: '#10b981', bgColor: '#d1fae5', lightBg: '#ecfdf5', borderColor: '#6ee7b7', icon: CheckCircleOutline, columnBg: '#ecfdf5', columnBorder: '#a7f3d0' },
      'Publish-To-Production': { label: 'Published', color: '#059669', bgColor: '#a7f3d0', lightBg: '#d1fae5', borderColor: '#34d399', icon: CheckCircleOutline, columnBg: '#d1fae5', columnBorder: '#6ee7b7' },
      Inactive: { label: 'Inactive', color: '#6b7280', bgColor: '#e5e7eb', lightBg: '#f3f4f6', borderColor: '#9ca3af', icon: School, columnBg: '#f3f4f6', columnBorder: '#d1d5db' },
    };
    return map[status] ?? { label: String(status), color: '#6b7280', bgColor: '#f3f4f6', lightBg: '#f9fafb', borderColor: '#d1d5db', icon: School, columnBg: '#f9fafb', columnBorder: '#e5e7eb' };
  };

  const handleAssignToMe = async (doc: DocumentTrainingItem) => {
    try {
      await updateDocumentVersionDetails(doc.stateUIDs[0], doc.versionUId, '', '', '', userFromApi?.email || '', userFromApi?.roleEntity?.roleShortForm ?? '');
      showSnackbar('Document assigned to myself successfully', 'success');
      window.location.reload();
    } catch {
      showSnackbar('Failed to assign version to myself', 'error');
      window.location.reload();
    }
  };

  const getColumnsForDocumentType = (docType: DocumentType | ''): DocumentStatus[] => (docType === 'compliance' ? ['Training', 'Testing', 'Ready-For-Production', 'Publish-To-Production', 'Inactive'] : ['Training', 'Testing', 'Ta-Ready', 'Ta-Testing', 'Ready-For-Production', 'Publish-To-Production', 'Inactive']);

  const visibleColumns = useMemo(() => getColumnsForDocumentType(selectedDocumentType), [selectedDocumentType]);

  useEffect(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => setSearchQuery(searchInputValue), 2000);
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [searchInputValue]);

  const handleClearSearch = () => {
    setSearchInputValue('');
    setSearchQuery('');
  };
  const handleRemoveDocumentType = () => setSelectedDocumentType('');
  const handleRemoveState = (s: string) => setSelectedStates((p) => p.filter((x) => x !== s));
  const handleRemoveUser = (u: string) => setSelectedUsers((p) => p.filter((x) => x !== u));
  const handleApplyStates = useCallback(() => {
    if (statesDebounceRef.current) {
      clearTimeout(statesDebounceRef.current);
      statesDebounceRef.current = null;
    }
    setSelectedStatesDebounced(selectedStates);
  }, [selectedStates]);

  const fetchDocumentsByStatus = useCallback(
    async (status: DocumentStatus, page: number, isLoadMore = false) => {
      if (!userFromApi) return;
      const isFullRefresh = page === 1 && !isLoadMore;
      setColumnStates((prev) => ({
        ...prev,
        [status]: {
          ...prev[status],
          loading: isFullRefresh,
          loadingMore: isLoadMore,
          ...(isFullRefresh ? { data: [] } : {}),
        },
      }));

      try {
        const payload: GetAllDocumentVersionsPayload = { status: [status], page, pageSize: PAGE_SIZE };
        if (selectedDocumentType) payload.DocumentType = selectedDocumentType;
        if (hasPermission('accessAllStates')) {
          if (selectedStatesDebounced.length > 0) {
            const uids = selectedStatesDebounced.map((name) => states.find((s) => s.stateName === name)?.uId).filter(Boolean) as string[];
            if (uids.length) payload.stateUIDs = uids;
          }
        } else {
          if (selectedStatesDebounced.length === 0) {
            const allUids = states.map((s) => s.uId).filter(Boolean);
            if (allUids.length) payload.stateUIDs = allUids;
          } else {
            const uids = selectedStatesDebounced.map((name) => states.find((s) => s.stateName === name)?.uId).filter(Boolean) as string[];
            if (uids.length) payload.stateUIDs = uids;
          }
        }
        if (selectedUsers.length > 0) {
          const userUIds = selectedUsers
            .map((n) => users.find((u) => (u as any).name === n || (u as any).email === n))
            .map((u) => (u as any)?.uId)
            .filter(Boolean) as string[];
          if (userUIds.length) payload.userUId = userUIds;
        }
        if (searchQuery.trim()) payload.searchQuery = searchQuery.trim();

        const response = await getAllDocumentVersionsAll(payload);
        let apiData: DocumentTrainingItem[] = [];
        let total = 0;

        if (response?.data) {
          const getStateName = (uid: string) => states.find((s) => s.uId === uid)?.stateName ?? '';
          apiData = response.data.map((row) => mapDocumentVersionToTrainingItem(row, getStateName(row.stateUId), selectedDocumentType || undefined));
          total = response.totalCount ?? response.data.length;
        }

        setColumnStates((prev) => {
          const currentData = isLoadMore ? [...prev[status].data, ...apiData] : apiData;
          return {
            ...prev,
            [status]: { data: currentData, page, hasMore: currentData.length < total, loading: false, loadingMore: false, totalCount: total },
          };
        });
      } catch (err) {
        console.error(`Error fetching documents for status ${status}:`, err);
        setColumnStates((prev) => ({
          ...prev,
          [status]: { ...prev[status], loading: false, loadingMore: false, hasMore: false },
        }));
      }
    },
    [userFromApi, selectedDocumentType, selectedStatesDebounced, selectedUsers, searchQuery, states, users, hasPermission]
  );

  const fetchDocumentsByStatusRef = useRef(fetchDocumentsByStatus);
  fetchDocumentsByStatusRef.current = fetchDocumentsByStatus;

  const initialFetchDoneRef = useRef(false);
  const initialFetchUserRef = useRef<string | null>(null);
  const userAndRoleKey = userFromApi ? `${userFromApi.uId ?? userFromApi.email ?? ''}-${userFromApi.currentRole ?? (userFromApi.roleEntity as { roleShortForm?: string } | undefined)?.roleShortForm ?? userFromApi.role ?? ''}` : '';
  useEffect(() => {
    if (!userFromApi) return;
    if (initialFetchUserRef.current !== userAndRoleKey) {
      initialFetchUserRef.current = userAndRoleKey;
      initialFetchDoneRef.current = false;
    }
    if (initialFetchDoneRef.current) return;
    initialFetchDoneRef.current = true;
    const cols = getColumnsForDocumentType(selectedDocumentType);
    setInitialLoading(true);
    (async () => {
      for (let i = 0; i < cols.length; i += STATUS_FETCH_BATCH_SIZE) {
        const batch = cols.slice(i, i + STATUS_FETCH_BATCH_SIZE);
        await Promise.all(batch.map((s) => fetchDocumentsByStatusRef.current(s, 1)));
      }
    })().finally(() => setInitialLoading(false));
  }, [userFromApi, userAndRoleKey]);

  const isFirstFilterEffect = useRef(true);
  const prevFiltersRef = useRef('');
  useEffect(() => {
    if (!userFromApi) return;
    const key = JSON.stringify({ selectedDocumentType, selectedStatesDebounced, selectedUsers, searchQuery: searchQuery.trim() });
    if (isFirstFilterEffect.current) {
      isFirstFilterEffect.current = false;
      prevFiltersRef.current = key;
      return;
    }
    if (prevFiltersRef.current === key) return;
    prevFiltersRef.current = key;
    const cols = getColumnsForDocumentType(selectedDocumentType);
    // Shadow loading: show skeleton for all status columns while refetching
    setColumnStates((prev) => {
      const next = { ...prev };
      cols.forEach((status) => {
        next[status] = {
          ...prev[status],
          data: [],
          loading: true,
          loadingMore: false,
          page: 1,
          hasMore: true,
          totalCount: 0,
        };
      });
      return next;
    });
    (async () => {
      for (let i = 0; i < cols.length; i += STATUS_FETCH_BATCH_SIZE) {
        const batch = cols.slice(i, i + STATUS_FETCH_BATCH_SIZE);
        await Promise.all(batch.map((s) => fetchDocumentsByStatusRef.current(s, 1, false)));
      }
    })();
  }, [selectedDocumentType, selectedStatesDebounced, selectedUsers, searchQuery, userFromApi]);

  const inFlightLoadMoreRef = useRef<Set<DocumentStatus>>(new Set());
  const handleScroll = useCallback(
    (status: DocumentStatus) => {
      const container = scrollRefs.current[status];
      if (!container) return;
      const { scrollTop, scrollHeight, clientHeight } = container;
      if (scrollHeight - scrollTop - clientHeight >= 100) return;
      const cs = columnStates[status];
      if (cs.loadingMore || cs.loading || !cs.hasMore) return;
      if (inFlightLoadMoreRef.current.has(status)) return;
      inFlightLoadMoreRef.current.add(status);
      fetchDocumentsByStatusRef.current(status, cs.page + 1, true);
      setTimeout(() => inFlightLoadMoreRef.current.delete(status), 800);
    },
    [columnStates]
  );

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  const hasActiveFilters = selectedDocumentType || selectedStates.length > 0 || selectedUsers.length > 0 || searchQuery;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f1f5f9', pb: 4 }} aria-busy={initialLoading}>
      {/* ── Header ── */}
      <Box
        sx={{
          px: { xs: 2, md: 4 },
          pt: 3,
          pb: 2.5,
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
        }}
      >
        {/* Title row */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #496daf 0%, #6b8fd4 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(73,109,175,0.3)',
            }}
          >
            <School sx={{ color: '#fff', fontSize: '1.1rem' }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.375rem', letterSpacing: '-0.02em' }}>
            Document Training Status
          </Typography>
        </Box>

        {/* Filters row */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {/* Document Type */}
          <FormControl size="small" sx={{ minWidth: 190 }}>
            <InputLabel id="document-type-label">Document Type</InputLabel>
            <Select
              labelId="document-type-label"
              value={selectedDocumentType}
              label="Document Type"
              onChange={(e: SelectChangeEvent<DocumentType | ''>) => setSelectedDocumentType(e.target.value as DocumentType | '')}
              sx={{
                borderRadius: '10px',
                backgroundColor: '#fff',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#cbd5e1' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#496daf' },
              }}
            >
              <MenuItem disabled value="">
                Select Document Type
              </MenuItem>
              <MenuItem value="transaction">Transaction</MenuItem>
              <MenuItem value="compliance">Compliance</MenuItem>
              <MenuItem value="both">Transaction + Compliance</MenuItem>
            </Select>
          </FormControl>

          {/* States */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Autocomplete multiple selectOnFocus disableCloseOnSelect size="small" options={availableStates} value={selectedStates} onChange={(_, v) => setSelectedStates(v)} renderInput={(params) => <TextField {...params} label="States" placeholder={selectedStates.length === 0 ? 'All States' : 'Select states…'} sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />} sx={{ minWidth: 280, maxWidth: 300 }} />
            <Button variant="contained" size="small" onClick={handleApplyStates} sx={{ borderRadius: '10px', fontWeight: 600, textTransform: 'none', alignSelf: 'stretch', minHeight: 40 }}>Apply</Button>
          </Box>

          {/* Search (debounced 2s) */}
          <TextField
            size="small"
            placeholder="Search documents…"
            value={searchInputValue}
            onChange={(e) => setSearchInputValue(e.target.value)}
            sx={{
              flex: 1,
              minWidth: 200,
              maxWidth: 340,
              '& .MuiOutlinedInput-root': {
                borderRadius: '10px',
                backgroundColor: '#fff',
                '&:hover fieldset': { borderColor: '#cbd5e1' },
                '&.Mui-focused fieldset': { borderColor: '#496daf', boxShadow: '0 0 0 3px rgba(73,109,175,0.1)' },
              },
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ color: '#94a3b8', fontSize: '1.2rem' }} />
                </InputAdornment>
              ),
              endAdornment: searchInputValue && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={handleClearSearch} sx={{ color: '#94a3b8', '&:hover': { backgroundColor: '#f1f5f9' } }}>
                    <Clear fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          {/* User Assignment */}
          {hasPermission('accessAllStates') && <Autocomplete multiple selectOnFocus disableCloseOnSelect size="small" options={availableUsers} value={selectedUsers} onChange={(_, v) => setSelectedUsers(v)} renderInput={(params) => <TextField {...params} label="Assigned To" placeholder="Select users…" sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px' } }} />} sx={{ minWidth: 280, maxWidth: 300 }} />}

          {/* My docs toggle */}
          <ToggleButtonGroup value={selectedUsers} onChange={(_, v) => setSelectedUsers(v)} exclusive sx={{ height: 40, alignSelf: 'center' }}>
            <ToggleButton
              value={[userFromApi?.name || '']}
              sx={{
                borderRadius: '10px !important',
                border: '1px solid #e2e8f0 !important',
                px: 2,
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#64748b',
                '&.Mui-selected': {
                  backgroundColor: '#496daf',
                  color: '#fff',
                  borderColor: '#496daf !important',
                  '&:hover': { backgroundColor: '#3b5d9a' },
                },
              }}
            >
              My Docs
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mt: 2, pt: 2, borderTop: '1px solid #f1f5f9' }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', fontSize: '0.6875rem' }}>
              Active Filters:
            </Typography>

            {selectedDocumentType && <Chip label={`Type: ${selectedDocumentType === 'both' ? 'Both' : selectedDocumentType.charAt(0).toUpperCase() + selectedDocumentType.slice(1)}`} onDelete={handleRemoveDocumentType} size="small" sx={{ backgroundColor: '#dbeafe', color: '#1e40af', fontWeight: 600, '& .MuiChip-deleteIcon': { color: '#1e40af' } }} />}
            {selectedStates.map((s) => (
              <Chip key={s} label={`State: ${s}`} onDelete={() => handleRemoveState(s)} size="small" sx={{ backgroundColor: '#f0fdf4', color: '#166534', fontWeight: 600, '& .MuiChip-deleteIcon': { color: '#166534' } }} />
            ))}
            {selectedUsers.map((u) => (
              <Chip key={u} label={`User: ${u}`} onDelete={() => handleRemoveUser(u)} size="small" icon={<PersonOutline sx={{ fontSize: '0.875rem' }} />} sx={{ backgroundColor: '#fef3c7', color: '#92400e', fontWeight: 600, '& .MuiChip-deleteIcon': { color: '#92400e' } }} />
            ))}
            {searchQuery && <Chip label={`Search: "${searchQuery}"`} onDelete={handleClearSearch} size="small" sx={{ backgroundColor: '#e0e7ff', color: '#3730a3', fontWeight: 600, '& .MuiChip-deleteIcon': { color: '#3730a3' } }} />}
          </Box>
        )}
      </Box>

      {/* ── Kanban Board ── */}
      <Box
        sx={{
          px: { xs: 2, md: 3 },
          pt: 3,
          pb: 4,
          overflowX: 'auto',
          width: '100%',
          '&::-webkit-scrollbar': { height: '8px' },
          '&::-webkit-scrollbar-track': { backgroundColor: '#e2e8f0', borderRadius: '4px' },
          '&::-webkit-scrollbar-thumb': { backgroundColor: '#94a3b8', borderRadius: '4px', '&:hover': { backgroundColor: '#64748b' } },
        }}
      >
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
          {visibleColumns.map((columnStatus) => {
            const cs = columnStates[columnStatus];
            const cards = cs.data;
            const cfg = getStatusConfig(columnStatus);
            const StatusIcon = cfg.icon;
            const isCollapsible = columnStatus === 'Publish-To-Production' || columnStatus === 'Inactive';
            const isCollapsed = columnStatus === 'Publish-To-Production' ? publishedCollapsed : columnStatus === 'Inactive' ? inactiveCollapsed : false;
            const onToggle = columnStatus === 'Publish-To-Production' ? () => setPublishedCollapsed(!publishedCollapsed) : columnStatus === 'Inactive' ? () => setInactiveCollapsed(!inactiveCollapsed) : undefined;

            // ── Collapsed column ──
            if (isCollapsible && isCollapsed) {
              return (
                <Tooltip key={columnStatus} title={`Expand ${cfg.label}`} placement="right">
                  <Box
                    onClick={onToggle}
                    sx={{
                      width: 52,
                      minWidth: 52,
                      height: 'calc(100vh - 280px)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      backgroundColor: cfg.columnBg,
                      borderRadius: '14px',
                      border: `2px solid ${cfg.columnBorder}`,
                      cursor: 'pointer',
                      transition: 'all 0.25s ease',
                      py: 1.5,
                      gap: 1.5,
                      '&:hover': { borderColor: cfg.color, boxShadow: `0 0 0 3px ${cfg.bgColor}` },
                    }}
                  >
                    <ChevronLeft sx={{ color: cfg.color, fontSize: '1.125rem' }} />
                    <StatusIcon sx={{ color: cfg.color, fontSize: '1.25rem' }} />
                    <Box
                      sx={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        backgroundColor: cfg.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Typography sx={{ color: '#fff', fontSize: '0.6875rem', fontWeight: 700 }}>{cs.totalCount > 99 ? '99+' : cs.totalCount}</Typography>
                    </Box>
                    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography
                        variant="caption"
                        sx={{
                          color: cfg.color,
                          fontWeight: 700,
                          fontSize: '0.6875rem',
                          writingMode: 'vertical-rl',
                          textOrientation: 'mixed',
                          transform: 'rotate(180deg)',
                          letterSpacing: '0.5px',
                        }}
                      >
                        {cfg.label}
                      </Typography>
                    </Box>
                  </Box>
                </Tooltip>
              );
            }

            // ── Expanded column ──
            return (
              <Box
                key={columnStatus}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  height: 'calc(100vh - 280px)',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
                  minWidth: '310px',
                  width: isCollapsible ? '310px' : undefined,
                  flex: isCollapsible ? '0 0 auto' : '1 1 310px',
                  transition: 'all 0.3s ease',
                }}
              >
                {/* Column header */}
                <Box
                  sx={{
                    background: `linear-gradient(180deg, ${cfg.columnBg} 0%, ${cfg.columnBg}cc 100%)`,
                    borderBottom: `2px solid ${cfg.columnBorder}`,
                    px: 2,
                    py: 1.75,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexShrink: 0,
                    cursor: isCollapsible ? 'pointer' : 'default',
                  }}
                  onClick={isCollapsible ? onToggle : undefined}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Box
                      sx={{
                        width: 30,
                        height: 30,
                        borderRadius: '8px',
                        backgroundColor: `${cfg.color}18`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <StatusIcon sx={{ color: cfg.color, fontSize: '1.1rem' }} />
                    </Box>
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.9rem', color: '#1e293b', lineHeight: 1.2 }}>{cfg.label}</Typography>
                      <Typography sx={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 500 }}>
                        {cs.totalCount} document{cs.totalCount !== 1 ? 's' : ''}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box
                      sx={{
                        px: 1,
                        py: 0.25,
                        borderRadius: '20px',
                        backgroundColor: cfg.color,
                        minWidth: 26,
                        textAlign: 'center',
                      }}
                    >
                      <Typography sx={{ color: '#fff', fontSize: '0.75rem', fontWeight: 700, lineHeight: 1.6 }}>{cs.totalCount > 99 ? '99+' : cs.totalCount}</Typography>
                    </Box>
                    {isCollapsible && (
                      <Tooltip title={`Collapse ${cfg.label}`}>
                        <IconButton size="small" onClick={onToggle} sx={{ color: cfg.color, ml: 0.5, '&:hover': { backgroundColor: `${cfg.color}12` } }}>
                          <ChevronRight fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </Box>

                {/* Column content */}
                <Box
                  ref={(el: HTMLDivElement | null) => {
                    scrollRefs.current[columnStatus] = el;
                  }}
                  onScroll={() => handleScroll(columnStatus)}
                  sx={{
                    p: 1.5,
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0,
                    backgroundColor: '#f8fafc',
                    '&::-webkit-scrollbar': { width: '5px' },
                    '&::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
                    '&::-webkit-scrollbar-thumb': { backgroundColor: '#cbd5e1', borderRadius: '3px', '&:hover': { backgroundColor: '#94a3b8' } },
                  }}
                >
                  {cs.loading ? (
                    <LoadingSkeleton color={cfg.columnBorder} />
                  ) : cards.length === 0 && !cs.loadingMore ? (
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: 180,
                        gap: 1.5,
                        backgroundColor: '#fff',
                        borderRadius: '12px',
                        border: `2px dashed ${cfg.columnBorder}`,
                      }}
                    >
                      <StatusIcon sx={{ color: cfg.borderColor, fontSize: '2rem' }} />
                      <Typography sx={{ color: '#94a3b8', fontSize: '0.8125rem', fontWeight: 500, textAlign: 'center', px: 2 }}>No {cfg.label.toLowerCase()} documents</Typography>
                    </Box>
                  ) : (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                      {cards.map((doc) => {
                        const cardCfg = getStatusConfig(doc.status);
                        const isBoth = doc.documentType === 'both';

                        return (
                          <Box
                            key={doc.uId || doc.id}
                            component="a"
                            href={window.location.origin + `/versions/${doc.versionUId}/pages/${doc.stateUIDs[0]}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                              backgroundColor: '#ffffff',
                              border: '1px solid #e8edf4',
                              borderRadius: '12px',
                              p: 0,
                              overflow: 'hidden',
                              cursor: 'pointer',
                              textDecoration: 'none',
                              display: 'block',
                              transition: 'all 0.2s ease',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                              '&:hover': {
                                borderColor: '#496daf',
                                boxShadow: '0 6px 16px rgba(73,109,175,0.15)',
                                transform: 'translateY(-2px)',
                              },
                            }}
                          >
                            {/* Colored accent bar at top */}
                            <Box sx={{ height: 3, backgroundColor: cfg.color, opacity: 0.7 }} />

                            <Box sx={{ p: 1.75 }}>
                              {/* Document name */}
                              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 1 }}>
                                <Box
                                  sx={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: '7px',
                                    backgroundColor: '#eff3fb',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                    mt: 0.25,
                                  }}
                                >
                                  <FileOpen sx={{ color: '#496daf', fontSize: '0.9rem' }} />
                                </Box>
                                <Typography
                                  sx={{
                                    fontWeight: 600,
                                    fontSize: '0.875rem',
                                    color: '#1e293b',
                                    flex: 1,
                                    lineHeight: 1.45,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                  title={doc.documentName}
                                >
                                  {doc.documentName}
                                </Typography>
                                {isBoth && (
                                  <Tooltip title="Both Transaction & Compliance" arrow>
                                    <Handshake sx={{ fontSize: '1rem', color: '#496daf', flexShrink: 0 }} />
                                  </Tooltip>
                                )}
                              </Box>

                              {/* State */}
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 4.5, mb: 1.5 }}>
                                <LocationOn sx={{ fontSize: '0.8125rem', color: '#94a3b8' }} />
                                <Typography sx={{ fontSize: '0.78125rem', color: '#64748b', fontWeight: 500 }}>{doc.state}</Typography>
                              </Box>

                              {/* Chips */}
                              <Box sx={{ display: 'flex', gap: 0.75, mb: 1.75, flexWrap: 'wrap' }}>
                                <Chip
                                  label={cardCfg.label}
                                  size="small"
                                  sx={{
                                    backgroundColor: cardCfg.bgColor,
                                    color: cardCfg.color,
                                    fontWeight: 600,
                                    fontSize: '0.6875rem',
                                    height: '22px',
                                    borderRadius: '6px',
                                    border: `1px solid ${cardCfg.borderColor}`,
                                  }}
                                />
                                {(doc.documentType === 'transaction' || doc.documentType === 'compliance' || doc.documentType === 'both') && (
                                  <Chip
                                    label={doc.documentType === 'transaction' ? 'Transaction' : doc.documentType === 'compliance' ? 'Compliance' : 'Both'}
                                    size="small"
                                    sx={{
                                      backgroundColor: doc.documentType === 'transaction' ? '#dbeafe' : doc.documentType === 'compliance' ? '#fef3c7' : '#e0e7ff',
                                      color: doc.documentType === 'transaction' ? '#1e40af' : doc.documentType === 'compliance' ? '#92400e' : '#4338ca',
                                      fontWeight: 600,
                                      fontSize: '0.6875rem',
                                      height: '22px',
                                      borderRadius: '6px',
                                    }}
                                  />
                                )}
                              </Box>

                              {/* Divider + assignee */}
                              <Box sx={{ pt: 1.5, borderTop: '1px solid #f1f5f9' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: doc.updatedOn ? 1.25 : 0 }}>
                                  <Avatar
                                    sx={{
                                      width: 30,
                                      height: 30,
                                      fontSize: '0.75rem',
                                      backgroundColor: '#496daf',
                                      fontWeight: 700,
                                      flexShrink: 0,
                                    }}
                                  >
                                    {getInitials(doc.assignedToName)}
                                  </Avatar>
                                  <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography sx={{ fontSize: '0.6875rem', color: '#94a3b8', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Assigned to</Typography>
                                    <Typography sx={{ fontSize: '0.8125rem', color: '#1e293b', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.assignedToName || '—'}</Typography>
                                  </Box>
                                </Box>

                                {/* Updated on */}
                                {doc.updatedOn && (
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, ml: 5 }}>
                                    <Schedule sx={{ fontSize: '0.875rem', color: '#94a3b8' }} />
                                    <Typography sx={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 500 }}>
                                      {'Updated '}
                                      <Typography component="span" sx={{ fontSize: '0.75rem', color: '#475569', fontWeight: 700 }}>
                                        {new Date(doc.updatedOn).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                      </Typography>
                                    </Typography>
                                  </Box>
                                )}

                                {/* Assign to Me */}
                                {doc.status === 'Ta-Ready' && hasPermission('isTransactionTrainer') && (
                                  <Box
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleAssignToMe(doc);
                                    }}
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      gap: 0.75,
                                      py: 1.25,
                                      px: 1.5,
                                      mt: 1.5,
                                      backgroundColor: '#eff3fb',
                                      borderRadius: '8px',
                                      cursor: 'pointer',
                                      border: '1px solid #d1daf0',
                                      transition: 'all 0.2s ease',
                                      '&:hover': { backgroundColor: '#dce6f7', transform: 'translateY(-1px)' },
                                    }}
                                  >
                                    <PersonAddAlt sx={{ fontSize: '1rem', color: '#496daf' }} />
                                    <Typography sx={{ fontSize: '0.8125rem', color: '#496daf', fontWeight: 700 }}>Assign to Me</Typography>
                                  </Box>
                                )}
                              </Box>
                            </Box>
                          </Box>
                        );
                      })}

                      {/* Scroll-triggered load more skeleton */}
                      {cs.loadingMore && <LoadMoreSkeleton color={cfg.columnBorder} />}
                      {/* No more versions at end of list */}
                      {!cs.hasMore && cards.length > 0 && !cs.loadingMore && (
                        <Typography
                          sx={{
                            py: 2,
                            textAlign: 'center',
                            fontSize: '0.75rem',
                            color: '#94a3b8',
                            fontWeight: 500,
                          }}
                        >
                          No more versions
                        </Typography>
                      )}
                    </Box>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};

export default DocumentTrainingStatusPage;
