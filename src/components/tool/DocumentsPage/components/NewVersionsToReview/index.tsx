import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { Box, Button, Chip, CircularProgress, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, Tooltip, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { styles } from './styles';
import { formatDetectedAt, matchesFilters, effectiveChangeCounts, isPendingEvent, getStatusDisplay, VIEW_CONTENT, VIEW_PATH, viewFromPath, View } from './constants';
import Filters from './components/Filters';
import { NewVersionsFiltersValue, EMPTY_NEW_VERSIONS_FILTERS } from './components/Filters/constants';
import ReviewPage from './components/ReviewPage';
import RetryTrainingModal from './components/RetryTrainingModal';
import { PublishOverrides } from './components/PublishModal';
import PaginationComponent from '../../../../ui/PaginationComponent';
import Rejected from './components/Rejected';
import RejectedFilters from './components/Rejected/components/Filters';
import { RejectedFiltersValue, EMPTY_REJECTED_FILTERS } from './components/Rejected/components/Filters/constants';
import { DocumentsTab, TAB_PATH } from '../DocumentsTabs/constants';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../models/VersionUpgradeProposalModel';
import { approveVersionUpgradeProposal } from '../../../../../functions/versionMismatchFunctions/approveVersionUpgradeProposal';
import { rejectVersionUpgradeProposal } from '../../../../../functions/versionMismatchFunctions/rejectVersionUpgradeProposal';
import { publishVersionUpgradeProposal } from '../../../../../functions/versionMismatchFunctions/publishVersionUpgradeProposal';
import { retryBatchRetraining } from '../../../../../functions/versionMismatchFunctions/retryBatchRetraining';
import { useSnackbar } from '../../../../ui/SnackbarProvider';
import { usePermissions } from '../../../../../hooks/usePermissions';

interface Props {
  pendingData: EnrichedVersionUpgradeProposalModel[];
  readyData: EnrichedVersionUpgradeProposalModel[];
  rejectedData: EnrichedVersionUpgradeProposalModel[];
  refetch: () => void;
  notify: (message: string) => void;
}

const NewVersionsToReview: React.FC<Props> = ({ pendingData, readyData, rejectedData, refetch, notify }) => {
  const { stateId, view: viewParam, versionId } = useParams<{ stateId: string; view?: string; versionId?: string }>();
  const navigate = useNavigate();
  const { showSnackbar } = useSnackbar();
  const { hasPermission, isBtaTrainer } = usePermissions();
  const isPublisher = hasPermission('syncButton');
  const view: View = viewFromPath(viewParam);
  const [filters, setFilters] = useState<NewVersionsFiltersValue>(EMPTY_NEW_VERSIONS_FILTERS);
  const [retryTrainingEvent, setRetryTrainingEvent] = useState<EnrichedVersionUpgradeProposalModel | null>(null);
  const [rejectedFilters, setRejectedFilters] = useState<RejectedFiltersValue>(EMPTY_REJECTED_FILTERS);
  const [pendingPageNumber, setPendingPageNumber] = useState<number>(1);
  const [pendingPageSize, setPendingPageSize] = useState<number>(() => {
    const stored = localStorage.getItem('pageSize_pending');
    return stored ? parseInt(stored) : 10;
  });
  const [pendingFetchAll, setPendingFetchAll] = useState<boolean>(() => localStorage.getItem('fetchAll_pending') === 'true');
  const [readyPageNumber, setReadyPageNumber] = useState<number>(1);
  const [readyPageSize, setReadyPageSize] = useState<number>(() => {
    const stored = localStorage.getItem('pageSize_ready');
    return stored ? parseInt(stored) : 10;
  });
  const [readyFetchAll, setReadyFetchAll] = useState<boolean>(() => localStorage.getItem('fetchAll_ready') === 'true');

  const pageNumber = view === 'pending' ? pendingPageNumber : readyPageNumber;
  const pageSize = view === 'pending' ? pendingPageSize : readyPageSize;
  const fetchAll = view === 'pending' ? pendingFetchAll : readyFetchAll;
  const setPageNumber = view === 'pending' ? setPendingPageNumber : setReadyPageNumber;
  const setPageSize = view === 'pending' ? setPendingPageSize : setReadyPageSize;
  const setFetchAll = view === 'pending' ? setPendingFetchAll : setReadyFetchAll;
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const data = view === 'pending' ? pendingData : readyData;
  const filteredData = useMemo(() => data.filter((event) => matchesFilters(event, filters)), [data, filters]);
  const allData = useMemo(() => [...pendingData, ...readyData], [pendingData, readyData]);

  useEffect(() => {
    setPendingPageNumber(1);
    setReadyPageNumber(1);
  }, [filters]);

  useEffect(() => {
    localStorage.setItem('pageSize_pending', pendingPageSize.toString());
    localStorage.setItem('fetchAll_pending', pendingFetchAll.toString());
  }, [pendingPageSize, pendingFetchAll]);

  useEffect(() => {
    localStorage.setItem('pageSize_ready', readyPageSize.toString());
    localStorage.setItem('fetchAll_ready', readyFetchAll.toString());
  }, [readyPageSize, readyFetchAll]);

  const selectedEvent = versionId ? (allData.find((event) => event.pendingVersionUId === versionId) ?? null) : null;
  const paginatedData = fetchAll ? filteredData : filteredData.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

  if (viewParam !== VIEW_PATH[view]) {
    const suffix = versionId ? `/${versionId}` : '';
    return <Navigate to={`/states/${stateId}/${TAB_PATH[DocumentsTab.NewVersionsToReview]}/${VIEW_PATH[view]}${suffix}`} replace />;
  }

  const handlePageChange = (page: number) => {
    setPageNumber(page);
    tableContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageSizeChange = (size: number | 'All') => {
    if (size === 'All') {
      setFetchAll(true);
    } else {
      setFetchAll(false);
      setPageSize(size);
      setPageNumber(1);
    }
  };

  const goToView = (nextView: View) => navigate(`/states/${stateId}/${TAB_PATH[DocumentsTab.NewVersionsToReview]}/${VIEW_PATH[nextView]}`);
  const goToTab = () => goToView(view);
  const goToDetail = (event: EnrichedVersionUpgradeProposalModel) => navigate(`/states/${stateId}/${TAB_PATH[DocumentsTab.NewVersionsToReview]}/${VIEW_PATH[view]}/${event.pendingVersionUId}`);

  const handleApprove = async (event: EnrichedVersionUpgradeProposalModel, versionName?: string, validFrom?: string): Promise<boolean> => {
    const success = await approveVersionUpgradeProposal(event.pendingVersionUId, event.stateUId, versionName, validFrom);
    if (success) {
      notify(`Approved — "${event.documentName}" is ready to publish`);
      goToView('ready');
      refetch();
    } else {
      showSnackbar('Failed to approve proposal. Please try again', 'error');
    }
    return success;
  };

  const handleReject = async (event: EnrichedVersionUpgradeProposalModel, comment?: string): Promise<boolean> => {
    const success = await rejectVersionUpgradeProposal(event.pendingVersionUId, event.stateUId, comment);
    if (success) {
      notify(`Rejected — "${event.documentName}" moved to Rejected`);
      goToTab();
      refetch();
    } else {
      showSnackbar('Failed to reject proposal. Please try again', 'error');
    }
    return success;
  };

  const handlePublish = async (event: EnrichedVersionUpgradeProposalModel, overrides: PublishOverrides): Promise<boolean> => {
    const success = await publishVersionUpgradeProposal(event.pendingVersionUId, event.stateUId, overrides.versionName, overrides.validFrom, overrides.validTo, overrides.isDocumentVersionStretched);
    if (success) {
      notify(`Published v${event.newVersionNumber} — "${event.documentName}" is now live`);
      goToView('ready');
      refetch();
    } else {
      showSnackbar('Failed to publish this version. Please try again', 'error');
    }
    return success;
  };

  const handleRetryTraining = async (event: EnrichedVersionUpgradeProposalModel) => {
    const success = await retryBatchRetraining(event.pendingVersionUId, event.stateUId);
    if (success) {
      notify('Retraining retry started');
      refetch();
    } else {
      showSnackbar('Failed to retry retraining. Please try again', 'error');
    }
  };

  if (selectedEvent) {
    return isPendingEvent(selectedEvent) ? (
      <ReviewPage
        key={selectedEvent.pendingVersionUId}
        event={selectedEvent}
        onBack={goToTab}
        onApprove={(versionName, validFrom) => handleApprove(selectedEvent, versionName, validFrom)}
        onReject={(comment) => handleReject(selectedEvent, comment)}
      />
    ) : (
      <ReviewPage
        key={selectedEvent.pendingVersionUId}
        event={selectedEvent}
        mode="view"
        backLabel="Back to Publish Page"
        onBack={goToTab}
        onPublish={(overrides) => handlePublish(selectedEvent, overrides)}
        onReject={(comment) => handleReject(selectedEvent, comment)}
      />
    );
  }

  return (
    <Box sx={styles.page}>
      <Box sx={styles.toggleRow}>
        <ToggleButtonGroup value={view} exclusive onChange={(_, next: View | null) => next && goToView(next)} sx={styles.viewToggle}>
          <ToggleButton value="rejected">
            Rejected
            <Box component="span" sx={styles.toggleCountRejected}>
              {rejectedData.length}
            </Box>
          </ToggleButton>
          <ToggleButton value="pending">
            Pending
            <Box component="span" sx={styles.toggleCountPending}>
              {pendingData.length}
            </Box>
          </ToggleButton>
          <ToggleButton value="ready">
            Publish
            <Box component="span" sx={styles.toggleCountReady}>
              {readyData.length}
            </Box>
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>
      <Typography variant="h5" fontWeight={700} sx={styles.titleText}>
        {VIEW_CONTENT[view].title}
      </Typography>
      <Box sx={styles.subtitleRow}>
        <Tooltip title={VIEW_CONTENT[view].subtitle} disableInteractive>
          <Typography variant="body2" color="text.secondary" noWrap sx={styles.subtitle}>
            {VIEW_CONTENT[view].subtitle}
          </Typography>
        </Tooltip>
        {view === 'rejected' ? (
          <RejectedFilters data={rejectedData} filters={rejectedFilters} onChange={setRejectedFilters} />
        ) : (
          <Filters data={data} filters={filters} onChange={setFilters} />
        )}
      </Box>
      {view === 'rejected' ? (
        <Rejected data={rejectedData} refetch={refetch} notify={notify} embedded filters={rejectedFilters} />
      ) : (
        <>
          <Paper elevation={2} sx={styles.tableContainer}>
            <TableContainer ref={tableContainerRef} sx={styles.tableScroll}>
              <Table stickyHeader sx={{ ...styles.table, minWidth: '980px' }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...styles.headerCell, ...(view === 'pending' ? styles.colDocument : styles.colDocumentReady) }}>Document Name</TableCell>
                    <TableCell sx={{ ...styles.headerCell, ...(view === 'pending' ? styles.colVersion : styles.colVersionReady) }}>Version</TableCell>
                    <TableCell sx={{ ...styles.headerCell, ...(view === 'pending' ? styles.colChanges : styles.colChangesReady) }}>Changes</TableCell>
                    <TableCell sx={{ ...styles.headerCell, ...(view === 'pending' ? styles.colDetected : styles.colDetectedReady) }}>Detected</TableCell>
                    <TableCell sx={{ ...styles.headerCell, ...styles.colStatus }}>Status</TableCell>
                    <TableCell sx={{ ...styles.headerCell, ...styles.colCompleteness }}>Accuracy</TableCell>
                    <TableCell sx={{ ...styles.headerCell, ...(view === 'pending' ? styles.colActions : styles.colActionsReady) }} align="right">
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} sx={styles.emptyState}>
                        <Typography color="text.secondary">
                          {data.length === 0
                            ? view === 'pending'
                              ? 'No pending upgrades to review'
                              : 'No versions ready to publish'
                            : view === 'pending'
                              ? 'No pending upgrades match your filters'
                              : 'No versions match your filters'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedData.map((event) => {
                      const { added, modified, removed, isLocalDraft } = effectiveChangeCounts(event);
                      const changeTiles = [
                        added > 0 && { key: 'added', label: 'Added', count: added, sx: styles.changeAdded },
                        modified > 0 && { key: 'modified', label: 'Modified', count: modified, sx: styles.changeModified },
                        removed > 0 && { key: 'removed', label: 'Removed', count: removed, sx: styles.changeRemoved },
                      ].filter((tile): tile is { key: string; label: string; count: number; sx: { color: string } } => !!tile);
                      const statusDisplay = getStatusDisplay(event);
                      const canRetryTraining = isBtaTrainer;
                      const publisherTooltip = isPublisher ? '' : 'Switch to Production Support or Admin to act on this version';
                      const retryTrainingTooltip = isBtaTrainer ? '' : 'Switch to BTA Trainer role to retry batch retraining';

                      return (
                        <TableRow key={event.uId}>
                          <TableCell>
                            <Box sx={styles.documentNameRow}>
                              <Typography sx={styles.documentNameCell}>{event.documentName}</Typography>
                            </Box>
                          </TableCell>
                          <TableCell sx={styles.versionCell}>
                            v{event.oldVersionNumber} → v{event.newVersionNumber}
                          </TableCell>
                          <TableCell>
                            <Tooltip title={isLocalDraft ? "Reflects your own unsaved edits in this browser — not yet approved, and not visible to anyone else" : ''} disableInteractive={!isLocalDraft}>
                              <Box sx={styles.changesCell}>
                                {changeTiles.length > 0 ? (
                                  <Box sx={styles.changesBox}>
                                    {changeTiles.map((tile, idx) => (
                                      <React.Fragment key={tile.key}>
                                        <Box sx={styles.changeTile}>
                                          <Box component="span" sx={{ ...styles.changeTileLabel, ...tile.sx }}>
                                            {tile.label}
                                          </Box>
                                          <Box component="span" sx={{ ...styles.changeTileValue, ...tile.sx }}>
                                            {tile.count}
                                          </Box>
                                        </Box>
                                        {idx < changeTiles.length - 1 && <Box sx={styles.changeTileDivider} />}
                                      </React.Fragment>
                                    ))}
                                  </Box>
                                ) : (
                                  <Box component="span" color="text.secondary">
                                    No changes
                                  </Box>
                                )}
                                {isLocalDraft && (
                                  <Box component="span" sx={styles.localDraftDot} />
                                )}
                              </Box>
                            </Tooltip>
                          </TableCell>
                          <TableCell>
                            <Typography sx={styles.detectedCell}>{formatDetectedAt(event.detectedAt)}</Typography>
                          </TableCell>
                          <TableCell>
                            {statusDisplay ? (
                              <Tooltip title={event.retrainingError || ''} disableInteractive>
                                <Chip
                                  label={statusDisplay.label}
                                  size="small"
                                  icon={statusDisplay.inProgress ? <CircularProgress size={12} sx={{ color: `${statusDisplay.color} !important` }} /> : undefined}
                                  sx={{ ...styles.statusChip, bgcolor: statusDisplay.bgColor, color: statusDisplay.color }}
                                />
                              </Tooltip>
                            ) : (
                              <Typography color="text.secondary">—</Typography>
                            )}
                          </TableCell>
                          <TableCell>{event.retrainingStatus === 'Completed' ? `${event.retrainingScore}%` : '—'}</TableCell>
                          <TableCell align="right">
                            {view === 'pending' ? (
                              <Box sx={styles.actionGroup}>
                                {event.retrainingStatus === 'Failed' && (
                                  <Tooltip title={retryTrainingTooltip}>
                                    <span>
                                      <Button variant="text" size="small" onClick={() => setRetryTrainingEvent(event)} disabled={!canRetryTraining} sx={styles.actionButton}>
                                        Retry Batch Retraining
                                      </Button>
                                    </span>
                                  </Tooltip>
                                )}
                                <Tooltip title={isBtaTrainer ? '' : 'Switch to BTA Trainer to approve'}>
                                  <span>
                                    <Button variant="text" size="small" onClick={() => goToDetail(event)} disabled={!isBtaTrainer} sx={styles.actionButton}>
                                      Review
                                    </Button>
                                  </span>
                                </Tooltip>
                              </Box>
                            ) : (
                              <Box sx={styles.actionGroup}>
                                {event.retrainingStatus === 'Failed' && (
                                  <Tooltip title={publisherTooltip}>
                                    <span>
                                      <Button variant="text" size="small" onClick={() => setRetryTrainingEvent(event)} disabled={!isPublisher} sx={styles.actionButton}>
                                        Retry Batch Retraining
                                      </Button>
                                    </span>
                                  </Tooltip>
                                )}
                                <Tooltip title={publisherTooltip}>
                                  <span>
                                    <Button variant="text" size="small" onClick={() => goToDetail(event)} disabled={!isPublisher} sx={styles.actionButton}>
                                      Review
                                    </Button>
                                  </span>
                                </Tooltip>
                              </Box>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
          {filteredData.length > 0 && (
            <Box sx={styles.pagination}>
              <PaginationComponent pageNumber={pageNumber} pageSize={pageSize} totalDocuments={filteredData.length} allowFetchAll={true} fetchAll={fetchAll} onPageChange={handlePageChange} onPageSizeChange={handlePageSizeChange} name="proposals" />
            </Box>
          )}
        </>
      )}
      {retryTrainingEvent && (
        <RetryTrainingModal
          event={retryTrainingEvent}
          onClose={() => setRetryTrainingEvent(null)}
          onConfirm={async () => {
            await handleRetryTraining(retryTrainingEvent);
            setRetryTrainingEvent(null);
          }}
        />
      )}
    </Box>
  );
};

export default NewVersionsToReview;
