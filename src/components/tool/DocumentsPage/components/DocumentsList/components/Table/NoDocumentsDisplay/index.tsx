import React from 'react';
import { Table, TableBody, TableCell, TableContainer, TableRow, Typography } from '@mui/material';
import { usePermissions } from '../../../../../../../../hooks/usePermissions';
import TableHeader from '../TableHeader';
import { SelectAllState } from '../TableHeader/constants';
import { DocumentsFilters } from '../../PageHeader/constants';
import { styles } from '../../../styles';

interface Props {
  editingDocumentId: string | null;
  selectAll: SelectAllState;
  filters: DocumentsFilters;
  isAggregatePage: boolean;
}

const NoDocumentsDisplay: React.FC<Props> = ({ editingDocumentId, selectAll, filters, isAggregatePage }) => {
  const { hasPermission } = usePermissions();
  const hasActiveFilters = !!filters.searchQuery || !!filters.selectedStatus || filters.autoApprovedOnly;

  return (
    <TableContainer sx={styles.tableScroll}>
      <Table stickyHeader size="small" sx={styles.table}>
        <TableHeader isEditing={!!editingDocumentId} selectAll={selectAll} isAggregatePage={isAggregatePage} />
        <TableBody>
          <TableRow>
            <TableCell colSpan={8 + (hasPermission('syncButton') ? 1 : 0) + (editingDocumentId ? 0 : 2) + (isAggregatePage ? 1 : 0)} sx={styles.loadingCell}>
              <Typography color="text.secondary" sx={styles.cellText}>
                {hasActiveFilters ? 'No documents match your filters' : 'No documents found'}
              </Typography>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default NoDocumentsDisplay;
