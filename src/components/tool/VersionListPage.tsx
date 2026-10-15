import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGlobalStore, useTabStore } from '../../store/useStore';
import { normalizeRoleToString } from '../../utils/roleHelpers';
import MainLayout from '../layout/Layout';
import DeleteDialog from '../ui/DeleteDailog';
import PendingProposalWarningDialog from '../ui/PendingProposalWarningDialog';
import { Add, Delete, Check, CloseRounded, Cancel, MoreVert, Edit, Visibility, PlayArrow, Save, Person, History, ContentCopy } from '@mui/icons-material';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffOutlinedIcon from '@mui/icons-material/ToggleOffOutlined';
import ToggleOnOutlinedIcon from '@mui/icons-material/ToggleOnOutlined';
import { Box, Button, Paper, Table, TableBody, TableCell, TableContainer, IconButton, TableHead, TableRow, Typography, Tooltip, useTheme, useMediaQuery, Autocomplete, Dialog, DialogTitle, DialogActions, Backdrop, CircularProgress } from '@mui/material';
import StatusBadge from '../ui/StatusBadge';
import { format } from 'date-fns';
import DocumentCreationDialog from '../ui/DocumentCreationDialog';
import { useSnackbar } from '../ui/SnackbarProvider';
import { formatDateForApi } from '../../utils/commonFunctions';
import { addDocumentVersion } from '../../functions/versionFunctions/addDocumentVersion';
import { AddPdfDocumentModel } from '../../models/addNewPdfDocumentTypesModel';
import { DocumentVersionModel } from '../../models/DocumentVersionModel';
import { deleteDocumentVersionById } from '../../functions/versionFunctions/deleteDocumentVersionById';
import { LoadingPageDocuments } from '../ui/AllSkeletionList';
import { updateDocumentVersionDetails } from '../../functions/versionFunctions/updateDocumentVersionDate';
import { updateDocumentVersionActivation } from '../../functions/versionFunctions/updateDocumentVersionActivation';
import { markVersionFewShotStatus } from '../../functions/versionFunctions/markVersionFewShotStatus';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { TextField } from '@mui/material';
import { copyPdfDocumentVersion } from '../../functions/versionFunctions/copyPdfDocumentVersion';
import PaginationComponent from '../ui/PaginationComponent';

interface Props {
  embedded?: boolean;
}

const VersionListPage: React.FC<Props> = ({ embedded = false }) => {
  const Wrapper = embedded ? React.Fragment : MainLayout;
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isCompact = useMediaQuery('(max-width: 1200px)');

  const navigate = useNavigate();
  const [versionDialogOpen, setVersionDialogOpen] = useState<boolean>(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [versionTodelete, setVersionToDelete] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [pageLoading, setPageLoading] = useState<boolean>(true); // Add page-level loading
  const { showSnackbar } = useSnackbar();
  const { documentId, stateId } = useParams<{ documentId: string; stateId: string }>();
  const [editingVersionId, setEditingVersionId] = useState<string | null>(null);
  const [actionsMenuAnchor, setActionsMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersionModel | null>(null);
  const [viewDetailsOpen, setViewDetailsOpen] = useState<boolean>(false);
  const [versionForDetails, setVersionForDetails] = useState<DocumentVersionModel | null>(null);
  const [copyVersionDialogOpen, setCopyVersionDialogOpen] = useState<boolean>(false);
  const [pendingProposalWarningOpen, setPendingProposalWarningOpen] = useState<boolean>(false);
  const pendingProposalActionRef = useRef<(() => void) | null>(null);
  const [copyLoading, setCopyLoading] = useState<boolean>(false);
  const [versionToCopy, setVersionToCopy] = useState<string>('');
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [fetchAllVersions, setFetchAllVersions] = useState<boolean>(false);

  const { documents, versions, currentStateUid, currentState, setCurrentState, setCurrentStateUid, setCurrentDocument, setCurrentVersion, setVersions, fetchDocumentVersions } = useTabStore();

  const { userFromApi, users, states, isLoading, fetchAllUsers, fetchStates, setIsLoading } = useGlobalStore();

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuVersionId, setMenuVersionId] = useState<string | null>(null);
  const [newVersionName, setNewVersionName] = useState<string>('');
  const [newValidFrom, setNewValidFrom] = useState<Date | null>(null);
  const [newValidTo, setNewValidTo] = useState<Date | null>(null);
  const [newAssignedTo, setNewAssignedTo] = useState<string>('');

  // Store original values to detect changes
  const [originalVersionName, setOriginalVersionName] = useState<string>('');
  const [originalValidFrom, setOriginalValidFrom] = useState<Date | null>(null);
  const [originalValidTo, setOriginalValidTo] = useState<Date | null>(null);
  const [originalAssignedTo, setOriginalAssignedTo] = useState<string>('');

  // Store original values to compare changes
  const [isInactiveDialogOpen, setIsInactiveDialogOpen] = useState(false);
  const [selectedVersionForInactive, setSelectedVersionForInactive] = useState<DocumentVersionModel | null>(null);
  // SDAI-2628: ONLY-ACTIVE-PUBLISHED-VERSION GUARD — commented out, no longer needed; restore alongside
  // the two trigger points and the "Cannot Set Inactive" dialog below if this decision is ever reversed.
  // const [cannotSetInactiveDialogOpen, setCannotSetInactiveDialogOpen] = useState(false);

  // Assignee History Dialog
  const [assigneeHistoryDialogOpen, setAssigneeHistoryDialogOpen] = useState(false);
  const [selectedAssigneeHistory, setSelectedAssigneeHistory] = useState<any[]>([]);

  // No need for manual scroll listeners - the dropdown manager handles everything

  // Check authentication first
  useEffect(() => {
    if (!userFromApi) {
      navigate('/login');
      return;
    }
  }, [userFromApi, navigate]);

  // Initialize data when component mounts or params change
  useEffect(() => {
    if (!documentId || !userFromApi) {
      setPageLoading(false);
      return;
    }
    if (users.length === 0) {
      fetchAllUsers();
    }

    const initializeData = async () => {
      try {
        setPageLoading(true);

        // Clear previous data
        setVersions([]);
        setCurrentVersion(null);

        // Set current document
        setCurrentDocument(documentId);

        // Find the document's state or use stateId from params
        let targetStateId = stateId;
        const currentDoc = documents.find((doc) => doc.uId === documentId);
        if (currentDoc?.stateUId) {
          targetStateId = currentDoc.stateUId;
        }

        // If we have a targetStateId, set it
        if (targetStateId) {
          setCurrentStateUid(targetStateId);
        }

        // Fetch states if not already loaded
        if (states.length === 0) {
          const roleForFetch = normalizeRoleToString(userFromApi.roleEntity ?? userFromApi.currentRole ?? userFromApi.role);
          await fetchStates(roleForFetch, userFromApi.uId);
        }

        // Fetch document versions
        if (targetStateId) {
          await fetchDocumentVersions(documentId, targetStateId);
        }
      } catch (error) {
        console.error('Error initializing data:', error);
        showSnackbar('Failed to load document versions', 'error');
      } finally {
        setPageLoading(false);
      }
    };

    initializeData();
  }, [documentId, stateId, userFromApi?.uId]); // Simplified dependencies

  // Set current state when versions are loaded
  useEffect(() => {
    if (versions.length > 0 && states.length > 0) {
      const versionStateUid = versions[0]?.stateUId;
      const state = states.find((state) => state.uId === versionStateUid);
      if (state && state.stateName !== currentState) {
        setCurrentState(state.stateName);
      }
    }
  }, [versions, states, currentState, setCurrentState]);

  const currentDocument = Array.isArray(documents) ? documents.find((doc) => doc.uId === documentId) : undefined;

  const findUserByAssignee = (assigneeValue?: string, assigneeName?: string) => {
    const normalizedValue = (assigneeValue || '').trim().toLowerCase();
    const normalizedName = (assigneeName || '').trim().toLowerCase();

    return (
      users.find((user) => {
        const userUId = (user.uId || '').toLowerCase();
        const userEmail = (user.email || '').toLowerCase();
        const userName = (user.name || '').toLowerCase();
        return (normalizedValue && (userUId === normalizedValue || userEmail === normalizedValue || userName === normalizedValue)) || (normalizedName && userName === normalizedName);
      }) || null
    );
  };

  const handleUpdateVersionDate = async (versionId: string) => {
    try {
      // Only send changed values, empty strings for unchanged fields
      const versionNameToSend = newVersionName !== originalVersionName ? newVersionName : '';
      const validFromToSend = newValidFrom?.getTime() !== originalValidFrom?.getTime() ? newValidFrom : '';
      const validToToSend = newValidTo?.getTime() !== originalValidTo?.getTime() ? newValidTo : '';
      const assignedToToSend = newAssignedTo !== originalAssignedTo ? newAssignedTo : '';

      await updateDocumentVersionDetails(currentStateUid || '', versionId || '', versionNameToSend, validFromToSend || '', validToToSend || '', assignedToToSend, userFromApi?.roleEntity?.roleShortForm ?? '');
      setEditingVersionId(null);

      // Clear original values after successful save
      setOriginalVersionName('');
      setOriginalValidFrom(null);
      setOriginalValidTo(null);
      setOriginalAssignedTo('');

      showSnackbar('Version updated!', 'success');
      await fetchDocumentVersions(documentId || '', currentStateUid || '');
    } catch (error) {
      showSnackbar('Failed to update version', 'error');
    }
  };

  const handleAssignToMyself = async (versionId: string, stateUId: string) => {
    try {
      setIsLoading(true);
      handleActionsMenuClose();
      setAnchorEl(null);
      await updateDocumentVersionDetails(stateUId, versionId, '', '', '', userFromApi?.email || '', userFromApi?.roleEntity?.roleShortForm ?? '');
      showSnackbar('Version assigned to myself successfully', 'success');
      await fetchDocumentVersions(documentId || '', currentStateUid || '');
    } catch (error) {
      showSnackbar('Failed to assign version to myself', 'error');
      await fetchDocumentVersions(documentId || '', currentStateUid || '');
      handleMenuClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleVersionSelect = (versionId: string, versionNumber: number) => {
    setCurrentVersion(versionNumber);
    navigate(`/versions/${versionId}/pages/${currentStateUid || stateId}`);
  };

  const guardPendingProposal = (proceed: () => void, onGated?: () => void) => {
    const stateData = states.find((state) => state.uId === currentStateUid);
    if (currentDocument?.pendingVersionUId && stateData?.versionMismatchDetectionEnabled) {
      onGated?.();
      pendingProposalActionRef.current = proceed;
      setPendingProposalWarningOpen(true);
      return;
    }
    proceed();
  };

  const handleCreateNewVersion = () => {
    guardPendingProposal(() => {
      fetchAllUsers();
      setVersionDialogOpen(true);
    });
  };

  const handleFormSubmit = async (formData: Record<string, any>) => {
    try {
      setLoading(true);
      const formDataToSend = new FormData();
      formDataToSend.append('blankdocument', formData.file);
      formDataToSend.append('actualdocument', formData.actualDocument);
      const metadata: AddPdfDocumentModel & {
        isCopy?: boolean;
        existingPdfDocumentVersionUId?: string;
        isActualDocumentversionPresent?: boolean;
      } = {
        DocumentName: currentDocument?.documentName ?? '',
        versionName: formData.version,
        reviewedBy: userFromApi?.name ?? '',
        reviewedByUId: userFromApi?.uId ?? '',
        assignedTo: formData.assignedTo,
        isDocumentVersionStretched: formData.isDocumentVersionStretched || false,
        assignedToUId: users.find((u) => u.name === formData.assignedTo)?.uId ?? '',
        stateUId: currentStateUid ?? '',
        classificationUId: documentId,
        validFrom: formatDateForApi(formData.validFrom, true) ?? '',
        validTo: formatDateForApi(formData.validTill || formData.validTo, false, true) ?? '',
        // Add copy-related fields if copying from existing version
        ...(formData.isCopy && {
          isCopy: formData.isCopy,
          existingPdfDocumentVersionUId: formData.existingPdfDocumentVersionUId,
          isActualDocumentversionPresent: formData.isActualDocumentversionPresent || false,
        }),
      };
      formDataToSend.append('versionData', JSON.stringify(metadata));
      const response = await addDocumentVersion(formDataToSend);
      if (response) {
        showSnackbar('Changes saved successfully', 'success');
        setIsLoading(false);
        setFormData({});
        setVersionDialogOpen(false);
        await fetchDocumentVersions(documentId || '', currentStateUid || '');
      } else {
        showSnackbar("Couldn't save changes. Please try again", 'error');
        setIsLoading(false);
        setFormData({});
        setVersionDialogOpen(false);
      }
    } catch (error) {
      console.error('Error uploading document:', error);
      showSnackbar("Couldn't save changes. Please try again", 'error');
      setIsLoading(false);
    }
  };

  const handleDeleteVersion = async (versionId: string) => {
    // if document is published or inactive disable the delete button
    if (selectedVersion?.status === 'Publish-To-Production' || selectedVersion?.isActive === false) {
      showSnackbar('Document is published or inactive. Cannot delete.', 'error');
      return;
    }
    try {
      setLoading(true);
      const response = await deleteDocumentVersionById(versionId, currentStateUid || stateId || '');
      if (response) {
        showSnackbar('Version deleted successfully', 'success');
        setLoading(false);
        await fetchDocumentVersions(documentId || '', currentStateUid || '');
      } else {
        showSnackbar("Couldn't delete version. Please try again", 'error');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error deleting version:', error);
      showSnackbar("Couldn't delete version. Please try again", 'error');
      setLoading(false);
    }
  };

  function toTitleCase(str: string) {
    return str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase());
  }

  const handleDeleteDialogClose = () => {
    setDeleteDialogOpen(false);
  };

  const handleDeleteConfirm = async (uId: string) => {
    try {
      setLoading(true);
      await handleDeleteVersion(uId);
      setDeleteDialogOpen(false);
      setLoading(false);
    } catch (error) {
      console.error('Error deleting version:', error);
      showSnackbar("Couldn't delete version. Please try again", 'error');
      setLoading(false);
    }
  };

  // Actions dropdown handlers
  const handleActionsMenuOpen = (event: React.MouseEvent<HTMLElement>, version: DocumentVersionModel) => {
    event.stopPropagation();
    setActionsMenuAnchor(event.currentTarget);
    setSelectedVersion(version);
  };

  const handleActionsMenuClose = () => {
    setActionsMenuAnchor(null);
    setSelectedVersion(null);
  };

  const handleEditDocument = () => {
    if ((selectedVersion && selectedVersion.status === 'Publish-To-Production') || selectedVersion?.status === 'Inactive') {
      setVersionToCopy(selectedVersion.uId);
      setCopyVersionDialogOpen(true);
      setActionsMenuAnchor(null);
      return;
    }
    if (selectedVersion) {
      setEditingVersionId(selectedVersion.uId);

      // Set current values for editing
      const versionName = selectedVersion.versionName || '';
      const validFrom = selectedVersion.validFrom ? new Date(selectedVersion.validFrom) : null;
      const validTo = selectedVersion.validTo ? new Date(selectedVersion.validTo) : null;
      const assignedTo = selectedVersion.assignedTo || selectedVersion.assignedToName || '';

      setNewVersionName(versionName);
      setNewValidFrom(validFrom);
      setNewValidTo(validTo);
      setNewAssignedTo(assignedTo);

      // Store original values to detect changes later
      setOriginalVersionName(versionName);
      setOriginalValidFrom(validFrom);
      setOriginalValidTo(validTo);
      setOriginalAssignedTo(assignedTo);
    }
    handleActionsMenuClose();
  };

  const handleViewDetails = () => {
    if (selectedVersion) {
      setVersionForDetails(selectedVersion);
      setViewDetailsOpen(true);
    }
    handleActionsMenuClose();
  };

  const handleRunTestValidation = () => {
    //`/test-editor/${versionId}/${stateId}`
    if (selectedVersion) {
      navigate(`/test-editor/${selectedVersion.uId}/${currentStateUid}`);
    }
    handleActionsMenuClose();
  };

  const handleDeleteVersionFromActions = () => {
    if (selectedVersion) {
      setVersionToDelete(selectedVersion.uId);
      setDeleteDialogOpen(true);
    }
    handleActionsMenuClose();
  };

  const handleCreateCopyFromActions = () => {
    if (selectedVersion) {
      handleCreateCopy(selectedVersion.uId);
    }
    handleActionsMenuClose();
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, versionId: string) => {
    event.stopPropagation();
    // Toggle menu if clicking the same button
    if (menuVersionId === versionId && anchorEl) {
      handleMenuClose();
    } else {
      setAnchorEl(event.currentTarget);
      setMenuVersionId(versionId);
    }
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuVersionId(null);
  };

  const handleActivationChange = async (versionId: string, isActive: boolean, versionStatus: string) => {
    // Only allow activation change when status is "Publish-To-Production"
    if (versionStatus !== 'Publish-To-Production') {
      showSnackbar('The Active/Inactive state can only be changed for documents in Published status.', 'error');
      handleMenuClose();
      return;
    }

    // SDAI-2628: ONLY-ACTIVE-PUBLISHED-VERSION GUARD — commented out; restore alongside the menu-item
    // check below and the "Cannot Set Inactive" dialog if this decision is ever reversed.
    // if (!isActive) {
    //   const activePublishedVersions = versions.filter((v) => (v.status === 'Publish-To-Production' || v.status === 'Ready-For-Production') && v.isActive === true);
    //
    //   if (activePublishedVersions.length === 1 && activePublishedVersions[0].uId === versionId) {
    //     setCannotSetInactiveDialogOpen(true);
    //     handleMenuClose();
    //     setIsInactiveDialogOpen(false);
    //     return;
    //   }
    // }

    try {
      await updateDocumentVersionActivation(versionId, currentStateUid || '', isActive);
      showSnackbar(`Version marked as ${isActive ? 'Active' : 'Inactive'}`, 'success');
      await fetchDocumentVersions(documentId || '', currentStateUid || '');
      setIsInactiveDialogOpen(false);
    } catch (error) {
      showSnackbar('Failed to update activation status', 'error');
    }
    handleMenuClose();
  };

  // New handler for document stretch toggle
  const handleDocumentStretchToggle = async (versionId: string, newStretchState: boolean) => {
    try {
      await updateDocumentVersionActivation(versionId, currentStateUid || '', undefined, newStretchState);
      showSnackbar(`Document stretch ${newStretchState ? 'enabled' : 'disabled'}`, 'success');
      await fetchDocumentVersions(documentId || '', currentStateUid || '');
    } catch (error) {
      showSnackbar('Failed to update document stretch', 'error');
    }
    handleMenuClose();
  };

  // New handler for few shot toggle
  const handleFewShotToggle = async (versionId: string, newFewShotState: boolean) => {
    try {
      await markVersionFewShotStatus(versionId || '', currentStateUid || '', newFewShotState);
      showSnackbar(`Few shot ${newFewShotState ? 'enabled' : 'disabled'}`, 'success');
      await fetchDocumentVersions(documentId || '', currentStateUid || '');
    } catch (error) {
      showSnackbar('Failed to update few shot status', 'error');
    }
    handleMenuClose();
  };

  const handleCreateCopy = (versionUIdToCopy?: string) => {
    const targetVersionUId = versionUIdToCopy ?? versionToCopy;

    const proceed = async () => {
      try {
        const response = await copyPdfDocumentVersion(targetVersionUId || '', currentStateUid || '');
        if (response) {
          setCopyVersionDialogOpen(false);
          setCopyLoading(true);

          // Show spinner with background blur for 5 seconds before navigating
          setTimeout(async () => {
            setCopyLoading(false);
            showSnackbar('Document copied successfully!', 'success');
            // Navigate after spinner is hidden
            await fetchDocumentVersions(documentId || '', currentStateUid || '');
          }, 5000);
        } else {
          setCopyVersionDialogOpen(false);
        }
      } catch (error) {
        console.error('Error copying document:', error);
        setCopyVersionDialogOpen(false);
      }
    };

    guardPendingProposal(proceed, () => setCopyVersionDialogOpen(false));
  };

  // Early returns with better conditions
  if (!userFromApi) {
    return null;
  }

  if (pageLoading || isLoading) {
    return <LoadingPageDocuments />;
  }

  if (!documentId) {
    return (
      <Wrapper>
        <Box p={4} textAlign="center">
          <Typography color="error">Document ID not found. Please check the URL and try again.</Typography>
        </Box>
      </Wrapper>
    );
  }

  const sortedVersions = [...versions]
    .sort((a, b) => b.versionNumber - a.versionNumber)
    .sort((a, b) => {
      if (a.isActive !== b.isActive) {
        return a.isActive ? -1 : 1;
      }
      return 0;
    });
  const paginatedVersions = fetchAllVersions ? sortedVersions : sortedVersions.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

  const handleVersionsPageSizeChange = (size: number | 'All') => {
    if (size === 'All') {
      setFetchAllVersions(true);
    } else {
      setFetchAllVersions(false);
      setPageSize(size);
      setPageNumber(1);
    }
  };

  return (
    <Wrapper>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" gap={2} m={3} flexDirection={isMobile ? 'column' : 'row'}>
        <Box sx={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
          <Typography variant={isMobile ? 'h6' : 'h5'} style={{ color: 'var(--common-black)' }} fontWeight={600} textAlign={isMobile ? 'center' : 'left'}>
            {`${toTitleCase(currentDocument?.documentName || versions[0]?.DocumentName || '')} - Versions`}
          </Typography>
          <Typography variant="body2" color="text.secondary" textAlign={isMobile ? 'center' : 'left'} sx={{ mt: 0.5 }}>
            Click on a version to view the document.
          </Typography>
        </Box>
        <Button
          variant="contained"
          onClick={handleCreateNewVersion}
          startIcon={<Add />}
          size={isCompact ? 'small' : 'medium'}
          sx={{
            fontSize: isCompact ? '0.8rem' : undefined,
            minWidth: isMobile ? '200px' : 'auto',
            flexShrink: 0,
          }}
        >
          Create New Version
        </Button>
      </Box>

      {/* Versions Table */}
      <Paper
        elevation={2}
        sx={{
          borderRadius: 2,
          overflow: 'hidden',
          margin: 3,
          '& .MuiTableCell-root': {
            padding: isCompact ? '4px 8px' : '8px 16px',
            fontSize: isCompact ? '0.8rem' : '0.875rem',
          },
        }}
      >
        {versions.length > 0 ? (
          <TableContainer
            sx={{ maxHeight: 'calc(100vh - 320px)', overflowY: 'auto', overflowX: 'auto' }}
            onScroll={() => {
              if (menuVersionId) {
                handleMenuClose();
              }
            }}
          >
            <Table stickyHeader sx={{ tableLayout: 'fixed', width: '100%', minWidth: isCompact ? '1050px' : '1250px' }}>
              <TableHead>
                <TableRow>
                  <TableCell
                    sx={{
                      width: isCompact ? '8%' : '9%',
                      fontSize: isCompact ? '0.75rem' : '0.875rem',
                      fontWeight: 600,
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'var(--grey-100)',
                      zIndex: 1,
                    }}
                  >
                    Version ID
                  </TableCell>
                  <TableCell
                    sx={{
                      width: '13%',
                      fontSize: isCompact ? '0.75rem' : '0.875rem',
                      fontWeight: 600,
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'var(--grey-100)',
                      zIndex: 1,
                    }}
                  >
                    Version Name
                  </TableCell>
                  <TableCell
                    sx={{
                      width: isCompact ? '6%' : '7%',
                      fontSize: isCompact ? '0.75rem' : '0.875rem',
                      fontWeight: 600,
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'var(--grey-100)',
                      zIndex: 1,
                    }}
                  >
                    Total Pages
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      width: '11%',
                      fontSize: isCompact ? '0.75rem' : '0.875rem',
                      fontWeight: 600,
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'var(--grey-100)',
                      zIndex: 1,
                    }}
                  >
                    Status
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      width: '12%',
                      fontSize: isCompact ? '0.75rem' : '0.875rem',
                      fontWeight: 600,
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'var(--grey-100)',
                      zIndex: 1,
                    }}
                  >
                    Validity
                  </TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      width: '11%',
                      fontSize: isCompact ? '0.75rem' : '0.875rem',
                      fontWeight: 600,
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'var(--grey-100)',
                      zIndex: 1,
                    }}
                  >
                    Actual Sample Uploaded
                  </TableCell>
                  <TableCell
                    sx={{
                      width: isCompact ? '12%' : '11%',
                      fontSize: isCompact ? '0.75rem' : '0.875rem',
                      fontWeight: 600,
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'var(--grey-100)',
                      zIndex: 1,
                    }}
                  >
                    Document Training Assigned To
                  </TableCell>
                  {!editingVersionId && (
                    <TableCell
                      sx={{
                        width: '10%',
                        fontSize: isCompact ? '0.75rem' : '0.875rem',
                        fontWeight: 600,
                        position: 'sticky',
                        top: 0,
                        backgroundColor: 'var(--grey-100)',
                        zIndex: 1,
                      }}
                    >
                      Last Updated By
                    </TableCell>
                  )}
                  {!editingVersionId && (
                    <TableCell
                      sx={{
                        width: '10%',
                        fontSize: isCompact ? '0.75rem' : '0.875rem',
                        fontWeight: 600,
                        position: 'sticky',
                        top: 0,
                        backgroundColor: 'var(--grey-100)',
                        zIndex: 1,
                      }}
                    >
                      Last Updated On
                    </TableCell>
                  )}
                  <TableCell
                    align="center"
                    sx={{
                      width: isCompact ? '7%' : '6%',
                      fontSize: isCompact ? '0.75rem' : '0.875rem',
                      fontWeight: 600,
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'var(--grey-100)',
                      zIndex: 1,
                    }}
                  >
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedVersions.map((version: DocumentVersionModel) => {
                    try {
                      return (
                        <Tooltip
                          title={version.isActive === false && version.status === 'Publish-To-Production' ? 'This Version is marked as INACTIVE but waiting for Sync to DOC AI' : ''}
                          placement="top-start"
                          arrow
                          disableHoverListener={!(version.isActive === false && version.status === 'Publish-To-Production')}
                          slotProps={{
                            tooltip: {
                              sx: {
                                fontSize: '1rem', // Increase text size
                                padding: '10px 14px',
                              },
                            },
                            popper: {
                              sx: { maxWidth: 360, textAlign: 'left' },
                            },
                          }}
                        >
                          <TableRow
                            key={version.uId}
                            hover={!(version.isActive === false && version.status === 'Publish-To-Production')}
                            sx={(theme) => ({
                              cursor: editingVersionId === version.uId ? 'default' : 'pointer',
                              height: isCompact ? '56px' : '64px', // Increased row height
                              '& .MuiTableCell-root': {
                                paddingY: isCompact ? '12px' : '16px', // Increased vertical padding
                              },

                              backgroundColor: version.isActive === false && version.status === 'Publish-To-Production' ? theme.palette.grey[400] : 'inherit',
                              ...(version.isActive === false &&
                                version.status === 'Publish-To-Production' && {
                                  '&:hover': {
                                    backgroundColor: `${theme.palette.grey[400]} !important`,
                                  },
                                  '&:hover .MuiTableCell-root': {
                                    backgroundColor: `${theme.palette.grey[400]} !important`,
                                  },
                                }),
                            })}
                            onClick={(e) => {
                              // Don't navigate if menu is open or if clicking on interactive elements
                              if (editingVersionId === version.uId || menuVersionId === version.uId) {
                                return;
                              }
                              // Check if click target is within a button, menu, or other interactive element
                              const target = e.target as HTMLElement;
                              if (target.closest('button') || target.closest('[role="menuitem"]') || target.closest('.MuiMenu-root')) {
                                return;
                              }
                              handleVersionSelect(version.uId, version.versionNumber);
                            }}
                          >
                            <TableCell
                              sx={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                verticalAlign: 'middle', // Better vertical alignment
                              }}
                            >
                              <Box display="flex" alignItems="center">
                                <IconButton
                                  size="small"
                                  sx={{ padding: isCompact ? '4px' : '6px' }} // Slightly increased padding
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMenuOpen(e, version.uId);
                                  }}
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                  }}
                                >
                                  {version.isActive ? <TaskAltIcon sx={{ color: 'green', fontSize: isCompact ? '1rem' : '1.25rem' }} /> : <Cancel sx={{ color: 'red', fontSize: isCompact ? '1rem' : '1.25rem' }} />}
                                </IconButton>
                                <Menu
                                  anchorEl={anchorEl}
                                  open={menuVersionId === version.uId}
                                  onClose={(_e, reason) => {
                                    // Close menu on outside click or escape
                                    if (reason === 'backdropClick' || reason === 'escapeKeyDown') {
                                      handleMenuClose();
                                    }
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMenuClose();
                                  }}
                                  anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                                  transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                                  disablePortal={false}
                                  disableScrollLock={true}
                                  slotProps={{
                                    paper: {
                                      sx: {
                                        maxHeight: '400px',
                                        minWidth: '200px',
                                        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                                      },
                                      onClick: (e: React.MouseEvent) => {
                                        e.stopPropagation();
                                      },
                                    },
                                    backdrop: {
                                      onClick: (e: React.MouseEvent) => {
                                        e.stopPropagation();
                                        handleMenuClose();
                                      },
                                    },
                                  }}
                                  PopoverClasses={{
                                    root: 'prevent-menu-scroll',
                                  }}
                                  sx={{
                                    '& .MuiMenu-paper': {
                                      position: 'absolute',
                                      zIndex: 1500,
                                    },
                                  }}
                                  onScroll={() => handleMenuClose()}
                                >
                                  {(() => {
                                    const isPublished = version.status === 'Publish-To-Production';
                                    return (
                                      <>
                                        <Tooltip title={!isPublished ? 'The Active/Inactive state can only be changed for documents in Published status.' : ''} placement="top-start" arrow disableHoverListener={isPublished} slotProps={{ popper: { sx: { maxWidth: 320, textAlign: 'left' } } }}>
                                          <span>
                                            <MenuItem
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleActivationChange(version.uId, true, version.status);
                                              }}
                                              selected={!!version.isActive}
                                              disabled={!isPublished}
                                              sx={{
                                                fontSize: isCompact ? '0.8rem' : '0.875rem',
                                                opacity: !isPublished ? 0.5 : 1,
                                                cursor: !isPublished ? 'not-allowed' : 'pointer',
                                                zIndex: 1500,
                                              }}
                                            >
                                              <TaskAltIcon sx={{ color: 'green', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} /> Active
                                            </MenuItem>
                                          </span>
                                        </Tooltip>
                                        <Tooltip title={!isPublished ? 'The Active/Inactive state can only be changed for documents in Published status.' : ''} placement="top-start" arrow disableHoverListener={isPublished} slotProps={{ popper: { sx: { maxWidth: 320, textAlign: 'left' } } }}>
                                          <span>
                                            <MenuItem
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                // SDAI-2628: ONLY-ACTIVE-PUBLISHED-VERSION GUARD — commented out; restore alongside
                                                // handleActivationChange's check and the "Cannot Set Inactive" dialog if this decision
                                                // is ever reversed.
                                                // const activePublishedVersions = versions.filter((v) => (v.status === 'Publish-To-Production' || v.status === 'Ready-For-Production') && v.isActive === true);
                                                //
                                                // if (activePublishedVersions.length === 1 && activePublishedVersions[0].uId === version.uId) {
                                                //   setCannotSetInactiveDialogOpen(true);
                                                //   handleMenuClose();
                                                //   return;
                                                // }
                                                setIsInactiveDialogOpen(true);
                                                setSelectedVersionForInactive(version as DocumentVersionModel);
                                              }}
                                              selected={!version.isActive}
                                              disabled={!isPublished}
                                              sx={{
                                                fontSize: isCompact ? '0.8rem' : '0.875rem',
                                                opacity: !isPublished ? 0.5 : 1,
                                                cursor: !isPublished ? 'not-allowed' : 'pointer',
                                              }}
                                            >
                                              <Cancel sx={{ color: 'red', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} /> Inactive
                                            </MenuItem>
                                          </span>
                                        </Tooltip>
                                      </>
                                    );
                                  })()}
                                  {version.status !== 'Publish-To-Production' && version.status !== 'Inactive' && (
                                    <>
                                      <MenuItem
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDocumentStretchToggle(version.uId, !version.isDocumentVersionStretched);
                                        }}
                                        sx={{ fontSize: isCompact ? '0.8rem' : '0.875rem' }}
                                      >
                                        {version.isDocumentVersionStretched === true ? (
                                          <>
                                            <ToggleOnIcon sx={{ color: 'blue', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                            Document is Stretched
                                          </>
                                        ) : (
                                          <>
                                            <ToggleOffIcon sx={{ color: 'grey', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                            Document is Not Stretched
                                          </>
                                        )}
                                      </MenuItem>
                                      <MenuItem
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleFewShotToggle(version.uId, !version.usedinFewShot);
                                        }}
                                        sx={{ fontSize: isCompact ? '0.8rem' : '0.875rem' }}
                                      >
                                        {version.usedinFewShot === true ? (
                                          <>
                                            <ToggleOnOutlinedIcon sx={{ color: 'blue', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                            Disable Few Shot
                                          </>
                                        ) : (
                                          <>
                                            <ToggleOffOutlinedIcon sx={{ color: 'grey', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                            Enable Few Shot
                                          </>
                                        )}
                                      </MenuItem>
                                    </>
                                  )}
                                </Menu>
                                <Tooltip title={version.versionNumber ?? '-'} placement="top-start" arrow disableInteractive>
                                  <Typography noWrap fontWeight={500} color="text.primary" fontSize={isCompact ? '0.8rem' : '0.875rem'}>
                                    {version.versionNumber ?? '-'}
                                  </Typography>
                                </Tooltip>
                              </Box>
                            </TableCell>
                            <TableCell sx={{ verticalAlign: 'middle' }}>
                              {editingVersionId === version.uId ? (
                                <TextField
                                  value={newVersionName}
                                  onChange={(e) => {
                                    setNewVersionName(e.target.value);
                                  }}
                                />
                              ) : (
                                <Tooltip title={version.versionName || '-'} placement="top-start" arrow disableInteractive slotProps={{ popper: { sx: { maxWidth: 360, textAlign: 'left' } } }}>
                                  <Typography noWrap fontSize={isCompact ? '0.8rem' : '0.95rem'} sx={{ textAlign: version.versionName ? 'left' : 'center' }}>
                                    {version.versionName || '-'}
                                  </Typography>
                                </Tooltip>
                              )}
                            </TableCell>
                            <TableCell
                              sx={{
                                fontSize: isCompact ? '0.8rem' : '0.875rem',
                                verticalAlign: 'middle',
                                textAlign: version.totalPages == null ? 'center' : 'left',
                              }}
                            >
                              {version.totalPages ?? '-'}
                            </TableCell>
                            <TableCell
                              align="center"
                              sx={{ verticalAlign: 'middle' }}
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                            >
                              <StatusBadge status={version.status} isActive={version.isActive === true ? true : false} esclatedBy={version.esclatedBy} esclatedOn={version.esclatedOn} esclationComment={version.esclationComment} syncedOn={version.syncedOn} JiraEscationCardLink={version.JiraEscationCardLink} variant={isCompact ? 'compact' : 'default'} />
                            </TableCell>
                            <TableCell
                              sx={{
                                fontSize: isCompact ? '0.8rem' : '0.875rem',
                                verticalAlign: 'middle',
                              }}
                            >
                              {editingVersionId === version.uId ? (
                                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                                    <DatePicker
                                      value={newValidFrom}
                                      onChange={(date) => {
                                        setNewValidFrom(date as Date | null);
                                      }}
                                      slotProps={{
                                        textField: {
                                          sx: { width: '48%' },
                                        },
                                      }}
                                    />
                                  </LocalizationProvider>
                                  <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>-</Typography>
                                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                                    <DatePicker
                                      value={newValidTo}
                                      onChange={(date) => {
                                        setNewValidTo(date as Date | null);
                                      }}
                                      slotProps={{
                                        textField: {
                                          sx: { width: '48%' },
                                        },
                                      }}
                                    />
                                  </LocalizationProvider>
                                </Box>
                              ) : (
                                (() => {
                                  const validFromText = version.validFrom ? format(new Date(version.validFrom), isCompact ? 'MMM d, yy' : 'MMM d, yyyy') : 'N/A';
                                  const validToText = version.validTo ? format(new Date(version.validTo), isCompact ? 'MMM d, yy' : 'MMM d, yyyy') : 'N/A';
                                  const validityText = `${validFromText} - ${validToText}`;
                                  return (
                                    <Tooltip title={validityText} placement="top-start" arrow disableInteractive slotProps={{ popper: { sx: { maxWidth: 360, textAlign: 'left' } } }}>
                                      <Typography noWrap fontSize={isCompact ? '0.8rem' : '0.95rem'}>
                                        {validityText}
                                      </Typography>
                                    </Tooltip>
                                  );
                                })()
                              )}
                            </TableCell>
                            <TableCell align="center" sx={{ verticalAlign: 'middle' }}>
                              <Tooltip title={version.isActualDocumentversionPresent === true ? 'Actual Document Present' : 'Actual Document Not Present'} placement="top" arrow slotProps={{ popper: { sx: { maxWidth: 280, textAlign: 'center' } } }}>
                                <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                  {version.isActualDocumentversionPresent === true ? (
                                    <Check
                                      sx={{
                                        color: 'var(--success-main)',
                                        fontSize: isCompact ? '1.5rem' : '1.75rem',
                                      }}
                                    />
                                  ) : (
                                    <CloseRounded
                                      sx={{
                                        color: 'var(--error-main)',
                                        fontSize: isCompact ? '1rem' : '1.25rem',
                                      }}
                                    />
                                  )}
                                </Box>
                              </Tooltip>
                            </TableCell>
                            <TableCell sx={{ verticalAlign: 'middle' }}>
                              {editingVersionId === version.uId ? (
                                <Autocomplete
                                  options={users}
                                  getOptionLabel={(option) => option?.name || option?.email || ''}
                                  value={findUserByAssignee(newAssignedTo || version.assignedTo, version.assignedToName)}
                                  isOptionEqualToValue={(option, value) => option.uId === value.uId}
                                  onChange={(_e, value) => {
                                    setNewAssignedTo(value?.email || value?.uId || value?.name || '');
                                  }}
                                  renderInput={(params) => <TextField {...params} />}
                                />
                              ) : (
                                <Tooltip title={version.assignedToName || '-'} placement="top-start" arrow disableInteractive slotProps={{ popper: { sx: { maxWidth: 320, textAlign: 'left' } } }}>
                                  <Typography noWrap fontSize={isCompact ? '0.8rem' : '0.95rem'} sx={{ textAlign: version.assignedToName ? 'left' : 'center' }}>
                                    {version.assignedToName || '-'}
                                  </Typography>
                                </Tooltip>
                              )}
                            </TableCell>
                            {!editingVersionId &&
                              (() => {
                                const val = version.updatedByName;
                                let displayName = '-';

                                if (val) {
                                  if (typeof val === 'string' && val.includes('@')) {
                                    // If it's an email, convert to name
                                    const namePart = val.split('@')[0]; // take before @
                                    displayName = namePart
                                      .split(/[._]/) // split on . or _
                                      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                                      .join(' '); //John Satya
                                  } else {
                                    displayName = val;
                                  }
                                }

                                const nameWords = displayName.split(' ').filter(Boolean);
                                const [firstLine, ...restWords] = nameWords;
                                const secondLine = restWords.join(' ');

                                return (
                                  <TableCell sx={{ fontSize: isCompact ? '0.8rem' : '0.95rem' }}>
                                    <Tooltip title={displayName} placement="top-start" arrow slotProps={{ popper: { sx: { maxWidth: 320, textAlign: 'left' } } }}>
                                      {secondLine ? (
                                        <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                          <Typography noWrap sx={{ fontSize: 'inherit' }}>
                                            {firstLine}
                                          </Typography>
                                          <Typography noWrap sx={{ fontSize: 'inherit' }}>
                                            {secondLine}
                                          </Typography>
                                        </Box>
                                      ) : (
                                        <Typography noWrap sx={{ fontSize: 'inherit', textAlign: displayName === '-' ? 'center' : 'left' }}>
                                          {displayName}
                                        </Typography>
                                      )}
                                    </Tooltip>
                                  </TableCell>
                                );
                              })()}
                            {!editingVersionId && (
                              <TableCell sx={{ verticalAlign: 'middle' }}>
                                {(() => {
                                  if (!version.updatedOn) {
                                    return (
                                      <Typography noWrap fontSize={isCompact ? '0.8rem' : '0.95rem'}>
                                        N/A
                                      </Typography>
                                    );
                                  }

                                  const updatedOnDate = new Date(version.updatedOn);
                                  const dateText = updatedOnDate.toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                  });
                                  const timeText = updatedOnDate.toLocaleTimeString('en-US', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true,
                                  });

                                  return (
                                    <Tooltip title={`${dateText} ${timeText}`} placement="top-start" arrow disableInteractive>
                                      <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                        <Typography noWrap fontSize={isCompact ? '0.8rem' : '0.95rem'}>
                                          {dateText}
                                        </Typography>
                                        <Typography noWrap fontSize={isCompact ? '0.8rem' : '0.95rem'} color="text.secondary">
                                          {timeText}
                                        </Typography>
                                      </Box>
                                    </Tooltip>
                                  );
                                })()}
                              </TableCell>
                            )}
                            <TableCell
                              align="center"
                              sx={{
                                padding: isCompact ? '8px' : '12px', // Increased padding
                                verticalAlign: 'middle',
                              }}
                            >
                              <Box
                                sx={{
                                  display: 'flex',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  gap: 0.5,
                                }}
                              >
                                <Box display="flex" gap={0.5}>
                                  {editingVersionId === version.uId ? (
                                    <>
                                      <Tooltip title="Save" placement="top-end" arrow slotProps={{ popper: { sx: { maxWidth: 280, textAlign: 'left' } } }}>
                                        <span>
                                          <IconButton
                                            size="small"
                                            sx={{ fontSize: '' }}
                                            onClick={() => {
                                              handleUpdateVersionDate(version.uId);
                                            }}
                                          >
                                            <Save fontSize="small" color="primary" />
                                          </IconButton>
                                        </span>
                                      </Tooltip>
                                      <Button
                                        size="small"
                                        sx={{ fontSize: '' }}
                                        onClick={() => {
                                          setEditingVersionId(null);
                                          // Clear original values on cancel
                                          setOriginalVersionName('');
                                          setOriginalValidFrom(null);
                                          setOriginalValidTo(null);
                                          setOriginalAssignedTo('');
                                        }}
                                      >
                                        Cancel
                                      </Button>
                                    </>
                                  ) : (
                                    <IconButton size="small" onClick={(e) => handleActionsMenuOpen(e, version)} sx={{ padding: isCompact ? '4px' : '6px' }}>
                                      <MoreVert fontSize="small" />
                                    </IconButton>
                                  )}

                                  <Menu
                                    anchorEl={actionsMenuAnchor}
                                    open={Boolean(actionsMenuAnchor) && selectedVersion?.uId === version.uId}
                                    onClose={handleActionsMenuClose}
                                    anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                                    transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                                    disablePortal={false}
                                    disableScrollLock={true}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                    }}
                                    slotProps={{
                                      paper: {
                                        sx: {
                                          maxHeight: '400px',
                                          minWidth: '200px',
                                          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                                        },
                                      },
                                    }}
                                  >
                                    {(version.status === 'Publish-To-Production' || version.status === 'Inactive') && (
                                      <MenuItem
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleCreateCopyFromActions();
                                        }}
                                        sx={{ fontSize: isCompact ? '0.8rem' : '0.875rem' }}
                                      >
                                        <ContentCopy sx={{ color: 'primary', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                        Copy Version
                                      </MenuItem>
                                    )}
                                    <MenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleEditDocument();
                                      }}
                                      sx={{ fontSize: isCompact ? '0.8rem' : '0.875rem' }}
                                    >
                                      <Edit sx={{ color: 'primary', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                      Edit Document
                                    </MenuItem>
                                    <MenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAssignToMyself(version.uId, currentStateUid || '');
                                      }}
                                      sx={{ fontSize: isCompact ? '0.8rem' : '0.875rem' }}
                                    >
                                      <Person sx={{ color: 'primary', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                      Assign To MySelf
                                    </MenuItem>
                                    <MenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedAssigneeHistory(version.assigneeHistory || []);
                                        setAssigneeHistoryDialogOpen(true);
                                        handleActionsMenuClose();
                                      }}
                                      sx={{ fontSize: isCompact ? '0.8rem' : '0.875rem' }}
                                    >
                                      <History sx={{ color: 'primary', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                      Assignee History
                                    </MenuItem>
                                    <MenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleRunTestValidation();
                                      }}
                                      sx={{ fontSize: isCompact ? '0.8rem' : '0.875rem' }}
                                    >
                                      <PlayArrow sx={{ color: 'primary', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                      Run Test Validation
                                    </MenuItem>
                                    <MenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleViewDetails();
                                      }}
                                      sx={{ fontSize: isCompact ? '0.8rem' : '0.875rem' }}
                                    >
                                      <Visibility sx={{ color: 'primary', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                      View Details
                                    </MenuItem>
                                    <Tooltip title={selectedVersion?.status === 'Publish-To-Production' || selectedVersion?.isActive === false ? 'Published and Inactive documents cannot be deleted. Please make a copy to edit.' : ''} placement="top-end" arrow disableHoverListener={!(selectedVersion?.status === 'Publish-To-Production' || selectedVersion?.isActive === false)} slotProps={{ popper: { sx: { maxWidth: 340, textAlign: 'left' } } }}>
                                      <span>
                                        <MenuItem
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteVersionFromActions();
                                          }}
                                          sx={{
                                            fontSize: isCompact ? '0.8rem' : '0.875rem',
                                            color: 'error.main',
                                            cursor: selectedVersion?.status === 'Publish-To-Production' || selectedVersion?.isActive === false ? 'not-allowed' : 'pointer',
                                          }}
                                          disabled={selectedVersion?.status === 'Publish-To-Production' || selectedVersion?.isActive === false}
                                        >
                                          <Delete sx={{ color: 'error', mr: 1, fontSize: isCompact ? '1rem' : '1.25rem' }} />
                                          Delete Version
                                        </MenuItem>
                                      </span>
                                    </Tooltip>
                                  </Menu>
                                </Box>
                              </Box>
                            </TableCell>
                          </TableRow>
                        </Tooltip>
                      );
                    } catch (err) {
                      console.error('Error rendering version row:', version, err);
                      return null;
                    }
                  })}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Box p={isCompact ? 2 : 4} textAlign="center">
            <Typography color="text.secondary" fontSize={isCompact ? '0.9rem' : '1rem'}>
              No versions found for this document. Click 'Create New Version' to add one.
            </Typography>
          </Box>
        )}
      </Paper>

      {sortedVersions.length > 0 && (
        <Box sx={{ mx: 3, mb: 3, mt: -1 }}>
          <PaginationComponent pageNumber={pageNumber} pageSize={pageSize} totalDocuments={sortedVersions.length} allowFetchAll={true} fetchAll={fetchAllVersions} onPageChange={setPageNumber} onPageSizeChange={handleVersionsPageSizeChange} name="versions" />
        </Box>
      )}

      <DocumentCreationDialog
        open={versionDialogOpen}
        title="Add New Document Version"
        onClose={() => setVersionDialogOpen(false)}
        onSubmit={handleFormSubmit}
        loading={loading}
        formData={formData}
        isDocumentList={false}
        users={
          users?.map((user) => ({
            uId: user.uId,
            name: user.name,
            role: normalizeRoleToString(user.currentRole ?? user.role ?? user.roleEntities),
          })) || []
        }
        pdfDocumentTypeUId={documentId}
        stateUId={currentStateUid || stateId}
      />

      <DeleteDialog open={deleteDialogOpen} onClose={handleDeleteDialogClose} onConfirm={() => handleDeleteConfirm(versionTodelete || '')} title="Confirm Delete" description="Are you sure you want to delete this version? This action cannot be undone." />

      <DeleteDialog
        open={isInactiveDialogOpen}
        onClose={() => setIsInactiveDialogOpen(false)}
        onConfirm={() => {
          if (selectedVersionForInactive) {
            handleActivationChange(selectedVersionForInactive.uId, false, selectedVersionForInactive.status);
          }
        }}
        title="Publish Document Version State -Acknowledgement"
        description="By acknowledging, the developers will be instructed to Publish this document state, Active/Inactive, to the Production environment."
        confirmButtonText="Confirm"
      />

      {/* View Details Dialog */}
      <Dialog open={viewDetailsOpen} onClose={() => setViewDetailsOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle
          sx={{
            fontWeight: 600,
            fontSize: '1.2rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: `linear-gradient(135deg, var(--primary-dark) 0%, var(--info-light) 100%)`,
            color: 'white',
            marginBottom: 2,
          }}
        >
          Version Details
        </DialogTitle>
        <Box paddingX={3} paddingY={2} gap={2} display="flex" flexDirection="column">
          <Box display="flex" flexDirection="column" gap={1}>
            <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
              Version ID
            </Typography>
            <Typography variant="body1" sx={{ padding: 1, backgroundColor: 'grey.100', borderRadius: 1 }}>
              {versionForDetails?.versionNumber || 'N/A'}
            </Typography>
          </Box>

          <Box display="flex" flexDirection="column" gap={1}>
            <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
              Version Name
            </Typography>
            <Typography variant="body1" sx={{ padding: 1, backgroundColor: 'grey.100', borderRadius: 1 }}>
              {versionForDetails?.versionName || 'N/A'}
            </Typography>
          </Box>

          <Box display="flex" flexDirection="column" gap={1}>
            <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
              Status
            </Typography>
            <Box sx={{ padding: 1, backgroundColor: 'grey.100', borderRadius: 1 }}>
              <Typography variant="body1">{versionForDetails?.status || 'N/A'}</Typography>
              {versionForDetails?.status === 'Publish-To-Production' && versionForDetails?.syncedOn && (
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.875rem', mt: 0.5 }}>
                  On : {format(new Date(versionForDetails.syncedOn), 'MMM d, yyyy')}
                </Typography>
              )}
            </Box>
          </Box>

          <Box display="flex" flexDirection="column" justifyContent={'center'} gap={1}>
            <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
              Validity
            </Typography>
            <Typography variant="body1" sx={{ display: 'flex', alignItems: 'center', padding: 1, backgroundColor: 'grey.100', borderRadius: 1 }}>
              {versionForDetails?.validFrom ? format(new Date(versionForDetails.validFrom), 'MMM d, yyyy') : 'N/A'} - {versionForDetails?.validTo ? format(new Date(versionForDetails.validTo), 'MMM d, yyyy') : 'N/A'}
            </Typography>
          </Box>

          <Box display="flex" flexDirection="column" gap={1}>
            <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
              Document Training Assigned To
            </Typography>
            <Typography variant="body1" sx={{ padding: 1, backgroundColor: 'grey.100', borderRadius: 1 }}>
              {versionForDetails?.assignedToName || 'N/A'}
            </Typography>
          </Box>

          <Box display="flex" flexDirection="column" gap={1}>
            <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
              Actual Sample Uploaded
            </Typography>
            <Typography variant="body1" sx={{ padding: 1, backgroundColor: 'grey.100', borderRadius: 1 }}>
              {versionForDetails?.isActualDocumentversionPresent ? 'Yes' : 'No'}
            </Typography>
          </Box>
        </Box>
        <DialogActions>
          <Button onClick={() => setViewDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <DeleteDialog open={copyVersionDialogOpen} onClose={() => setCopyVersionDialogOpen(false)} onConfirm={() => handleCreateCopy()} title="Published Document - Editing Restricted" description="This document is already published to production and cannot be edited directly. To make changes, you must create a copy. Once copied, you'll be redirected to the version page where you can safely make edits." confirmButtonText="Create Copy & Edit" />
      <PendingProposalWarningDialog
        open={pendingProposalWarningOpen}
        onClose={() => setPendingProposalWarningOpen(false)}
        onConfirm={() => {
          setPendingProposalWarningOpen(false);
          pendingProposalActionRef.current?.();
        }}
      />
      <Backdrop sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }} open={copyLoading}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <CircularProgress color="inherit" />
          <Typography variant="h6" sx={{ color: '#fff' }}>
            Creating copy...
          </Typography>
        </Box>
      </Backdrop>

      {/* SDAI-2628: ONLY-ACTIVE-PUBLISHED-VERSION GUARD — Cannot Set Inactive Error Dialog, commented out
          alongside its two trigger points above; restore all three together if this decision is ever reversed.
      <Dialog
        open={cannotSetInactiveDialogOpen}
        onClose={() => setCannotSetInactiveDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            border: '10px solid',
            borderColor: 'grey.600',
            borderRadius: 2,
          },
        }}
      >
        <DialogTitle
          sx={{
            fontWeight: 600,
            fontSize: '1.25rem',
            color: 'error.main',
            paddingBottom: 2,
          }}
        >
          Document cannot be Published
        </DialogTitle>
        <Box paddingX={3} paddingBottom={3}>
          <Typography variant="body1" color="text.secondary">
            Please ensure that a version in <strong>Published</strong> state exists before approving and requesting a Publish to Production.
          </Typography>
        </Box>
        <DialogActions sx={{ paddingX: 3, paddingBottom: 2 }}>
          <Button onClick={() => setCannotSetInactiveDialogOpen(false)} variant="contained" color="primary">
            Okay
          </Button>
        </DialogActions>
      </Dialog>
      */}

      {/* Assignee History Dialog */}
      <Dialog
        open={assigneeHistoryDialogOpen}
        onClose={() => setAssigneeHistoryDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
          },
        }}
      >
        <DialogTitle
          sx={{
            fontWeight: 600,
            fontSize: '1.25rem',
            paddingBottom: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <History sx={{ color: 'primary.main' }} />
          <Box component="span" sx={{ color: 'text.primary' }}>
            Assignee History
          </Box>
        </DialogTitle>

        <Box paddingX={3} paddingY={3}>
          {selectedAssigneeHistory.length > 0 ? (
            <TableContainer
              component={Paper}
              elevation={0}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                overflow: 'hidden',
              }}
            >
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.50' }}>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', py: 1.5 }}>Assigned To</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', py: 1.5, width: '30%' }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', py: 1.5 }}>Role</TableCell>
                    <TableCell sx={{ fontWeight: 600, color: 'text.secondary', py: 1.5 }}>Assigned On</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedAssigneeHistory.map((history, index) => (
                    <TableRow
                      key={index}
                      hover
                      sx={{
                        '&:last-child td': { borderBottom: 0 },
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <TableCell sx={{ py: 2 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {history.assignedToName || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ py: 2, maxWidth: 250 }}>
                        <Typography
                          variant="body2"
                          sx={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            color: 'text.secondary',
                          }}
                          title={history.assignedTo || '-'}
                        >
                          {history.assignedTo || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        {history.role ? (
                          <Typography
                            component="span"
                            sx={{
                              display: 'inline-block',
                              px: 1.5,
                              py: 0.5,
                              borderRadius: 1.5,
                              bgcolor: 'primary.light',
                              color: 'primary.dark',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              textTransform: 'capitalize',
                            }}
                          >
                            {history.role}
                          </Typography>
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            -
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                          {history.assignedOn ? format(new Date(history.assignedOn), 'MMM dd, yyyy hh:mm a') : '-'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Box
              sx={{
                py: 8,
                textAlign: 'center',
                bgcolor: 'grey.50',
                borderRadius: 2,
                border: '1px dashed',
                borderColor: 'divider',
              }}
            >
              <History sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
              <Typography variant="body1" color="text.secondary" fontWeight={500}>
                No assignee history available
              </Typography>
              <Typography variant="body2" color="text.disabled" mt={0.5}>
                Assignments will appear here once made
              </Typography>
            </Box>
          )}
        </Box>

        <DialogActions
          sx={{
            paddingX: 3,
            paddingY: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
            bgcolor: 'grey.50',
          }}
        >
          <Button
            onClick={() => setAssigneeHistoryDialogOpen(false)}
            variant="contained"
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              px: 3,
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Wrapper>
  );
};

export default VersionListPage;
