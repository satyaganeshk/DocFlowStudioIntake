import React from 'react';
import { CircularProgress, Table, TableBody, TableCell, TableContainer, TableRow } from '@mui/material';
import { usePermissions } from '../../../../../../../../hooks/usePermissions';
import TableHeader from '../TableHeader';
import { SelectAllState } from '../TableHeader/constants';
import { styles } from '../../../styles';

interface Props {
  editingDocumentId: string | null;
  selectAll: SelectAllState;
  isAggregatePage: boolean;
}

const LoadingDisplay: React.FC<Props> = ({ editingDocumentId, selectAll, isAggregatePage }) => {
  const { hasPermission } = usePermissions();

  return (
    <TableContainer sx={styles.tableScroll}>
      <Table stickyHeader size="small" sx={styles.table}>
        <TableHeader isEditing={!!editingDocumentId} selectAll={selectAll} isAggregatePage={isAggregatePage} />
        <TableBody>
          <TableRow>
            <TableCell colSpan={8 + (hasPermission('syncButton') ? 1 : 0) + (editingDocumentId ? 0 : 2) + (isAggregatePage ? 1 : 0)} sx={styles.loadingCell}>
              <CircularProgress size={32} />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default LoadingDisplay;
