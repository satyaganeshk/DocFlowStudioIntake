import React from 'react';
import { Checkbox, TableCell, TableHead, TableRow } from '@mui/material';
import { usePermissions } from '../../../../../../../../hooks/usePermissions';
import { styles } from './styles';
import { SelectAllState } from './constants';

interface Props {
  isEditing: boolean;
  selectAll: SelectAllState;
  /** Shows the "Exclusions" column — only on the aggregate USA/CND document lists. */
  isAggregatePage: boolean;
}

const TableHeader: React.FC<Props> = ({ isEditing, selectAll, isAggregatePage }) => {
  const { hasPermission } = usePermissions();

  return (
    <TableHead>
      <TableRow>
        {hasPermission('syncButton') && (
          <TableCell sx={{ ...styles.headerCell, ...styles.colSyncCheckboxHeader }}>
            <Checkbox indeterminate={selectAll.indeterminate} checked={selectAll.checked} onChange={selectAll.onChange} disabled={selectAll.disabled} size="small" sx={{ p: 0.5 }} />
          </TableCell>
        )}
        <TableCell sx={{ ...styles.headerCell, ...styles.colDocumentNameHeader }}>Document Name</TableCell>
        <TableCell align="center" sx={{ ...styles.headerCell, ...styles.colSlaHeader }}>
          SLA
        </TableCell>
        <TableCell align="center" sx={{ ...styles.headerCell, ...styles.colTotalVersionsHeader }}>
          Total Versions
        </TableCell>
        {isAggregatePage && (
          <TableCell sx={{ ...styles.headerCell, ...styles.colExclusionsHeader }}>Exclusions</TableCell>
        )}
        {!isEditing && <TableCell sx={{ ...styles.headerCell, ...styles.colLastUpdatedByHeader }}>Last Updated By</TableCell>}
        {!isEditing && <TableCell sx={{ ...styles.headerCell, ...styles.colLastUpdatedOnHeader }}>Last Updated On</TableCell>}
        <TableCell sx={{ ...styles.headerCell, ...styles.colDocumentTypeHeader }}>Document Type</TableCell>
        {/* SDAI-2290: TASK PRIORITY COLUMN — commented out until TC has fully implemented this feature on their end.
              Once TC support is live and this becomes a priority for our agents, uncomment both
              this header cell and the corresponding TaskPriorityCell data cell below. */}
        {/* <TableCell
          sx={{
            ...styles.headerCell,
            width: { xs: '150px', sm: '13.5%' },
            minWidth: '130px',
          }}
        >
          Task Priority
        </TableCell> */}
        <TableCell sx={{ ...styles.headerCell, ...styles.colTaskCenterHeader }}>Task Center Assignee Role(s)</TableCell>
        <TableCell align="center" sx={{ ...styles.headerCell, ...styles.colAutoApproveHeader }}>
          Auto-Approval
        </TableCell>
        <TableCell sx={{ ...styles.headerCell, ...styles.colStatusHeader }}>Status For Documents</TableCell>
        <TableCell align="center" sx={{ ...styles.headerCell, ...styles.colActionsHeader }}>
          Actions
        </TableCell>
      </TableRow>
    </TableHead>
  );
};

export default TableHeader;
