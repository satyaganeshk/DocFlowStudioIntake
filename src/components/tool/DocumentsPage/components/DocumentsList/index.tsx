import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGlobalStore, useTabStore } from '../../../../../store/useStore';
import { Box, Paper, Table, TableBody, TableCell, TableContainer, TableRow, Typography, Button, Tooltip, Chip, Avatar, Checkbox, TextField, Autocomplete } from '@mui/material';
import { AddToDrive, Check, Close, RequestQuote, Receipt } from '@mui/icons-material';
import DocumentsListHeader from './components/PageHeader';
import { DocumentsFilters } from './components/PageHeader/constants';
import { TableHeader, NoDocumentsDisplay, LoadingDisplay, ActionsMenu } from './components/Table';
// import TaskPriorityCell from './TaskPriorityCell'; // SDAI-2290 — commented out, see Task Priority column below
import { useSnackbar } from '../../../../ui/SnackbarProvider';
import AutoApprovalDialog from '../../../../ui/AutoApprovalDialog';
import ClassificationExclusionsDialog from '../../../../ui/ClassificationExclusionsDialog';
import { DocumentTypesModel } from '../../../../../models/DocumentTypesModel';
import { updateDocumentType } from '../../../../../functions/documentFunctions/updateDocumentType';
import PaginationComponent from '../../../../ui/PaginationComponent';
import { getAllPdfDocumentTypesByStateUId } from '../../../../../functions/documentFunctions/getAllPdfDocumentTypes';
import { getRoleDisplayName, getRoleReadOnlyName, isReadOnlyName } from '../../../../../functions/roleFunctions/getAllTaskCenterRoles';
import { syncData, SyncDataPayload } from '../../../../../functions/publishSyncFunctions/syncData';
import { usePermissions } from '../../../../../hooks/usePermissions';
import { useTaskCenterRoles } from '../../../../../hooks/useTaskCenterRoles';
import { styles } from './styles';
import { SNACKBAR_AUTO_APPROVE_BLOCKS_TRANSACTION, EditingDocumentTypeState } from './constants';

const DocumentListPage: React.FC = () => {
  const navigate = useNavigate();
  const { stateId } = useParams<{ stateId: string }>();
  const { showSnackbar } = useSnackbar();
  const { currentState, documents, currentStateUid, setDocuments, setCurrentState, setCurrentStateUid, setCurrentDocument, setCurrentVersion } = useTabStore();
  const { userFromApi, states, fetchStates } = useGlobalStore();
  const { data: taskCenterRoles } = useTaskCenterRoles();
  const { hasPermission } = usePermissions();

  const [loading, setLoading] = useState<boolean>(false);
  const [totalDocuments, setTotalDocuments] = useState<number>(0);
  const [fetchAll, setFetchAll] = useState<boolean>(() => localStorage.getItem('fetchAll') === 'true');
  const [editingDocumentId, setEditingDocumentId] = useState<string | null>(null);
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [pageNumber, setPageNumber] = useState<number>(() => {
    const storedPageNumber = localStorage.getItem(`pageNumber_${stateId}`);
    return storedPageNumber ? parseInt(storedPageNumber) : 1;
  });
  const [pageSize, setPageSize] = useState<number>(() => {
    const storedPageSize = localStorage.getItem('pageSize');
    return storedPageSize ? parseInt(storedPageSize) : 10;
  });
  const [filters, setFilters] = useState<DocumentsFilters>(() => ({
    searchQuery: localStorage.getItem('documentsSearchQuery') || '',
    selectedStatus: localStorage.getItem('documentsSelectedStatus') || '',
    autoApprovedOnly: localStorage.getItem('autoApprovedOnly') === 'true',
  }));
  const [editingDocumentType, setEditingDocumentType] = useState<EditingDocumentTypeState>({
    isTransactionDocument: false,
    isComplianceDocument: false,
    role: '',
    transactionTaskAssigneeRole: '',
    complianceTaskAssigneeRole: '',
    sla: 4,
    excludedStates: [],
  });
  // Auto-Approval settings (toggle, toggled-by, Pass-through, Slot Match, State Exclusions) are
  // edited in their own self-contained popup (SDAI-2643), opened directly from the cell's Yes/No
  // text — independent of this row's pencil-edit mode, since the toggled-by line must stay visible
  // to every viewer even outside of edit mode.
  const [autoApprovalDialogDocumentId, setAutoApprovalDialogDocumentId] = useState<string | null>(null);
  const [exclusionsDialogOpen, setExclusionsDialogOpen] = useState<boolean>(false);
  const [locallyEditedDocuments, setLocallyEditedDocuments] = useState<Record<string, number>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const stored = window.localStorage.getItem('locallyEditedDocuments');
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('Failed to load locally edited documents from storage', error);
      return {};
    }
  });

  const stateDocuments = useMemo(() => (Array.isArray(documents) ? documents.filter((doc) => doc.stateUId === stateId).filter((doc, index, self) => self.findIndex((d) => d.uId === doc.uId) === index) : []), [documents, stateId]);
  // "USA"/"CND" are the country-wide pseudo-states rather than real states/provinces — their
  // document list is where classification exclusions apply, since exclusion is meaningless on a
  // page for one actual state/province (whose documents are already scoped to it). stateInitial
  // (not stateName/display name) is the field that reliably holds 'USA'/'CND' — the Canada state's
  // display name is "Canada", but its stateInitial is 'CND', matching Doc AI's own convention.
  const pageState = useMemo(() => states.find((state) => state.uId === stateId), [states, stateId]);
  const isAggregatePage = pageState?.stateInitial === 'USA' || pageState?.stateInitial === 'CND';
  // Deduped once here instead of at each of its four call sites, incl. per-row checkbox state.
  const uniqueSelectedDocuments = useMemo(() => [...new Set(selectedDocuments)], [selectedDocuments]);
  const selectAllState = useMemo(() => {
    const readyDocs = stateDocuments.filter((doc: DocumentTypesModel) => doc.Ready_For_Production > 0 || doc.Publish_To_Production > 0);
    const uniqueReadyIds = [...new Set(readyDocs.map((doc) => doc.uId))];
    return {
      indeterminate: uniqueSelectedDocuments.length > 0 && uniqueSelectedDocuments.length < uniqueReadyIds.length,
      checked: uniqueReadyIds.length > 0 && uniqueSelectedDocuments.length === uniqueReadyIds.length && uniqueReadyIds.every((id) => uniqueSelectedDocuments.includes(id)),
      disabled: uniqueReadyIds.length === 0,
    };
  }, [uniqueSelectedDocuments, stateDocuments]);

  useEffect(() => {
    if (!userFromApi) {
      navigate('/login');
    }
  }, [userFromApi, navigate]);

  // Persist sticky filters so they survive navigation away from this page.
  useEffect(() => {
    localStorage.setItem(`pageNumber_${stateId}`, pageNumber.toString());
    localStorage.setItem('pageSize', pageSize.toString());
    localStorage.setItem('documentsSearchQuery', filters.searchQuery);
    localStorage.setItem('documentsSelectedStatus', filters.selectedStatus);
    localStorage.setItem('autoApprovedOnly', filters.autoApprovedOnly.toString());
    localStorage.setItem('fetchAll', fetchAll.toString());
    localStorage.setItem('locallyEditedDocuments', JSON.stringify(locallyEditedDocuments));
  }, [filters.searchQuery, filters.selectedStatus, filters.autoApprovedOnly, fetchAll, pageNumber, pageSize, stateId, locallyEditedDocuments]);

  useEffect(() => {
    if (!stateId) return;

    const run = async () => {
      setDocuments([]);
      setCurrentDocument(null);
      setCurrentVersion(null);
      setSelectedDocuments([]); // Clear selection when fetching documents
      try {
        // Restore the persisted search keyword and sticky Transactions-only / fetchAll filters on initial load.
        await fetchDocumentsWithPagination(pageNumber, pageSize, filters.searchQuery, filters.selectedStatus);
        const stateUId: string = documents.find((document) => document.uId === stateId)?.stateUId || '';
        setCurrentStateUid(stateUId);
        if (!currentState) {
          if (states.length === 0 && userFromApi) {
            // Normalize role (can be string or RoleEntity object)
            const normalizeRole = (role: any): string => {
              if (!role) return 'unassigned';
              if (typeof role === 'string') return role;
              if (Array.isArray(role)) return normalizeRole(role[0]);
              if (typeof role === 'object') {
                return (role.roleCode || role.roleShortForm || role.roleName || 'unassigned').toString();
              }
              return 'unassigned';
            };
            const roleString = normalizeRole(userFromApi.role);
            fetchStates(roleString as any, userFromApi.uId);
          }
          const state = states.find((state) => state.uId === stateId)?.stateName;
          setCurrentState(state ?? '');
        }
        if (!currentStateUid) {
          setCurrentStateUid(stateId ?? '');
        }
      } catch (error) {
        console.error('Error fetching documents:', error);
      }
    };

    run();
  }, []);

  const fetchDocumentsWithPagination = async (page: number, size: number, searchQuery: string = '', status: string = '', autoApprovedOnlyParam?: boolean, fetchAllParam?: boolean) => {
    if (!stateId) return;
    const isFetchAll = fetchAllParam ?? fetchAll;

    try {
      setLoading(true);
      const payload = {
        page,
        pageSize: size,
        Searchquery: searchQuery,
        status: status || undefined,
        // Default to the current sticky-filter state when no explicit override is passed.
        AutoApprovedOnly: autoApprovedOnlyParam ?? filters.autoApprovedOnly,
        fetchAll: fetchAllParam ?? fetchAll,
        filter: {
          uId: stateId,
        },
      };

      if (!payload.filter.uId) throw new Error('stateId is required');

      let response;
      try {
        response = await getAllPdfDocumentTypesByStateUId(payload);
      } catch (error) {
        console.error('Error fetching document types:', error);
        response = null;
      }

      if (response) {
        setDocuments(response.documents || response.data || response);

        setLocallyEditedDocuments((prev) => {
          const entries = Object.entries(prev);
          if (entries.length === 0) return prev;
          const updated = entries.reduce<Record<string, number>>((acc, [id, count]) => {
            const nextCount = count - 1;
            if (nextCount > 0) {
              acc[id] = nextCount;
            }
            return acc;
          }, {});
          return updated;
        });

        setTotalDocuments(response.totalCount || response.total || 0);
      } else if (Array.isArray(documents) && documents.length > 0) {
        setCurrentStateUid(documents[0].stateUId);
      }

      // When fetching everything the backend returns a single page.
      setPageNumber(isFetchAll ? 1 : page);
      setPageSize(size);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching documents:', error);
      setLoading(false);
    }
  };

  const handleEditDocument = (document: DocumentTypesModel) => {
    setEditingDocumentId(document.uId);

    // Handle legacy role field and new separate fields
    let mappedRole = '';
    let transactionRole = '';
    let complianceRole = '';

    // Check for new separate role fields first
    if (document.transactionTaskAssigneeRole) {
      transactionRole = isReadOnlyName(document.transactionTaskAssigneeRole) ? getRoleDisplayName(document.transactionTaskAssigneeRole) : document.transactionTaskAssigneeRole;
    }

    if (document.complianceTaskAssigneeRole) {
      complianceRole = isReadOnlyName(document.complianceTaskAssigneeRole) ? getRoleDisplayName(document.complianceTaskAssigneeRole) : document.complianceTaskAssigneeRole;
    }

    // Fallback to legacy role field if new fields don't exist
    if (!transactionRole && !complianceRole && document.role) {
      if (Array.isArray(document.role)) {
        // Handle legacy array format - take the first role
        const firstRole = document.role[0] || '';
        mappedRole = firstRole ? (isReadOnlyName(firstRole) ? getRoleDisplayName(firstRole) : firstRole) : '';
      } else {
        // Handle new string format
        mappedRole = isReadOnlyName(document.role) ? getRoleDisplayName(document.role) : document.role;
      }
    }

    setEditingDocumentType({
      isTransactionDocument: document.isTransactionDocument || false,
      isComplianceDocument: document.isComplianceDocument || false,
      role: mappedRole,
      transactionTaskAssigneeRole: transactionRole,
      complianceTaskAssigneeRole: complianceRole,
      sla: document.sla || 0,
      excludedStates: document.excludedStates ?? [],
    });

    const REFRESH_LIMIT = 2;
    setLocallyEditedDocuments((prev) => {
      const currentValue = prev[document.uId] ?? 0;
      if (currentValue >= REFRESH_LIMIT) {
        return prev;
      }
      return {
        ...prev,
        [document.uId]: REFRESH_LIMIT,
      };
    });
  };

  const handleSaveEdit = async (document: DocumentTypesModel) => {
    try {
      setLoading(true);

      // Validate document type selection (at least one checkbox must be selected)
      if (!editingDocumentType.isTransactionDocument && !editingDocumentType.isComplianceDocument) {
        showSnackbar('Please select at least one document type (Transaction or Compliance)', 'error');
        setLoading(false);
        return;
      }

      // Enable Auto-Approval is edited in its own popup now (SDAI-2643) — this row-edit flow only
      // needs to keep the existing document type from conflicting with the persisted value.
      if (editingDocumentType.isTransactionDocument && document.isAutoApproval) {
        showSnackbar(SNACKBAR_AUTO_APPROVE_BLOCKS_TRANSACTION, 'error');
        setLoading(false);
        return;
      }

      // Validate role selection based on document type
      const hasTransactionRole = editingDocumentType.transactionTaskAssigneeRole || editingDocumentType.role;
      const hasComplianceRole = editingDocumentType.complianceTaskAssigneeRole || editingDocumentType.role;

      if (editingDocumentType.isTransactionDocument && !hasTransactionRole) {
        showSnackbar('Please select a Transaction role', 'error');
        setLoading(false);
        return;
      }

      if (editingDocumentType.isComplianceDocument && !hasComplianceRole) {
        showSnackbar('Please select a Compliance role', 'error');
        setLoading(false);
        return;
      }

      // Validate SLA value - must be a non-negative integer
      if (!Number.isInteger(editingDocumentType.sla) || editingDocumentType.sla < 0) {
        showSnackbar('SLA must be a non-negative integer', 'error');
        setLoading(false);
        return;
      }

      // Convert display names back to read-only names for backend
      const mappedRole = editingDocumentType.role ? (isReadOnlyName(editingDocumentType.role) ? editingDocumentType.role : getRoleReadOnlyName(editingDocumentType.role)) : '';
      const mappedTransactionRole = editingDocumentType.transactionTaskAssigneeRole ? (isReadOnlyName(editingDocumentType.transactionTaskAssigneeRole) ? editingDocumentType.transactionTaskAssigneeRole : getRoleReadOnlyName(editingDocumentType.transactionTaskAssigneeRole)) : '';
      const mappedComplianceRole = editingDocumentType.complianceTaskAssigneeRole ? (isReadOnlyName(editingDocumentType.complianceTaskAssigneeRole) ? editingDocumentType.complianceTaskAssigneeRole : getRoleReadOnlyName(editingDocumentType.complianceTaskAssigneeRole)) : '';

      const updateData: DocumentTypesModel = {
        ...document,
        isTransactionDocument: editingDocumentType.isTransactionDocument,
        isComplianceDocument: editingDocumentType.isComplianceDocument,
        role: mappedRole, // Fallback for legacy
        sla: editingDocumentType.sla,
        transactionTaskAssigneeRole: mappedTransactionRole,
        complianceTaskAssigneeRole: mappedComplianceRole,
        excludedStates: editingDocumentType.excludedStates,
      };

      // Check if any fields have changed
      const excludedStatesChanged = JSON.stringify(document.excludedStates ?? []) !== JSON.stringify(editingDocumentType.excludedStates);
      const hasChanges = document.isTransactionDocument !== editingDocumentType.isTransactionDocument || document.isComplianceDocument !== editingDocumentType.isComplianceDocument || document.role !== mappedRole || document.transactionTaskAssigneeRole !== mappedTransactionRole || document.complianceTaskAssigneeRole !== mappedComplianceRole || document.sla !== editingDocumentType.sla || excludedStatesChanged;

      if (hasChanges) {
        // Call updateDocumentType with all changes including manual review
        const response = await updateDocumentType(updateData);

        if (response) {
          showSnackbar('Document updated successfully', 'success');
          setEditingDocumentId(null);
          await fetchDocumentsWithPagination(pageNumber, pageSize, filters.searchQuery, filters.selectedStatus);
        } else {
          showSnackbar('Failed to update document', 'error');
        }
      } else {
        // No changes detected
        showSnackbar('No changes detected', 'info');
        setEditingDocumentId(null);
      }
    } catch (error) {
      console.error('Error updating document:', error);
      showSnackbar('Failed to update document', 'error');
    } finally {
      setLoading(false);
    }
  };

  // SDAI-2290: TASK PRIORITY SAVE HANDLER — commented out until TC has fully implemented this feature on their end.
  // Once TC support is live and this becomes a priority for our agents, uncomment this handler alongside
  // the TaskPriorityCell import, column header, and data cell.
  // const handleSaveTaskPriority = async (document: DocumentTypesModel, critical: boolean, priority: DocumentPriority): Promise<boolean> => {
  //   try {
  //     const updateData: DocumentTypesModel = {
  //       ...document,
  //       critical,
  //       priority: critical ? '' : priority,
  //     };
  //     const response = await updateDocumentType(updateData);
  //     if (response) {
  //       showSnackbar('Task priority updated successfully', 'success');
  //       await fetchDocumentsWithPagination(pageNumber, pageSize, filters.searchQuery, filters.selectedStatus);
  //       return true;
  //     }
  //     showSnackbar('Failed to update task priority', 'error');
  //     return false;
  //   } catch (error) {
  //     console.error('Error updating task priority:', error);
  //     showSnackbar('Failed to update task priority', 'error');
  //     return false;
  //   }
  // };

  const handleSyncData = async () => {
    if (uniqueSelectedDocuments.length === 0) {
      showSnackbar('Please select at least one document to sync', 'error');
      return;
    }

    if (!stateId) {
      showSnackbar('State ID is missing', 'error');
      return;
    }

    try {
      setSyncing(true);
      const payload: SyncDataPayload = {
        stateUId: stateId,
        documentTypeUId: uniqueSelectedDocuments,
      };

      const response = await syncData(payload);
      if (response) {
        showSnackbar(`Sync initiated for ${uniqueSelectedDocuments.length} document(s). Statuses will be updated in 30 seconds.`, 'success');
        setSelectedDocuments([]);
        setTimeout(async () => {
          await fetchDocumentsWithPagination(pageNumber, pageSize, filters.searchQuery, filters.selectedStatus);
          showSnackbar('Document statuses have been updated.', 'info');
        }, 30000);
      }
    } catch (error) {
      console.error('Error syncing data:', error);
      showSnackbar('Failed to sync data. Please try again', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleSelectAllReadyDocuments = () => {
    const stateDocs = stateDocuments.filter((doc: DocumentTypesModel) => doc.Ready_For_Production > 0 || doc.Publish_To_Production > 0);
    const readyDocumentIds = [...new Set(stateDocs.map((doc) => doc.uId))];

    if (uniqueSelectedDocuments.length === readyDocumentIds.length && readyDocumentIds.every((id) => uniqueSelectedDocuments.includes(id))) {
      setSelectedDocuments([]);
    } else {
      setSelectedDocuments(readyDocumentIds);
    }
  };

  const handlePageSizeChange = async (newPageSize: number | 'All') => {
    if (newPageSize === 'All') {
      setFetchAll(true);
      // Keep the current numeric pageSize in the payload; fetchAll drives the response.
      await fetchDocumentsWithPagination(1, pageSize, filters.searchQuery, filters.selectedStatus, undefined, true);
    } else {
      setFetchAll(false);
      await fetchDocumentsWithPagination(1, newPageSize, filters.searchQuery, filters.selectedStatus, undefined, false);
    }
  };

  const handleClearFilters = async () => {
    setFilters((prev) => ({ ...prev, searchQuery: '', selectedStatus: '', autoApprovedOnly: false }));
    setFetchAll(false);
    setPageNumber(1);
    setPageSize(10);
    await fetchDocumentsWithPagination(1, 10, '', '', false, false);
  };

  const handleSelectDocument = (documentUId: string) => {
    setSelectedDocuments((prev) => {
      const uniquePrev = [...new Set(prev)];
      return uniquePrev.includes(documentUId) ? uniquePrev.filter((id) => id !== documentUId) : [...uniquePrev, documentUId];
    });
  };

  const applyFilters = async (next: DocumentsFilters) => {
    setFilters(next);
    await fetchDocumentsWithPagination(1, pageSize, next.searchQuery, next.selectedStatus, next.autoApprovedOnly);
  };

  const handleDocumentSelect = (documentId: string, documentName: string) => {
    setCurrentDocument(documentName);
    navigate(`/states/${stateId}/all-documents/${documentId}/versions`);
  };

  const handlePageChange = async (newPage: number) => {
    await fetchDocumentsWithPagination(newPage, pageSize, filters.searchQuery, filters.selectedStatus);
  };

  if (!userFromApi) return null;

  return (
    <Box sx={styles.root}>
      <DocumentsListHeader filtering={{ value: filters, onApply: applyFilters, onClear: handleClearFilters }} taskCenterRoles={taskCenterRoles} onDocumentAdded={async () => await fetchDocumentsWithPagination(pageNumber, pageSize, '', filters.selectedStatus)} sync={{ selectedCount: uniqueSelectedDocuments.length, syncing, onSync: handleSyncData }} />
      <Box m={3}>
        <Paper elevation={2} sx={styles.tableContainerPaper}>
          {loading && <LoadingDisplay editingDocumentId={editingDocumentId} selectAll={{ ...selectAllState, onChange: handleSelectAllReadyDocuments }} isAggregatePage={isAggregatePage} />}
          {!loading && stateDocuments.length === 0 && <NoDocumentsDisplay editingDocumentId={editingDocumentId} selectAll={{ ...selectAllState, onChange: handleSelectAllReadyDocuments }} filters={filters} isAggregatePage={isAggregatePage} />}
          {!loading && stateDocuments.length > 0 && (
            <TableContainer sx={styles.tableScroll}>
              <Table stickyHeader size="small" sx={styles.table}>
                <TableHeader isEditing={!!editingDocumentId} selectAll={{ ...selectAllState, onChange: handleSelectAllReadyDocuments }} isAggregatePage={isAggregatePage} />
                <TableBody>
                  {stateDocuments.map((document) => {
                    const isLocallyEdited = Object.keys(locallyEditedDocuments).includes(document.uId);
                    const editFormIncomplete = (!editingDocumentType.role && !editingDocumentType.transactionTaskAssigneeRole && !editingDocumentType.complianceTaskAssigneeRole) || editingDocumentType.role.trim() === '' || editingDocumentType.transactionTaskAssigneeRole.trim() === '' || editingDocumentType.complianceTaskAssigneeRole.trim() === '' || (!editingDocumentType.isTransactionDocument && !editingDocumentType.isComplianceDocument);

                    const updatedByRaw = document.updatedByName;
                    let updatedByDisplayName = '-';
                    if (updatedByRaw) {
                      if (updatedByRaw.toLowerCase() === 'script') {
                        updatedByDisplayName = updatedByRaw.charAt(0).toUpperCase() + updatedByRaw.slice(1);
                      } else if (updatedByRaw.includes('@')) {
                        const namePart = updatedByRaw.split('@')[0];
                        updatedByDisplayName = namePart
                          .split(/[._]/)
                          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                          .join(' ');
                      } else {
                        updatedByDisplayName = updatedByRaw;
                      }
                    }
                    const [updatedByFirstLine, ...updatedByRestWords] = updatedByDisplayName.split(' ').filter(Boolean);
                    const updatedBySecondLine = updatedByRestWords.join(' ');

                    const updatedOnDate = document.updatedOn ? new Date(document.updatedOn) : null;
                    const updatedOnDateText = updatedOnDate?.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
                    const updatedOnTimeText = updatedOnDate?.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

                    const transactionRoleChipLabel = document.transactionTaskAssigneeRole ? (isReadOnlyName(document.transactionTaskAssigneeRole) ? getRoleDisplayName(document.transactionTaskAssigneeRole) : document.transactionTaskAssigneeRole) : '';
                    const complianceRoleChipLabel = document.complianceTaskAssigneeRole ? (isReadOnlyName(document.complianceTaskAssigneeRole) ? getRoleDisplayName(document.complianceTaskAssigneeRole) : document.complianceTaskAssigneeRole) : '';
                    const legacyRoleChipLabel =
                      !document.transactionTaskAssigneeRole && !document.complianceTaskAssigneeRole && document.role
                        ? Array.isArray(document.role)
                          ? document.role.map((r) => (isReadOnlyName(r) ? getRoleDisplayName(r) : r.charAt(0).toUpperCase() + r.slice(1))).join(', ')
                          : isReadOnlyName(document.role)
                            ? getRoleDisplayName(document.role)
                            : document.role.charAt(0).toUpperCase() + document.role.slice(1)
                        : '';

                    return (
                      <TableRow key={document.uId} hover sx={styles.documentRow(editingDocumentId === document.uId, isLocallyEdited)} onClick={editingDocumentId === document.uId ? undefined : () => handleDocumentSelect(document.uId, document.documentName)}>
                        {hasPermission('syncButton') && (
                          <TableCell onClick={(e) => e.stopPropagation()} sx={styles.checkboxCell}>
                            <Checkbox checked={uniqueSelectedDocuments.includes(document.uId)} onChange={() => handleSelectDocument(document.uId)} disabled={document.Ready_For_Production < 1 && document.Publish_To_Production < 1} size="small" color="primary" />
                          </TableCell>
                        )}
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <AddToDrive fontSize="small" sx={styles.documentNameIcon} />
                            <Typography fontWeight={500} color="text.primary" sx={styles.cellText}>
                              {document.documentName}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="center" sx={styles.cellText}>
                          {editingDocumentId === document.uId ? (
                            <TextField
                              type="text"
                              inputMode="numeric"
                              size="small"
                              value={String(editingDocumentType.sla)}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '');
                                setEditingDocumentType((prev) => ({ ...prev, sla: digits === '' ? 0 : parseInt(digits, 10) }));
                              }}
                              sx={styles.slaInput}
                            />
                          ) : (
                            <Typography sx={styles.cellText}>{document.sla}</Typography>
                          )}
                        </TableCell>
                        <TableCell align="center" sx={styles.totalVersionsCell(document.totalVersions === 0)}>
                          {document.totalVersions}
                        </TableCell>
                        {isAggregatePage && (
                          <TableCell sx={styles.exclusionsCell}>
                            {editingDocumentId === document.uId ? (
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExclusionsDialogOpen(true);
                                }}
                                sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                              >
                                {editingDocumentType.excludedStates.length > 0 ? `Excluded (${editingDocumentType.excludedStates.length})` : 'Add Exclusions'}
                              </Button>
                            ) : document.excludedStates && document.excludedStates.length > 0 ? (
                              <Typography sx={styles.cellText}>{document.excludedStates.join(', ')}</Typography>
                            ) : (
                              <Typography sx={{ ...styles.cellText, color: 'text.disabled' }}>None</Typography>
                            )}
                          </TableCell>
                        )}
                        {!editingDocumentId && (
                          <TableCell sx={styles.cellText}>
                            {updatedBySecondLine ? (
                              <Box sx={styles.stackedTextColumn}>
                                <Typography sx={styles.inheritText}>{updatedByFirstLine}</Typography>
                                <Typography sx={styles.inheritText}>{updatedBySecondLine}</Typography>
                              </Box>
                            ) : (
                              <Typography sx={styles.inheritText}>{updatedByFirstLine}</Typography>
                            )}
                          </TableCell>
                        )}
                        {!editingDocumentId && (
                          <TableCell sx={styles.cellText}>
                            {updatedOnDate ? (
                              <Box sx={styles.stackedTextColumn}>
                                <Typography sx={styles.inheritText}>{updatedOnDateText}</Typography>
                                <Typography sx={styles.inheritSecondaryText}>{updatedOnTimeText}</Typography>
                              </Box>
                            ) : (
                              <Typography sx={styles.inheritText}>N/A</Typography>
                            )}
                          </TableCell>
                        )}
                        {/* SDAI-2290: TASK PRIORITY CELL — commented out until TC has fully implemented this feature on their end.
                              Once TC support is live and this becomes a priority for our agents, uncomment this
                              cell alongside the matching header cell above. */}
                        {/* <TableCell sx={{ fontSize: { xs: '0.875rem', sm: '1rem' }, textAlign: 'center' }}>
                            <TaskPriorityCell documentName={document.documentName} critical={document.critical || false} priority={document.priority || ''} canEdit={hasPermission('addNewDocumentType')} onSave={(critical, priority) => handleSaveTaskPriority(document, critical, priority)} />
                          </TableCell> */}
                        <TableCell sx={styles.documentTypeCell}>
                          <Box sx={styles.stackedTextColumn}>
                            <Box sx={styles.checkboxRow}>
                              <Checkbox
                                checked={editingDocumentId === document.uId ? editingDocumentType.isTransactionDocument : document.isTransactionDocument || false}
                                disabled={editingDocumentId !== document.uId}
                                onChange={
                                  editingDocumentId === document.uId
                                    ? (e) => {
                                        const next = e.target.checked;
                                        if (next && document.isAutoApproval) {
                                          showSnackbar(SNACKBAR_AUTO_APPROVE_BLOCKS_TRANSACTION, 'error');
                                          return;
                                        }
                                        setEditingDocumentType((prev) => ({
                                          ...prev,
                                          isTransactionDocument: next,
                                        }));
                                      }
                                    : undefined
                                }
                                size="small"
                                color="primary"
                                sx={styles.editCheckbox}
                              />
                              <Typography sx={styles.checkboxLabel}>Transaction</Typography>
                            </Box>
                            <Box sx={styles.checkboxRow}>
                              <Checkbox
                                checked={editingDocumentId === document.uId ? editingDocumentType.isComplianceDocument : document.isComplianceDocument || false}
                                disabled={editingDocumentId !== document.uId}
                                onChange={
                                  editingDocumentId === document.uId
                                    ? (e) =>
                                        setEditingDocumentType((prev) => ({
                                          ...prev,
                                          isComplianceDocument: e.target.checked,
                                        }))
                                    : undefined
                                }
                                size="small"
                                color="primary"
                                sx={styles.editCheckbox}
                              />
                              <Typography sx={styles.checkboxLabel}>Compliance</Typography>
                            </Box>
                            {editingDocumentId === document.uId && !editingDocumentType.isTransactionDocument && !editingDocumentType.isComplianceDocument && <Typography sx={styles.validationError}>Please select at least one document type</Typography>}
                          </Box>
                        </TableCell>
                        {/* Task Center Assignee Role(s) - Separate fields for Transaction and Compliance */}
                        <TableCell sx={styles.cellText}>
                          {editingDocumentId === document.uId ? (
                            <Box sx={styles.roleEditColumn}>
                              {/* Show separate fields for Transaction and Compliance when both checkboxes are checked */}
                              {editingDocumentType.isTransactionDocument && editingDocumentType.isComplianceDocument ? (
                                <>
                                  <Box sx={styles.transactionRoleBox}>
                                    <Typography variant="caption" sx={styles.roleBoxLabel('#1e40af')}>
                                      📊 Transaction Role
                                    </Typography>
                                    <Autocomplete
                                      options={taskCenterRoles}
                                      getOptionLabel={(option) => (typeof option === 'string' ? option : option.label)}
                                      value={taskCenterRoles.find((role) => role.value === editingDocumentType.transactionTaskAssigneeRole || role.label === editingDocumentType.transactionTaskAssigneeRole) || null}
                                      onChange={(_, newValue) => {
                                        const roleValue = newValue ? (typeof newValue === 'string' ? newValue : newValue.value) : '';
                                        setEditingDocumentType((prev) => ({
                                          ...prev,
                                          transactionTaskAssigneeRole: roleValue,
                                        }));
                                      }}
                                      size="small"
                                      sx={styles.autocompleteFull}
                                      renderInput={(params) => <TextField {...params} variant="outlined" placeholder="Select transaction role..." required error={!editingDocumentType.transactionTaskAssigneeRole} sx={styles.roleInputField} />}
                                    />
                                  </Box>

                                  <Box sx={styles.complianceRoleBox}>
                                    <Typography variant="caption" sx={styles.roleBoxLabel('#166534')}>
                                      ✓ Compliance Role
                                    </Typography>
                                    <Autocomplete
                                      options={taskCenterRoles}
                                      getOptionLabel={(option) => (typeof option === 'string' ? option : option.label)}
                                      value={taskCenterRoles.find((role) => role.value === editingDocumentType.complianceTaskAssigneeRole || role.label === editingDocumentType.complianceTaskAssigneeRole) || null}
                                      onChange={(_, newValue) => {
                                        const roleValue = newValue ? (typeof newValue === 'string' ? newValue : newValue.value) : '';
                                        setEditingDocumentType((prev) => ({
                                          ...prev,
                                          complianceTaskAssigneeRole: roleValue,
                                        }));
                                      }}
                                      size="small"
                                      sx={styles.autocompleteFull}
                                      renderInput={(params) => <TextField {...params} variant="outlined" placeholder="Select compliance role..." required error={!editingDocumentType.complianceTaskAssigneeRole} sx={styles.roleInputField} />}
                                    />
                                  </Box>
                                </>
                              ) : editingDocumentType.isTransactionDocument ? (
                                // Only Transaction selected
                                <Autocomplete
                                  options={taskCenterRoles}
                                  getOptionLabel={(option) => (typeof option === 'string' ? option : option.label)}
                                  value={taskCenterRoles.find((role) => role.value === editingDocumentType.transactionTaskAssigneeRole || role.label === editingDocumentType.transactionTaskAssigneeRole || role.value === editingDocumentType.role || role.label === editingDocumentType.role) || null}
                                  onChange={(_, newValue) => {
                                    const roleValue = newValue ? (typeof newValue === 'string' ? newValue : newValue.value) : '';
                                    setEditingDocumentType((prev) => ({
                                      ...prev,
                                      transactionTaskAssigneeRole: roleValue,
                                      role: roleValue,
                                    }));
                                  }}
                                  size="small"
                                  sx={styles.autocompleteFull}
                                  renderInput={(params) => <TextField {...params} variant="outlined" placeholder="Select transaction role..." required label="Transaction Role" error={!editingDocumentType.transactionTaskAssigneeRole && !editingDocumentType.role} sx={styles.roleInputFieldPlain} />}
                                />
                              ) : editingDocumentType.isComplianceDocument ? (
                                // Only Compliance selected
                                <Autocomplete
                                  options={taskCenterRoles}
                                  getOptionLabel={(option) => (typeof option === 'string' ? option : option.label)}
                                  value={taskCenterRoles.find((role) => role.value === editingDocumentType.complianceTaskAssigneeRole || role.label === editingDocumentType.complianceTaskAssigneeRole || role.value === editingDocumentType.role || role.label === editingDocumentType.role) || null}
                                  onChange={(_, newValue) => {
                                    const roleValue = newValue ? (typeof newValue === 'string' ? newValue : newValue.value) : '';
                                    setEditingDocumentType((prev) => ({
                                      ...prev,
                                      complianceTaskAssigneeRole: roleValue,
                                      role: roleValue,
                                    }));
                                  }}
                                  size="small"
                                  sx={styles.autocompleteFull}
                                  renderInput={(params) => <TextField {...params} variant="outlined" placeholder="Select compliance role..." required label="Compliance Role" error={!editingDocumentType.complianceTaskAssigneeRole && !editingDocumentType.role} sx={styles.roleInputFieldPlain} />}
                                />
                              ) : (
                                // Legacy - no checkboxes selected or old documents
                                <Autocomplete
                                  options={taskCenterRoles}
                                  getOptionLabel={(option) => (typeof option === 'string' ? option : option.label)}
                                  value={taskCenterRoles.find((role) => role.value === editingDocumentType.role || role.label === editingDocumentType.role) || null}
                                  onChange={(_, newValue) => {
                                    const roleValue = newValue ? (typeof newValue === 'string' ? newValue : newValue.value) : '';
                                    setEditingDocumentType((prev) => ({
                                      ...prev,
                                      role: roleValue,
                                    }));
                                  }}
                                  size="small"
                                  sx={styles.autocompleteFull}
                                  renderInput={(params) => <TextField {...params} variant="outlined" placeholder="Select role..." required error={!editingDocumentType.role} helperText={!editingDocumentType.role ? 'Role is required' : ''} sx={styles.roleInputFieldPlain} />}
                                />
                              )}
                            </Box>
                          ) : (
                            // Display mode - show role chips
                            <Box sx={styles.roleChipColumn}>
                              {transactionRoleChipLabel && <Chip icon={<RequestQuote fontSize="small" color="primary" />} label={transactionRoleChipLabel} size="small" sx={styles.transactionRoleChip} />}
                              {complianceRoleChipLabel && <Chip icon={<Receipt fontSize="small" color="success" />} label={complianceRoleChipLabel} size="small" sx={styles.complianceRoleChip} />}
                              {/* Fallback to legacy role field if new fields don't exist */}
                              {legacyRoleChipLabel && <Chip label={legacyRoleChipLabel} size="small" sx={styles.legacyRoleChip} />}
                              {/* Show fallback if no roles at all */}
                              {!document.transactionTaskAssigneeRole && !document.complianceTaskAssigneeRole && !document.role && 'Reviewer'}
                            </Box>
                          )}
                        </TableCell>
                        <TableCell align="center" sx={styles.cellText}>
                          <Typography
                            component="span"
                            onClick={() => setAutoApprovalDialogDocumentId(document.uId)}
                            sx={{
                              cursor: 'pointer',
                              fontWeight: document.isAutoApproval ? 700 : 400,
                              color: document.isAutoApproval ? 'success.main' : 'text.disabled',
                              textDecoration: 'underline',
                              textDecorationColor: 'transparent',
                              '&:hover': { textDecorationColor: 'currentColor' },
                            }}
                          >
                            {document.isAutoApproval ? 'Yes' : 'No'}
                          </Typography>
                        </TableCell>

                        {document.Ready_For_Production < 1 && document.Testing < 1 && document.Esclated < 1 && document.Publish_To_Production < 1 && document.Training < 1 && !document.pendingVersionUId ? (
                          <TableCell sx={styles.statusEmptyCell}>- - -</TableCell>
                        ) : (
                          <TableCell>
                            <Box sx={styles.statusChipsRow}>
                              {!!document.pendingVersionUId && (
                                <Tooltip title="Doc AI detected a newer version of this document — review the proposed upgrade in Pending Upgrades">
                                  <Chip
                                    label="AI Pending"
                                    icon={
                                      <Avatar color="white" sx={styles.aiPendingAvatar}>
                                        1
                                      </Avatar>
                                    }
                                    sx={styles.aiPendingChip}
                                  />
                                </Tooltip>
                              )}
                              {document.Testing > 0 && (
                                <Chip
                                  label={`Testing`}
                                  icon={
                                    <Avatar color="white" sx={styles.testingAvatar}>
                                      {document.Testing}
                                    </Avatar>
                                  }
                                  sx={styles.testingChip}
                                />
                              )}
                              {document.Ready_For_Production > 0 && (
                                <Chip
                                  label={`Ready`}
                                  icon={
                                    <Avatar color="white" sx={styles.readyAvatar}>
                                      {document.Ready_For_Production}
                                    </Avatar>
                                  }
                                  sx={styles.readyChip}
                                />
                              )}
                              {document.Esclated > 0 && (
                                <Chip
                                  label={`Escalated`}
                                  icon={
                                    <Avatar color="white" sx={styles.escalatedAvatar}>
                                      {document.Esclated}
                                    </Avatar>
                                  }
                                  sx={styles.escalatedChip}
                                />
                              )}
                              {document.Training > 0 && (
                                <Chip
                                  label={`Training`}
                                  icon={
                                    <Avatar color="white" sx={styles.trainingAvatar}>
                                      {document.Training}
                                    </Avatar>
                                  }
                                  sx={styles.trainingChip}
                                />
                              )}
                              {document.Publish_To_Production > 0 && (
                                <Chip
                                  sx={styles.publishedChip}
                                  label={`Published`}
                                  icon={
                                    <Avatar color="white" sx={styles.publishedAvatar}>
                                      {document.Publish_To_Production}
                                    </Avatar>
                                  }
                                />
                              )}
                              {document.Inactive > 0 && <Chip sx={styles.inactiveChip} label="Inactive" icon={<Avatar sx={styles.inactiveAvatar}>{document.Inactive}</Avatar>} />}
                            </Box>
                          </TableCell>
                        )}
                        <TableCell align="center" sx={styles.actionsCell}>
                          <Box sx={styles.actionsRow}>
                            {editingDocumentId === document.uId ? (
                              <>
                                <Button
                                  variant="contained"
                                  size="small"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSaveEdit(document);
                                  }}
                                  sx={styles.saveButton(editFormIncomplete)}
                                >
                                  <Check fontSize="small" />
                                </Button>
                                <Button
                                  variant="outlined"
                                  size="small"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingDocumentId(null);
                                    setExclusionsDialogOpen(false);
                                    setEditingDocumentType({
                                      isTransactionDocument: false,
                                      isComplianceDocument: false,
                                      role: '',
                                      transactionTaskAssigneeRole: '',
                                      complianceTaskAssigneeRole: '',
                                      sla: 0,
                                      excludedStates: [],
                                    });
                                  }}
                                  sx={styles.cancelButton}
                                >
                                  <Close fontSize="small" />
                                </Button>
                              </>
                            ) : (
                              <ActionsMenu document={document} onEditDocument={handleEditDocument} onRefetch={async () => await fetchDocumentsWithPagination(pageNumber, pageSize, '', filters.selectedStatus)} />
                            )}
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Box>
      {totalDocuments > 0 && <PaginationComponent pageNumber={pageNumber} pageSize={pageSize} totalDocuments={totalDocuments} allowFetchAll={true} fetchAll={fetchAll} onPageChange={handlePageChange} onPageSizeChange={handlePageSizeChange} name="documents" />}
      <AutoApprovalDialog
        open={!!autoApprovalDialogDocumentId}
        onClose={() => setAutoApprovalDialogDocumentId(null)}
        document={stateDocuments.find((d) => d.uId === autoApprovalDialogDocumentId) ?? null}
        canEdit={hasPermission('canToggleAutoApprove')}
        onSaved={() => fetchDocumentsWithPagination(pageNumber, pageSize, filters.searchQuery, filters.selectedStatus)}
      />
      <ClassificationExclusionsDialog
        open={exclusionsDialogOpen}
        onClose={() => setExclusionsDialogOpen(false)}
        values={editingDocumentType.excludedStates}
        documentName={stateDocuments.find((d) => d.uId === editingDocumentId)?.documentName}
        country={pageState?.country === 'CA' ? 'CA' : 'US'}
        onSubmit={(values) => {
          setEditingDocumentType((prev) => ({
            ...prev,
            excludedStates: values,
          }));
        }}
      />
    </Box>
  );
};

export default DocumentListPage;
