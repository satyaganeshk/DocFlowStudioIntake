export const styles = {
  paper: {
    borderRadius: 3,
  },
  header: {
    p: 3,
    pb: 2,
  },
  eyebrowChip: {
    bgcolor: 'var(--success-light)',
    color: 'var(--success-main)',
    fontSize: '0.65rem',
    fontWeight: 700,
    letterSpacing: '0.03em',
    borderRadius: '4px',
    mb: 1,
  },
  documentName: {
    mt: 0.5,
  },
  content: {
    px: 3,
    py: 2,
  },
  description: {
    mb: 1,
    display: 'block',
  },
  fieldsStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    mt: 2,
  },
  dateRow: {
    display: 'flex',
    gap: 2,
    '& > *': {
      flex: 1,
    },
  },
  actionBar: {
    px: 3,
    py: 2,
    bgcolor: 'var(--grey-100)',
  },
  cancelButton: {
    color: 'text.secondary',
  },
  submitButton: {
    boxShadow: 'none',
  },
};
