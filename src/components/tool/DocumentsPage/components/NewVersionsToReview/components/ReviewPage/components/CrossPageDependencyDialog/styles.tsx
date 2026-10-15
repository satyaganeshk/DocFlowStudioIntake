export const styles = {
  paper: {
    borderRadius: 3,
  },
  header: {
    p: 3,
    pb: 2,
  },
  eyebrowChip: {
    bgcolor: 'var(--primary-light)',
    color: 'var(--primary-dark)',
    fontSize: '0.65rem',
    fontWeight: 700,
    letterSpacing: '0.03em',
    borderRadius: '4px',
    mb: 1,
  },
  content: {
    px: 3,
    py: 1,
    maxHeight: 460,
    overflowY: 'auto',
  },
  description: {
    mb: 1.5,
    display: 'block',
  },
  sectionTitle: {
    fontWeight: 700,
    fontSize: '0.8rem',
    mt: 1.5,
    mb: 0.5,
  },
  pageDivider: {
    fontWeight: 700,
    fontSize: '0.8rem',
    color: 'text.primary',
    mt: 1.5,
    mb: 0.5,
    pb: 0.25,
    borderBottom: '2px solid var(--primary-light)',
  },
  parentSummary: {
    mb: 1.5,
    p: 1.5,
    bgcolor: 'var(--primary-light)',
    color: 'var(--primary-dark)',
    borderRadius: 1,
  },
  fieldOption: {
    display: 'flex',
    alignItems: 'flex-start',
    ml: 0,
    mb: 0.5,
    '& .MuiFormControlLabel-label': { pt: '2px' },
  },
  actionBar: {
    px: 3,
    py: 2,
  },
  cancelButton: {
    color: 'text.secondary',
  },
  submitButton: {
    boxShadow: 'none',
  },
};
