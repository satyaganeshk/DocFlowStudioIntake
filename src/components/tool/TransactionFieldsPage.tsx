import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Box, Button, Card, CardContent, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, FormControl, InputLabel, Select, MenuItem, Tooltip, Alert, InputAdornment, Checkbox, LinearProgress, FormControlLabel } from '@mui/material';
import { Add, Edit, Save, Cancel, Code, Search, Clear, Info, Remove, Archive, Unarchive, CloudSync, Refresh, CheckCircle, Error as ErrorIcon, Schedule, Sync } from '@mui/icons-material';
import { LoadingTransactionFieldsPage } from '../ui/AllSkeletionList';
import Pagination from '../ui/PaginationComponent';
import { useSnackbar } from '../ui/SnackbarProvider';
import { TransactionField, TransactionFieldDataType, TransactionFieldRequest, TransactionFieldUpdateRequest, TrxFieldSyncStatus } from '../../models/TransactionFieldModel';
import { addTrxMapping } from '../../functions/trxMappingFunctions/addTrxMapping';
import { getAllTrxMappings } from '../../functions/trxMappingFunctions/getAllTrxMappings';
import { updateTrxMapping } from '../../functions/trxMappingFunctions/updateTrxMapping';
import { deleteTrxMapping } from '../../functions/trxMappingFunctions/deleteTrxMapping';
import { triggerTrxMappingSync } from '../../functions/trxMappingFunctions/triggerTrxMappingSync';

const isSyncedStatus = (status?: string) => {
  const normalized = status?.trim() ?? '';
  return normalized === '' || normalized === 'Completed' || normalized === 'Synced';
};

const matchesSyncStatusFilter = (field: TransactionField, filter: string) => {
  if (filter === 'archived') {
    return !!field.isArchive;
  }

  const fieldStatus = (field.syncStatus ?? '').trim();

  if (filter === 'needsSync') {
    return fieldStatus === 'Pending' || fieldStatus === 'Failed';
  }

  if (filter === 'Synced' || filter === 'Completed') {
    return isSyncedStatus(fieldStatus);
  }

  return fieldStatus === filter;
};

/** Collapse duplicate API rows; keep separate entries for archived vs active snapshots (same uId). */
const deduplicateTransactionFields = (fields: TransactionField[]): TransactionField[] => {
  const withoutUId: TransactionField[] = [];
  const byKey = new Map<string, TransactionField>();

  for (const field of fields) {
    if (!field.uId) {
      withoutUId.push(field);
      continue;
    }

    const key = `${field.uId}:${field.isArchive ? 'archived' : 'active'}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, field);
      continue;
    }

    const existingTime = existing.updatedOn ? new Date(existing.updatedOn).getTime() : 0;
    const fieldTime = field.updatedOn ? new Date(field.updatedOn).getTime() : 0;
    if (fieldTime >= existingTime) {
      byKey.set(key, field);
    }
  }

  return [...byKey.values(), ...withoutUId];
};

const TransactionFieldsPage: React.FC = () => {
  const { showSnackbar } = useSnackbar();
  const [fields, setFields] = useState<TransactionField[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingField, setEditingField] = useState<TransactionField | null>(null);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [fieldToArchive, setFieldToArchive] = useState<TransactionField | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFieldType, setFilterFieldType] = useState<string>('all');
  const [filterGroupName, setFilterGroupName] = useState<string>('all');
  const [filterSyncStatus, setFilterSyncStatus] = useState<string>('all');

  // Pagination state
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Sync-related state
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());
  const [isSyncing, setIsSyncing] = useState(false);
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Table refresh loading state (separate from initial page load)
  const [isTableRefreshing, setIsTableRefreshing] = useState(false);

  const [formData, setFormData] = useState<TransactionFieldRequest>({
    fieldName: '',
    description: '',
    dataType: 'string',
    fieldType: 'bonus',
    format: '',
    groupName: '',
    useEncryption: false,
  });

  const dataTypeOptions: { value: TransactionFieldDataType; label: string }[] = [
    { value: 'string', label: 'String' },
    { value: 'number', label: 'Number' },
    { value: 'boolean', label: 'Boolean' },
    { value: 'date', label: 'Date' },
    { value: 'enum', label: 'Enum' },
    { value: 'encryption', label: 'Encryption' },
  ];

  const fieldTypeOptions = [
    { value: 'bonus', label: 'Bonus' },
    { value: 'concessions', label: 'Concessions' },
    { value: 'referrals', label: 'Referrals' },
    { value: 'normal', label: 'Normal' },
    { value: 'dynamic', label: 'Dynamic' },
  ];

  const dateFormatOptions = [
    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
    { value: 'YYYY-MM-DDTHH:MM:SSZ', label: 'YYYY-MM-DDTHH:MM:SSZ' },
  ];

  const numberFormatOptions = [
    { value: '0', label: '0' },
    { value: '0.00', label: '0.00' },
  ];

  // State for enum values (list of strings)
  const [enumValues, setEnumValues] = useState<string[]>(['']);

  const handleAddEnumValue = () => {
    setEnumValues([...enumValues, '']);
  };

  const handleRemoveEnumValue = (index: number) => {
    if (enumValues.length > 1) {
      setEnumValues(enumValues.filter((_, i) => i !== index));
    }
  };

  const handleEnumValueChange = (index: number, newValue: string) => {
    const updated = [...enumValues];
    updated[index] = newValue;
    setEnumValues(updated);
  };

  // Convert enum values to array for saving
  const getEnumFormatArray = (): string[] => {
    return enumValues.filter((v) => v.trim());
  };

  // Parse format (string, string[], or object) to enum values for editing
  const parseEnumFormat = (format: string | string[] | Record<string, string> | undefined): string[] => {
    if (!format) return [''];

    // Handle array format
    if (Array.isArray(format)) {
      return format.length > 0 ? format : [''];
    }

    // Handle object format (legacy - convert keys to array)
    if (typeof format === 'object' && format !== null) {
      const keys = Object.keys(format);
      return keys.length > 0 ? keys : [''];
    }

    // Handle legacy string format (pipe-delimited or comma-delimited)
    if (typeof format === 'string') {
      const values = format
        .split(/[|,]/)
        .map((v) => v.trim())
        .filter((v) => v);
      return values.length > 0 ? values : [''];
    }

    return [''];
  };

  // Helper to convert any format to displayable string
  const formatToDisplayString = (format: string | string[] | Record<string, string> | undefined): string => {
    if (!format) return '-';

    if (Array.isArray(format)) {
      return format.join(', ');
    }

    if (typeof format === 'object' && format !== null) {
      return Object.keys(format).join(', ');
    }

    return format || '-';
  };

  const normalizeFieldType = (fieldType?: string) => {
    const normalized = fieldType?.trim().toLowerCase() ?? '';
    // Legacy API values used "referals" before the spelling was corrected to "referrals"
    return normalized === 'referals' ? 'referrals' : normalized;
  };

  const normalizeGroupName = (groupName?: string) => groupName?.trim() ?? '';

  // A field is encrypted if the flag is set OR the data type itself is "encryption"
  const isFieldEncrypted = (field: TransactionField) => (field.useEncryption ?? false) || field.dataType === 'encryption';

  // Extract unique group names for filter dropdown
  const groupNameOptions = useMemo(() => {
    const uniqueGroups = new Set<string>();
    fields.forEach((field) => {
      const groupName = normalizeGroupName(field.groupName);
      if (groupName) {
        uniqueGroups.add(groupName);
      }
    });
    return Array.from(uniqueGroups).sort();
  }, [fields]);

  // Sync stats
  const syncStats = useMemo(() => {
    const syncing = fields.filter((f) => f.syncStatus === 'InProgress');
    const failed = fields.filter((f) => f.syncStatus === 'Failed');
    const synced = fields.filter((f) => isSyncedStatus(f.syncStatus));
    const pending = fields.filter((f) => f.syncStatus === 'Pending');

    return {
      syncing: syncing.length,
      failed: failed.length,
      synced: synced.length,
      pending: pending.length,
      total: fields.length,
    };
  }, [fields]);

  // Filter and search fields
  const filteredFields = useMemo(() => {
    return fields.filter((field) => {
      // Filter by field type
      if (filterFieldType !== 'all' && normalizeFieldType(field.fieldType) !== normalizeFieldType(filterFieldType)) {
        return false;
      }
      // Filter by group name
      if (filterGroupName !== 'all' && normalizeGroupName(field.groupName) !== filterGroupName) {
        return false;
      }
      // Filter by sync status (use Status = Archived to show only archived rows)
      if (filterSyncStatus !== 'all' && !matchesSyncStatusFilter(field, filterSyncStatus)) {
        return false;
      }
      // Search by field name or description
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        // Convert format to searchable string
        let formatString = '';
        if (Array.isArray(field.format)) {
          formatString = field.format.join(' ');
        } else if (typeof field.format === 'object' && field.format !== null) {
          formatString = Object.keys(field.format).join(' ');
        } else if (typeof field.format === 'string') {
          formatString = field.format;
        }
        return field.fieldName?.toLowerCase().includes(query) || field.description?.toLowerCase().includes(query) || formatString?.toLowerCase().includes(query) || field.dataType?.toLowerCase().includes(query) || field.groupName?.toLowerCase().includes(query);
      }
      return true;
    });
  }, [fields, searchQuery, filterFieldType, filterGroupName, filterSyncStatus]);

  // Helper to check if a field needs sync based on syncStatus from API
  const fieldNeedsSync = (field: TransactionField): boolean => {
    const status = field.syncStatus as string;
    // Needs sync only if status is "Pending" or "Failed"
    return status === 'Pending' || status === 'Failed';
  };

  // Selectable fields (needs sync and not currently syncing)
  const selectableFields = useMemo(() => {
    return filteredFields.filter((f) => fieldNeedsSync(f) && f.syncStatus !== 'InProgress');
  }, [filteredFields]);

  // Paginated fields for current page
  const paginatedFields = useMemo(() => {
    const startIndex = page * rowsPerPage;
    return filteredFields.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredFields, page, rowsPerPage]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterFieldType('all');
    setFilterGroupName('all');
    setFilterSyncStatus('all');
    setPage(0); // Reset to first page when clearing filters
  };

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedFields(new Set(selectableFields.map((f) => f.uId!)));
    } else {
      setSelectedFields(new Set());
    }
  };

  const handleSelectField = (uId: string) => {
    const newSelected = new Set(selectedFields);
    if (newSelected.has(uId)) {
      newSelected.delete(uId);
    } else {
      newSelected.add(uId);
    }
    setSelectedFields(newSelected);
  };

  // Get field type styling
  const getFieldTypeStyle = (fieldType: string) => {
    const configs: Record<string, { bgColor: string; color: string; borderColor: string }> = {
      bonus: { bgColor: '#d1fae5', color: '#065f46', borderColor: '#6ee7b7' },
      concessions: { bgColor: '#fef3c7', color: '#92400e', borderColor: '#fcd34d' },
      referrals: { bgColor: '#dbeafe', color: '#1e40af', borderColor: '#93c5fd' },
      normal: { bgColor: '#f3f4f6', color: '#374151', borderColor: '#d1d5db' },
    };
    return configs[fieldType] || configs.normal;
  };

  // Get sync status badge
  const getSyncStatusChip = (status: TrxFieldSyncStatus | undefined) => {
    const configs: Record<string, { bgColor: string; color: string; borderColor: string; icon: React.ReactNode; label: string }> = {
      Pending: {
        bgColor: '#fff7ed',
        color: '#c2410c',
        borderColor: '#fed7aa',
        icon: <Schedule sx={{ fontSize: 14 }} />,
        label: 'Pending',
      },
      InProgress: {
        bgColor: '#eff6ff',
        color: '#1d4ed8',
        borderColor: '#bfdbfe',
        icon: <Sync sx={{ fontSize: 14, animation: 'spin 1s linear infinite', '@keyframes spin': { '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } } }} />,
        label: 'Syncing',
      },
      Synced: {
        bgColor: '#ecfdf5',
        color: '#047857',
        borderColor: '#a7f3d0',
        icon: <CheckCircle sx={{ fontSize: 14 }} />,
        label: 'Synced',
      },
      Failed: {
        bgColor: '#fef2f2',
        color: '#b91c1c',
        borderColor: '#fecaca',
        icon: <ErrorIcon sx={{ fontSize: 14 }} />,
        label: 'Failed',
      },
    };
    const statusStr = (status ?? '').trim();
    const effectiveStatus = isSyncedStatus(statusStr) ? 'Synced' : statusStr;
    const config = configs[effectiveStatus] || configs['Synced'];
    return (
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          px: 1.5,
          py: 0.5,
          borderRadius: '4px',
          backgroundColor: config.bgColor,
          color: config.color,
          border: `1px solid ${config.borderColor}`,
          fontSize: '0.75rem',
          fontWeight: 500,
        }}
      >
        {config.icon}
        {config.label}
      </Box>
    );
  };

  // Pagination handlers (PaginationComponent uses 1-based page numbers)
  const handlePageChange = (newPage: number) => {
    setPage(newPage - 1); // Convert to 0-based for internal state
  };

  const handlePageSizeChange = (newPageSize: number | 'All') => {
    // This page does not opt into the "All" option (allowFetchAll is not set),
    // so newPageSize is always numeric here; guard defensively regardless.
    if (newPageSize === 'All') return;
    setRowsPerPage(newPageSize);
    setPage(0);
  };

  // Reset page when search/filter changes
  useEffect(() => {
    setPage(0);
  }, [searchQuery, filterFieldType, filterGroupName, filterSyncStatus]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  const fetchFields = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getAllTrxMappings();
      if (response?.success) {
        setFields(deduplicateTransactionFields(response.data));
      } else {
        showSnackbar('Failed to fetch transaction fields', 'error');
      }
    } catch (error) {
      console.error('Error fetching fields:', error);
      showSnackbar('Error fetching transaction fields', 'error');
    } finally {
      setLoading(false);
    }
  }, [showSnackbar]);

  useEffect(() => {
    fetchFields();
  }, [fetchFields]);

  const handleAddField = () => {
    setEditingField(null);
    setFormData({
      fieldName: '',
      description: '',
      dataType: 'string',
      fieldType: 'bonus',
      format: '',
      groupName: '',
      useEncryption: false,
    });
    setEnumValues(['']);
    setDialogOpen(true);
  };

  const handleEditField = (field: TransactionField) => {
    setEditingField(field);
    // Convert format: if it's an object (legacy), convert to empty for formData
    // The actual enum values are handled separately via parseEnumFormat
    let formatValue: string | string[] = '';
    if (typeof field.format === 'string') {
      formatValue = field.format;
    } else if (Array.isArray(field.format)) {
      formatValue = field.format;
    }
    // For enum type, formData.format is not used (enumValues state is used instead)

    setFormData({
      fieldName: field.fieldName,
      description: field.description,
      dataType: field.dataType,
      fieldType: field.fieldType,
      format: formatValue,
      groupName: field.groupName || '',
      useEncryption: field.useEncryption ?? false,
    });
    // Parse enum values if data type is enum
    if (field.dataType === 'enum') {
      setEnumValues(parseEnumFormat(field.format));
    } else {
      setEnumValues(['']);
    }
    setDialogOpen(true);
  };

  const handleArchiveClick = (field: TransactionField) => {
    setFieldToArchive(field);
    setArchiveDialogOpen(true);
  };

  const handleArchiveCancel = () => {
    setArchiveDialogOpen(false);
    setFieldToArchive(null);
  };

  const handleArchiveConfirm = async () => {
    if (!fieldToArchive?.uId) return;

    setIsArchiving(true);
    const isCurrentlyArchived = fieldToArchive.isArchive;
    const newArchiveState = !isCurrentlyArchived;

    try {
      let success = false;

      if (isCurrentlyArchived) {
        // Unarchiving - use updateTrxMapping with isArchive: false
        const updateData = {
          uId: fieldToArchive.uId,
          fieldName: fieldToArchive.fieldName,
          description: fieldToArchive.description,
          dataType: fieldToArchive.dataType,
          fieldType: fieldToArchive.fieldType,
          format: Array.isArray(fieldToArchive.format) ? fieldToArchive.format : (fieldToArchive.format as string),
          groupName: fieldToArchive.groupName || '',
          useEncryption: fieldToArchive.useEncryption ?? false,
          isArchive: false,
        };
        const response = await updateTrxMapping(updateData);
        success = response?.success ?? false;
      } else {
        // Archiving - use deleteTrxMapping
        success = await deleteTrxMapping(fieldToArchive.uId);
      }

      if (success) {
        showSnackbar(`Transaction field ${newArchiveState ? 'archived' : 'unarchived'} successfully`, 'success');
        // Refresh table data by calling getAllTrxMappings
        setIsTableRefreshing(true);
        try {
          const refreshResponse = await getAllTrxMappings();
          if (refreshResponse?.success) {
            setFields(deduplicateTransactionFields(refreshResponse.data));
          }
        } finally {
          setIsTableRefreshing(false);
        }
      } else {
        showSnackbar(`Failed to ${newArchiveState ? 'archive' : 'unarchive'} transaction field`, 'error');
      }
    } catch (error) {
      console.error('Error archiving field:', error);
      showSnackbar(`Error ${newArchiveState ? 'archiving' : 'unarchiving'} transaction field`, 'error');
    } finally {
      setIsArchiving(false);
      setArchiveDialogOpen(false);
      setFieldToArchive(null);
    }
  };

  const handleSaveField = async () => {
    if (!formData.fieldName) {
      showSnackbar('Please fill in all required fields', 'error');
      return;
    }

    // Prepare the format field based on data type
    const finalFormData = {
      ...formData,
      format: formData.dataType === 'enum' ? getEnumFormatArray() : formData.dataType === 'encryption' ? '' : formData.format,
      // Encryption data type implies the field is encrypted
      useEncryption: formData.dataType === 'encryption' ? true : formData.useEncryption,
    };

    setIsSaving(true);
    try {
      if (editingField) {
        // Update existing field
        const updateData: TransactionFieldUpdateRequest = {
          uId: editingField.uId!,
          ...finalFormData,
        };
        const response = await updateTrxMapping(updateData);
        if (response?.success) {
          showSnackbar('Transaction field updated successfully', 'success');
          setDialogOpen(false);
          setEditingField(null);
          // Show skeleton while refreshing fields
          setIsTableRefreshing(true);
          try {
            const refreshResponse = await getAllTrxMappings();
            if (refreshResponse?.success) {
              setFields(deduplicateTransactionFields(refreshResponse.data));
            }
          } finally {
            setIsTableRefreshing(false);
          }
        } else {
          showSnackbar('Failed to update transaction field', 'error');
        }
      } else {
        // Add new field
        const response = await addTrxMapping([finalFormData]);
        if (response?.success) {
          showSnackbar('Transaction field added successfully', 'success');
          setDialogOpen(false);
          // Show skeleton while refreshing fields
          setIsTableRefreshing(true);
          try {
            const refreshResponse = await getAllTrxMappings();
            if (refreshResponse?.success) {
              setFields(deduplicateTransactionFields(refreshResponse.data));
            }
          } finally {
            setIsTableRefreshing(false);
          }
        } else {
          showSnackbar('Failed to add transaction field', 'error');
        }
      }
    } catch (error) {
      console.error('Error saving field:', error);
      showSnackbar('Error saving transaction field', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingField(null);
    setFormData({
      fieldName: '',
      description: '',
      dataType: 'string',
      fieldType: 'bonus',
      format: '',
      groupName: '',
      useEncryption: false,
    });
    setEnumValues(['']);
  };

  const handleSyncFields = async () => {
    if (selectedFields.size === 0) return;

    setIsSyncing(true);
    setIsTableRefreshing(true);

    const fieldsToSync = Array.from(selectedFields);

    // Update local state to show syncing status
    setFields((prev) => prev.map((f) => (fieldsToSync.includes(f.uId!) ? { ...f, syncStatus: 'InProgress' as TrxFieldSyncStatus } : f)));

    showSnackbar(`Syncing ${fieldsToSync.length} field(s) to Doc AI...`, 'info');

    try {
      // Trigger sync with new endpoint
      await triggerTrxMappingSync({
        trxMappingUIds: fieldsToSync,
      });

      // Start polling for status updates
      startPollingForSyncStatus();
    } catch (error) {
      console.error('Error triggering sync:', error);
      showSnackbar('Failed to trigger sync. Please try again.', 'error');

      // Reset status to failed for selected fields
      setFields((prev) => prev.map((f) => (fieldsToSync.includes(f.uId!) ? { ...f, syncStatus: 'Failed' as TrxFieldSyncStatus } : f)));
      setIsSyncing(false);
      setIsTableRefreshing(false);
    }
  };

  const startPollingForSyncStatus = () => {
    // Clear any existing polling interval
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    let isFirstPoll = true;

    // Poll every 3 seconds for status updates
    pollingIntervalRef.current = setInterval(async () => {
      try {
        const response = await getAllTrxMappings();
        if (response?.success) {
          setFields(deduplicateTransactionFields(response.data));

          // Hide skeleton after first successful data fetch
          if (isFirstPoll) {
            setIsTableRefreshing(false);
            isFirstPoll = false;
          }

          // Check if any fields are still syncing
          const stillSyncing = response.data.some((f) => f.syncStatus === 'InProgress');

          if (!stillSyncing) {
            // Stop polling when no more syncing
            if (pollingIntervalRef.current) {
              clearInterval(pollingIntervalRef.current);
              pollingIntervalRef.current = null;
            }
            setIsSyncing(false);
            setSelectedFields(new Set());

            // Count results
            const failedFields = response.data.filter((f) => f.syncStatus === 'Failed');

            if (failedFields.length > 0) {
              showSnackbar(`Sync completed with ${failedFields.length} failed field(s)`, 'warning');
            } else {
              showSnackbar('All fields synced successfully!', 'success');
            }
          }
        }
      } catch (error) {
        console.error('Error polling sync status:', error);
        // Also hide skeleton on error to prevent infinite loading
        if (isFirstPoll) {
          setIsTableRefreshing(false);
          isFirstPoll = false;
        }
      }
    }, 10000);
  };

  const handleRetrySync = async (fieldId: string) => {
    const field = fields.find((f) => f.uId === fieldId);
    if (!field) return;

    setIsSyncing(true);
    setIsTableRefreshing(true);

    // Update local state to show syncing status
    setFields((prev) => prev.map((f) => (f.uId === fieldId ? { ...f, syncStatus: 'InProgress' as TrxFieldSyncStatus } : f)));

    showSnackbar(`Retrying sync for "${field.fieldName}"...`, 'info');

    try {
      await triggerTrxMappingSync({
        trxMappingUIds: [fieldId],
      });

      // Start polling for status updates
      startPollingForSyncStatus();
    } catch (error) {
      console.error('Error retrying sync:', error);
      showSnackbar(`Failed to retry sync for "${field.fieldName}"`, 'error');

      setFields((prev) => prev.map((f) => (f.uId === fieldId ? { ...f, syncStatus: 'Failed' as TrxFieldSyncStatus } : f)));
      setIsSyncing(false);
      setIsTableRefreshing(false);
    }
  };

  return (
    <Box>
      {/* Search and Filter Bar */}
      <Card sx={{ borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', mb: 2, mt: 2 }}>
        <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
          <Box display="flex" gap={2} flexWrap="wrap" alignItems="center">
            <TextField
              size="small"
              placeholder="Search fields..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{
                flex: 1,
                minWidth: 200,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '6px',
                  backgroundColor: '#fff',
                },
              }}
              disabled={loading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" sx={{ color: '#9ca3af' }} />
                  </InputAdornment>
                ),
                endAdornment: searchQuery && (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearchQuery('')}>
                      <Clear fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <FormControl size="small" sx={{ minWidth: 150 }} disabled={loading}>
              <InputLabel id="filter-field-type-label">Field Type</InputLabel>
              <Select labelId="filter-field-type-label" label="Field Type" value={filterFieldType} onChange={(e) => setFilterFieldType(e.target.value)} sx={{ borderRadius: '6px', backgroundColor: '#fff' }}>
                <MenuItem value="all">All Types</MenuItem>
                {fieldTypeOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 130 }} disabled={loading}>
              <Select value={filterGroupName} onChange={(e) => setFilterGroupName(e.target.value)} displayEmpty sx={{ borderRadius: '6px', backgroundColor: '#fff' }}>
                <MenuItem value="all">All Groups</MenuItem>
                {groupNameOptions.map((group) => (
                  <MenuItem key={group} value={group}>
                    {group}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 130 }} disabled={loading}>
              <Select value={filterSyncStatus} onChange={(e) => setFilterSyncStatus(e.target.value)} displayEmpty sx={{ borderRadius: '6px', backgroundColor: '#fff' }}>
                <MenuItem value="all">All Status</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="InProgress">Syncing</MenuItem>
                <MenuItem value="Synced">Synced</MenuItem>
                <MenuItem value="Failed">Failed</MenuItem>
                <MenuItem value="archived">Archived</MenuItem>
              </Select>
            </FormControl>
            {(searchQuery || filterFieldType !== 'all' || filterGroupName !== 'all' || filterSyncStatus !== 'all') && (
              <Button
                size="small"
                variant="text"
                startIcon={<Clear sx={{ fontSize: 18 }} />}
                onClick={handleClearFilters}
                sx={{
                  m: 0,
                  border: '1px solid #e5e7eb',
                  p: '7px 14px',
                  borderRadius: '6px',
                  backgroundColor: '#fff',
                  fontSize: '0.875rem',
                  textTransform: 'none',
                  color: '#6b7280',
                  '&:hover': { backgroundColor: '#f9fafb', color: '#000' },
                }}
              >
                Clear
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={isSyncing ? <Sync className="animate-spin" /> : <CloudSync />}
              sx={{
                borderRadius: '6px',
                textTransform: 'none',
                fontWeight: 500,
                px: 2.5,
                backgroundColor: '#1e40af',
                '&:hover': { backgroundColor: '#1e3a8a' },
                '& .animate-spin': {
                  animation: 'spin 1s linear infinite',
                  '@keyframes spin': {
                    '0%': { transform: 'rotate(0deg)' },
                    '100%': { transform: 'rotate(360deg)' },
                  },
                },
              }}
              onClick={handleSyncFields}
              disabled={selectedFields.size === 0 || isSyncing}
            >
              {isSyncing ? 'Syncing...' : 'Sync Selected'}
            </Button>
            {!loading && (
              <Button variant="outlined" startIcon={<Add />} onClick={handleAddField} sx={{ borderRadius: '6px', textTransform: 'none' }} disabled={loading}>
                Add Field
              </Button>
            )}
          </Box>
        </CardContent>
      </Card>

      {/* Sync Progress Indicator */}
      {syncStats.syncing > 0 && (
        <Card
          sx={{
            mb: 2,
            borderRadius: '8px',
            border: '1px solid #bfdbfe',
            backgroundColor: '#eff6ff',
            boxShadow: 'none',
          }}
        >
          <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
            <Box display="flex" alignItems="center" gap={1.5}>
              <Sync
                sx={{
                  color: '#2563eb',
                  animation: 'spin 1s linear infinite',
                  '@keyframes spin': {
                    '0%': { transform: 'rotate(0deg)' },
                    '100%': { transform: 'rotate(360deg)' },
                  },
                }}
              />
              <Box flex={1}>
                <Typography variant="body2" fontWeight={500} color="#1e40af">
                  Syncing {syncStats.syncing} field(s) to Doc AI...
                </Typography>
                <LinearProgress
                  sx={{
                    mt: 1,
                    borderRadius: '4px',
                    backgroundColor: '#bfdbfe',
                    '& .MuiLinearProgress-bar': {
                      backgroundColor: '#2563eb',
                    },
                  }}
                />
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Loading State with Skeleton */}
      {loading || isTableRefreshing ? (
        <Card sx={{ borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #e5e7eb' }}>
          <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
            <LoadingTransactionFieldsPage rowCount={rowsPerPage} />
          </CardContent>
        </Card>
      ) : fields.length === 0 ? (
        <Alert severity="info" sx={{ borderRadius: '8px' }}>
          No transaction fields found. Click "Add Field" to create your first field.
        </Alert>
      ) : (
        <Card sx={{ borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #e5e7eb' }}>
          <CardContent sx={{ p: 0, overflow: 'auto', '&:last-child': { pb: 0 } }}>
            {filteredFields.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: '8px', m: 2 }}>
                No fields match your search criteria.
              </Alert>
            ) : (
              <>
                <TableContainer
                  component={Paper}
                  elevation={0}
                  sx={{
                    minWidth: 1000,
                  }}
                >
                  <Table
                    sx={{
                      width: '100%',
                    }}
                  >
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                        <TableCell padding="checkbox" sx={{ width: 50, borderBottom: '1px solid #e5e7eb' }}>
                          <Checkbox indeterminate={selectedFields.size > 0 && selectedFields.size < selectableFields.length} checked={selectableFields.length > 0 && selectedFields.size === selectableFields.length} onChange={(e) => handleSelectAll(e.target.checked)} disabled={selectableFields.length === 0} size="small" />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb', width: 120 }}>Field Name</TableCell>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb', width: 120 }}>Data Type</TableCell>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb', width: 110 }}>Field Type</TableCell>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb', width: 120 }}>Group</TableCell>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb', width: 100 }}>Encryption</TableCell>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb', width: 120 }}>Sync Status</TableCell>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center', borderBottom: '1px solid #e5e7eb', width: 80 }}>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {paginatedFields.map((field) => {
                        const isSelected = selectedFields.has(field.uId!);
                        const canSelect = fieldNeedsSync(field) && field.syncStatus !== 'InProgress';

                        return (
                          <TableRow
                            key={`${field.uId ?? field.fieldCode ?? field.fieldName}-${field.isArchive ? 'archived' : 'active'}`}
                            hover
                            sx={{
                              opacity: field.isArchive ? 0.5 : 1,
                              backgroundColor: field.isArchive ? '#f3f4f6' : isSelected ? '#eff6ff' : 'inherit',
                              '&:hover': { backgroundColor: field.isArchive ? '#f3f4f6' : '#f9fafb' },
                              '& td': { borderBottom: '1px solid #e5e7eb' },
                            }}
                          >
                            <TableCell padding="checkbox">
                              <Checkbox checked={isSelected} onChange={() => handleSelectField(field.uId!)} disabled={!canSelect || field.isArchive} size="small" />
                            </TableCell>
                            <TableCell>
                              <Box display="flex" alignItems="flex-start" gap={1}>
                                <Box>
                                  <Box display="flex" alignItems="center" gap={0.75}>
                                    <Typography variant="body2" fontWeight={500} sx={{ wordBreak: 'break-word', color: '#111827' }}>
                                      {field.fieldName}
                                    </Typography>
                                  </Box>
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      color: '#6b7280',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      display: '-webkit-box',
                                      WebkitLineClamp: 1,
                                      WebkitBoxOrient: 'vertical',
                                      wordBreak: 'break-word',
                                      mt: 0.25,
                                    }}
                                  >
                                    {field.description}
                                  </Typography>
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Box
                                sx={{
                                  display: 'inline-block',
                                  px: 1.25,
                                  py: 0.375,
                                  borderRadius: '4px',
                                  border: '1px solid #d1d5db',
                                  backgroundColor: '#fff',
                                  fontSize: '0.8125rem',
                                  fontWeight: 500,
                                  color: '#374151',
                                }}
                              >
                                {field.dataType}
                              </Box>
                            </TableCell>
                            <TableCell>
                              {(() => {
                                const style = getFieldTypeStyle(field.fieldType);
                                return (
                                  <Box
                                    sx={{
                                      display: 'inline-block',
                                      px: 1.25,
                                      py: 0.375,
                                      borderRadius: '4px',
                                      border: `1px solid ${style.borderColor}`,
                                      backgroundColor: style.bgColor,
                                      fontSize: '0.8125rem',
                                      fontWeight: 500,
                                      color: style.color,
                                    }}
                                  >
                                    {field.fieldType.charAt(0).toUpperCase() + field.fieldType.slice(1)}
                                  </Box>
                                );
                              })()}
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" sx={{ color: '#374151' }}>
                                {field.groupName || '-'}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" sx={{ color: '#374151', fontWeight: 500 }}>
                                {isFieldEncrypted(field) ? 'Yes' : 'No'}
                              </Typography>
                            </TableCell>
                            <TableCell>{getSyncStatusChip(field.syncStatus)}</TableCell>
                            <TableCell>
                              <Box display="flex" gap={0.5} justifyContent="center">
                                {field.syncStatus === 'Failed' && (
                                  <Tooltip title="Retry Sync" arrow>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleRetrySync(field.uId!)}
                                      sx={{
                                        color: '#6b7280',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '4px',
                                        p: 0.5,
                                        '&:hover': { backgroundColor: '#f3f4f6' },
                                      }}
                                    >
                                      <Refresh sx={{ fontSize: 16 }} />
                                    </IconButton>
                                  </Tooltip>
                                )}
                                <Tooltip
                                  title={
                                    <Box sx={{ p: 0.5 }}>
                                      <Typography variant="subtitle2" fontWeight="bold" color="text.primary" sx={{ mb: 1, borderBottom: '1px solid #e0e0e0', pb: 0.5 }}>
                                        Additional Details
                                      </Typography>
                                      {field.format && (
                                        <Box display="flex" gap={1} mb={0.5}>
                                          <Typography variant="caption" color="text.secondary">
                                            Format:
                                          </Typography>
                                          <Typography variant="caption" color="text.primary">
                                            {formatToDisplayString(field.format)}
                                          </Typography>
                                        </Box>
                                      )}
                                      <Box display="flex" gap={1} mb={0.5}>
                                        <Typography variant="caption" color="text.secondary">
                                          Last Synced:
                                        </Typography>
                                        <Typography variant="caption" color="text.primary">
                                          {field.lastSyncedAt
                                            ? new Date(field.lastSyncedAt).toLocaleString('en-US', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit',
                                              })
                                            : "' '"}
                                        </Typography>
                                      </Box>
                                      {field.createdBy && (
                                        <Box display="flex" gap={1} mb={0.5}>
                                          <Typography variant="caption" color="text.secondary">
                                            Created By:
                                          </Typography>
                                          <Typography variant="caption" color="text.primary">
                                            {field.createdBy}
                                          </Typography>
                                        </Box>
                                      )}
                                      {field.updatedBy && (
                                        <Box display="flex" gap={1} mb={0.5}>
                                          <Typography variant="caption" color="text.secondary">
                                            Updated By:
                                          </Typography>
                                          <Typography variant="caption" color="text.primary">
                                            {field.updatedBy}
                                          </Typography>
                                        </Box>
                                      )}
                                      {field.updatedOn && (
                                        <Box display="flex" gap={1} mb={0.5}>
                                          <Typography variant="caption" color="text.secondary">
                                            Updated On:
                                          </Typography>
                                          <Typography variant="caption" color="text.primary">
                                            {new Date(field.updatedOn).toLocaleDateString('en-US', {
                                              year: 'numeric',
                                              month: 'short',
                                              day: 'numeric',
                                              hour: '2-digit',
                                              minute: '2-digit',
                                            })}
                                          </Typography>
                                        </Box>
                                      )}
                                    </Box>
                                  }
                                  arrow
                                  placement="left"
                                  componentsProps={{
                                    tooltip: {
                                      sx: {
                                        bgcolor: 'white',
                                        color: 'text.primary',
                                        boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                                        border: '1px solid #e0e0e0',
                                        '& .MuiTooltip-arrow': {
                                          color: 'white',
                                          '&::before': {
                                            border: '1px solid #e0e0e0',
                                          },
                                        },
                                      },
                                    },
                                  }}
                                >
                                  <IconButton
                                    size="small"
                                    sx={{
                                      color: '#6b7280',
                                      border: '1px solid #e5e7eb',
                                      borderRadius: '4px',
                                      p: 0.5,
                                      '&:hover': { backgroundColor: '#f3f4f6' },
                                    }}
                                  >
                                    <Info sx={{ fontSize: 16 }} />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title={field.syncStatus === 'InProgress' ? 'Syncing in progress...' : field.isArchive ? 'Enable editing by unarchiving first' : 'Edit Field'} arrow>
                                  <span>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleEditField(field)}
                                      disabled={field.isArchive || field.syncStatus === 'InProgress'}
                                      sx={{
                                        color: '#6b7280',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '4px',
                                        p: 0.5,
                                        '&:hover': { backgroundColor: '#f3f4f6' },
                                        '&.Mui-disabled': { opacity: 0.4 },
                                      }}
                                    >
                                      <Edit sx={{ fontSize: 16 }} />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                                <Tooltip title={field.syncStatus === 'InProgress' ? 'Syncing in progress...' : field.isArchive ? 'Unarchive Field' : 'Archive Field'} arrow>
                                  <span>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleArchiveClick(field)}
                                      disabled={field.syncStatus === 'InProgress'}
                                      sx={{
                                        color: '#6b7280',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '4px',
                                        p: 0.5,
                                        '&:hover': { backgroundColor: '#f3f4f6' },
                                        '&.Mui-disabled': { opacity: 0.4 },
                                      }}
                                    >
                                      {field.isArchive ? <Unarchive sx={{ fontSize: 16 }} /> : <Archive sx={{ fontSize: 16 }} />}
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              </Box>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>

                {/* Pagination */}
                <Pagination pageNumber={page + 1} pageSize={rowsPerPage} totalDocuments={filteredFields.length} onPageChange={handlePageChange} onPageSizeChange={handlePageSizeChange} name="Transaction Fields" />
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: '12px' },
        }}
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            <Code color="primary" />
            <Typography variant="h6" fontWeight="bold">
              {editingField ? 'Edit Transaction Field' : 'Add New Transaction Field'}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={3} pt={1}>
            <TextField
              label="Field Name"
              value={formData.fieldName}
              onChange={(e) => setFormData({ ...formData, fieldName: e.target.value })}
              // fullWidth
              required
              placeholder="Enter field name"
            />
            <TextField label="Group Name" value={formData.groupName} onChange={(e) => setFormData({ ...formData, groupName: e.target.value })} fullWidth placeholder="Enter group name for categorization" />
            <FormControlLabel
              control={
                <Checkbox
                  checked={!!formData.useEncryption}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setFormData({
                      ...formData,
                      useEncryption: checked,
                      // Enabling encryption forces the data type to "encryption";
                      // disabling it reverts an encryption field back to "string"
                      dataType: checked ? 'encryption' : formData.dataType === 'encryption' ? 'string' : formData.dataType,
                      ...(checked || formData.dataType === 'encryption' ? { format: '' } : {}),
                    });
                    if (checked) {
                      setEnumValues(['']);
                    }
                  }}
                />
              }
              label="Use encryption"
            />
            <TextField label="Description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} fullWidth required multiline rows={3} placeholder="Enter field description" />
            <Box display="flex" gap={2}>
              <FormControl fullWidth>
                <InputLabel>Data Type</InputLabel>
                <Select
                  value={formData.dataType}
                  onChange={(e) => {
                    const newDataType = e.target.value as TransactionFieldDataType;
                    let defaultFormat = '';
                    if (newDataType === 'date') {
                      defaultFormat = 'YYYY-MM-DD';
                    } else if (newDataType === 'number') {
                      defaultFormat = '0';
                    }
                    setFormData({
                      ...formData,
                      dataType: newDataType,
                      format: defaultFormat,
                      // Keep the encryption flag strictly in sync with the data type
                      useEncryption: newDataType === 'encryption',
                    });
                    if (newDataType === 'enum') {
                      setEnumValues(['']);
                    }
                  }}
                  label="Data Type"
                >
                  {dataTypeOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth>
                <InputLabel>Field Type</InputLabel>
                <Select
                  value={formData.fieldType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      fieldType: e.target.value as 'bonus' | 'concessions' | 'referrals' | 'normal',
                    })
                  }
                  label="Field Type"
                >
                  {fieldTypeOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            {/* Conditional Format Field based on Data Type */}
            {formData.dataType === 'date' ? (
              <FormControl fullWidth>
                <InputLabel>Format</InputLabel>
                <Select value={formData.format} onChange={(e) => setFormData({ ...formData, format: e.target.value })} label="Format">
                  {dateFormatOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ) : formData.dataType === 'number' ? (
              <FormControl fullWidth>
                <InputLabel>Format</InputLabel>
                <Select value={formData.format} onChange={(e) => setFormData({ ...formData, format: e.target.value })} label="Format">
                  {numberFormatOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ) : formData.dataType === 'enum' ? (
              <Box>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                  Enum Values
                </Typography>
                {enumValues.map((enumItem, index) => (
                  <Box key={index} display="flex" gap={2} mb={1.5} alignItems="center">
                    <TextField label={`Value ${index + 1}`} value={enumItem} onChange={(e) => handleEnumValueChange(index, e.target.value)} size="small" sx={{ flex: 1 }} placeholder="Enter enum value" />
                    <IconButton onClick={() => handleRemoveEnumValue(index)} disabled={enumValues.length === 1} size="small" color="error">
                      <Remove fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
                <Button startIcon={<Add />} onClick={handleAddEnumValue} size="small" variant="outlined" sx={{ mt: 1 }}>
                  Add Enum Value
                </Button>
              </Box>
            ) : formData.dataType === 'encryption' ? (
              <Typography variant="body2" color="text.secondary">
                Encryption fields do not use a format. Use encryption is enabled automatically.
              </Typography>
            ) : (
              <TextField label="Format" value={formData.format} onChange={(e) => setFormData({ ...formData, format: e.target.value })} fullWidth placeholder="Enter format (e.g., integer, decimal)" />
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button onClick={handleCloseDialog} startIcon={<Cancel />} variant="outlined" disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSaveField} startIcon={isSaving ? null : <Save />} variant="contained" sx={{ borderRadius: '8px' }} disabled={isSaving}>
            {isSaving ? (editingField ? 'Updating...' : 'Adding...') : editingField ? 'Update Field' : 'Add Field'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Archive/Unarchive Confirmation Dialog */}
      <Dialog
        open={archiveDialogOpen}
        onClose={handleArchiveCancel}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: { borderRadius: '12px' },
        }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Box display="flex" alignItems="center" gap={1}>
            {fieldToArchive?.isArchive ? <Unarchive color="success" /> : <Archive color="warning" />}
            <Typography variant="h6" fontWeight="bold">
              {fieldToArchive?.isArchive ? 'Confirm Unarchive' : 'Confirm Archive'}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" color="text.secondary">
            Are you sure you want to {fieldToArchive?.isArchive ? 'unarchive' : 'archive'} the field <strong>"{fieldToArchive?.fieldName}"</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {fieldToArchive?.isArchive ? 'This will make the field active and editable again.' : 'Archived fields will be grayed out and cannot be edited until unarchived.'}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={handleArchiveCancel} variant="outlined" disabled={isArchiving}>
            Cancel
          </Button>
          <Button onClick={handleArchiveConfirm} variant="contained" color={fieldToArchive?.isArchive ? 'success' : 'warning'} disabled={isArchiving} startIcon={isArchiving ? null : fieldToArchive?.isArchive ? <Unarchive /> : <Archive />}>
            {isArchiving ? (fieldToArchive?.isArchive ? 'Unarchiving...' : 'Archiving...') : fieldToArchive?.isArchive ? 'Unarchive' : 'Archive'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TransactionFieldsPage;
