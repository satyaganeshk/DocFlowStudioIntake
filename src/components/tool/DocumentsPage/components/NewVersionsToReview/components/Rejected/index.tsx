import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import { styles } from './styles';
import { formatRejectedOn, matchesFilters } from './constants';
import Filters from './components/Filters';
import { RejectedFiltersValue, EMPTY_REJECTED_FILTERS } from './components/Filters/constants';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../models/VersionUpgradeProposalModel';
import { retryVersionUpgradeProposal } from '../../../../../../../functions/versionMismatchFunctions/retryVersionUpgradeProposal';
import { useSnackbar } from '../../../../../../ui/SnackbarProvider';
import PaginationComponent from '../../../../../../ui/PaginationComponent';
import { usePermissions } from '../../../../../../../hooks/usePermissions';

interface Props {
  data: EnrichedVersionUpgradeProposalModel[];
  refetch: () => void;
  notify: (message: string) => void;
  embedded?: boolean;
  filters?: RejectedFiltersValue;
}

const Rejected: React.FC<Props> = ({ data, refetch, notify, embedded = false, filters: controlledFilters }) => {
  const { showSnackbar } = useSnackbar();
  const { isBtaTrainer } = usePermissions();
  const [localFilters, setLocalFilters] = useState<RejectedFiltersValue>(EMPTY_REJECTED_FILTERS);
  const filters = controlledFilters ?? localFilters;
  const [fetchAll, setFetchAll] = useState<boolean>(false);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(() => {
    const stored = localStorage.getItem('pageSize_rejected');
    return stored ? parseInt(stored) : 10;
  });
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const filteredData = useMemo(() => data.filter((event) => matchesFilters(event, filters)), [data, filters]);

  useEffect(() => {
    setPageNumber(1);
  }, [filters]);

  useEffect(() => {
    localStorage.setItem('pageSize_rejected', pageSize.toString());
  }, [pageSize]);

  const paginatedData = fetchAll ? filteredData : filteredData.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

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

  const handleRetry = async (event: EnrichedVersionUpgradeProposalModel) => {
    const success = await retryVersionUpgradeProposal(event.pendingVersionUId, event.stateUId);
    if (success) {
      notify('Moved back to Pending Upgrades for re-evaluation');
      refetch();
    } else {
      showSnackbar('Failed to retry proposal. Please try again', 'error');
    }
  };

  return (
    <Box sx={embedded ? undefined : styles.page}>
      {!embedded && (
        <Box sx={styles.header}>
          <Box sx={styles.headerText}>
            <Tooltip title="Rejected" disableInteractive>
              <Typography variant="h5" fontWeight={700} noWrap>
                Rejected
              </Typography>
            </Tooltip>
            <Tooltip title="AI-trained version upgrade proposals a BTA Trainer declined. Retry moves a proposal back to Pending for re-evaluation." disableInteractive>
              <Typography variant="body2" color="text.secondary" noWrap sx={styles.subtitle}>
                AI-trained version upgrade proposals a BTA Trainer declined. Retry moves a proposal back to Pending for re-evaluation.
              </Typography>
            </Tooltip>
          </Box>
          <Box sx={styles.headerActions}>
            <Filters data={data} filters={filters} onChange={setLocalFilters} />
          </Box>
        </Box>
      )}
      <Paper elevation={2} sx={styles.tableContainer}>
        <TableContainer ref={tableContainerRef} sx={styles.tableScroll}>
          <Table stickyHeader sx={styles.table}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...styles.headerCell, ...styles.colDocument }}>Document Name</TableCell>
                <TableCell sx={{ ...styles.headerCell, ...styles.colVersion }}>Version</TableCell>
                <TableCell sx={{ ...styles.headerCell, ...styles.colReason }}>Reason</TableCell>
                <TableCell sx={{ ...styles.headerCell, ...styles.colRejected }}>Rejected</TableCell>
                <TableCell align="center" sx={{ ...styles.headerCell, ...styles.colAction }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} sx={styles.emptyState}>
                    <Typography color="text.secondary">{data.length === 0 ? 'No rejected upgrades' : 'No rejected upgrades match your filters'}</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((event) => (
                  <TableRow key={event.uId}>
                    <TableCell sx={styles.documentNameCell}>{event.documentName}</TableCell>
                    <TableCell sx={styles.versionCell}>
                      v{event.oldVersionNumber} → v{event.newVersionNumber}
                    </TableCell>
                    <TableCell sx={styles.reasonCell}>{event.rejectionComment}</TableCell>
                    <TableCell sx={styles.otherCell}>{formatRejectedOn(event.rejectedOn)}</TableCell>
                    <TableCell sx={styles.otherCell} align="center">
                      <Tooltip title={isBtaTrainer ? '' : 'Switch to BTA Trainer to retry'}>
                        <span>
                          <Button variant="text" size="small" onClick={() => handleRetry(event)} disabled={!isBtaTrainer}>
                            Retry
                          </Button>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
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
    </Box>
  );
};

export default Rejected;
