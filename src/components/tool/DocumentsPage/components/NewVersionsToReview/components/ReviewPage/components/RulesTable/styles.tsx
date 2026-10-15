export const styles = {
  tableScroll: {
    flex: '1 1 auto',
    minHeight: 0,
    overflowY: 'auto',
    '&.MuiTableContainer-root': { overflowX: 'auto !important' },
  },
  table: {
    width: '100%',
    tableLayout: 'fixed',
    minWidth: '1150px',
    '& .MuiTableBody-root .MuiTableRow-root:hover': { backgroundColor: 'var(--info-light) !important' },
  },
  headerCell: {
    backgroundColor: 'var(--grey-100)',
    color: 'text.secondary',
    fontSize: '0.7rem',
    fontWeight: 700,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  colCheckbox: {
    width: '4%',
    minWidth: 48,
  },
  colKind: {
    width: '9%',
  },
  colName: {
    width: '17%',
  },
  colDataType: {
    width: '10%',
    minWidth: 130,
  },
  colType: {
    width: '8%',
    minWidth: 110,
  },
  colFieldData: {
    width: '11%',
    minWidth: 130,
  },
  colRule: {
    width: '24%',
    minWidth: 260,
  },
  colTrx: {
    width: '13%',
    minWidth: 180,
  },
  colActions: {
    width: '10%',
    minWidth: 130,
  },
  diffTag: {
    fontWeight: 700,
    fontSize: '0.65rem',
    height: 22,
    minWidth: 50,
    '& .MuiChip-label': {
      overflow: 'visible',
      textOverflow: 'unset',
      whiteSpace: 'nowrap',
    },
  },
  existingTag: {
    bgcolor: 'var(--grey-200)',
    color: 'text.secondary',
  },
  nameCell: {
    display: 'flex',
    alignItems: 'center',
    gap: 0.5,
  },
  nameTextField: {
    flex: '1 1 auto',
    minWidth: 0,
    '& .MuiInputBase-input': {
      fontSize: '0.8rem',
    },
  },
  dataTypeSelect: {
    width: '100%',
    fontSize: '0.8rem',
    height: 36,
  },
  colorSelect: {
    width: '100%',
    height: 36,
    '& .MuiSelect-select': {
      display: 'flex',
      alignItems: 'center',
      height: '100%',
      boxSizing: 'border-box',
      py: 0,
    },
  },
  colorBar: {
    width: '100%',
    height: 16,
    borderRadius: 1,
  },
  fieldDataText: {
    fontFamily: 'monospace',
    fontSize: '0.75rem',
  },
  actionsCell: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0.25,
  },
  deleteButton: {
    color: 'var(--error-main)',
  },
  restoreButton: {
    color: 'var(--success-main)',
  },
  expandButton: {
    position: 'relative',
  },
  expandButtonDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 6,
    height: 6,
    borderRadius: '50%',
    bgcolor: 'var(--primary-main)',
  },
  ruleTextField: {
    '& .MuiInputBase-input': {
      fontFamily: 'monospace',
      fontSize: '0.8rem',
      color: 'var(--primary-main)',
    },
  },
  emptyState: {
    p: 4,
    textAlign: 'center',
  },
  expansionRow: {
    bgcolor: 'var(--grey-50, #fafafa)',
  },
  expansionCell: {
    borderLeft: '3px solid var(--primary-main)',
    borderTop: 'none',
    p: 0,
  },
  expansionInner: {
    p: 2,
  },
  expansionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 0.5,
    mb: 1.5,
    color: 'var(--primary-main)',
  },
  expansionHeaderIcon: {
    color: 'var(--primary-main)',
  },
  hideConditionCard: {
    display: 'flex',
    gap: 1.5,
    alignItems: 'flex-start',
    mb: 1,
    p: 1.5,
    bgcolor: 'var(--common-white)',
    borderRadius: 1,
    border: '1px solid',
    borderColor: 'divider',
  },
  hideConditionEmpty: {
    p: 2,
    textAlign: 'center',
    bgcolor: 'var(--common-white)',
    borderRadius: 1,
    border: '2px dashed',
    borderColor: 'divider',
  },
};
