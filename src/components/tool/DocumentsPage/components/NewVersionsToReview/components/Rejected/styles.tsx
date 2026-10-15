export const styles = {
  page: {
    p: 3,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 2,
  },
  headerText: {
    minWidth: 0,
    flex: 1,
    overflow: 'hidden',
  },
  headerActions: {
    flexShrink: 0,
  },
  subtitle: {
    mt: 0.5,
    mb: 3,
  },
  tableContainer: {
    borderRadius: 2,
    overflow: 'hidden',
  },
  tableScroll: {
    maxHeight: 'calc(100vh - 380px)',
    overflowY: 'auto',
    '&.MuiTableContainer-root': { overflowX: 'auto !important' },
  },
  table: {
    width: '100%',
    tableLayout: 'fixed',
    minWidth: '760px',
    '& .MuiTableBody-root .MuiTableRow-root:hover': { backgroundColor: 'var(--info-light) !important' },
  },
  emptyState: {
    p: 4,
    textAlign: 'center',
  },
  headerCell: {
    backgroundColor: 'var(--grey-100)',
    color: 'text.secondary',
    fontSize: '0.75rem',
    fontWeight: 600,
    letterSpacing: '0.03em',
    textTransform: 'uppercase',
  },
  documentNameCell: {
    fontSize: "14px",
    fontWeight: 500,
    verticalAlign: 'top',
  },
  versionCell: {
    color: 'var(--primary-main)',
    fontWeight: 700,
    verticalAlign: 'top',
  },
  otherCell: {
    verticalAlign: 'top',
  },
  colDocument: {
    width: '25%',
  },
  colVersion: {
    width: '10%',
  },
  colReason: {
    width: '35%',
  },
  colRejected: {
    width: '15%',
  },
  colAction: {
    width: '15%',
  },
  reasonCell: {
    whiteSpace: 'normal',
    wordBreak: 'break-word',
    verticalAlign: 'top',
  },
  pagination: {
    mt: 2,
  },
};
