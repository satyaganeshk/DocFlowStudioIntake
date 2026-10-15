export const styles = {
  chip: {
    p: 0.5,
    fontWeight: 400,
    fontSize: '0.85rem',
    border: '1px solid',
  },
  chip_error: {
    bgcolor: '#fdecea',
    color: 'var(--error-main)',
    borderColor: 'var(--error-main)',
  },
  chip_warning: {
    bgcolor: '#fff4e5',
    color: 'var(--orange-main)',
    borderColor: 'var(--orange-main)',
  },
  chip_success: {
    bgcolor: '#e9f7ef',
    color: 'var(--success-main)',
    borderColor: 'var(--success-main)',
  },
  chip_default: {
    bgcolor: 'var(--grey-100)',
    color: 'text.secondary',
    borderColor: 'divider',
  },
  paper: {
    borderRadius: 3,
  },
  header: {
    p: 3,
    pb: 0,
  },
  headerTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 2,
  },
  headerTitleGroup: {
    minWidth: 0,
    overflow: 'hidden',
    flex: '1 1 auto',
  },
  headerTitleText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  eyebrowChip: {
    bgcolor: 'var(--primary-main)',
    color: 'var(--primary-contrast-text)',
    fontSize: '0.65rem',
    fontWeight: 700,
    letterSpacing: '0.03em',
    borderRadius: '4px',
    mb: 1,
  },
  headerDivider: {
    mt: 2,
    borderColor: 'divider',
  },
  content: {
    px: 3,
    py: 2,
  },
  scoreCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: 0.5,
    py: 1,
    px: 2,
    borderRadius: 2,
    border: '1px solid',
    width: '35%',
    minWidth: 220,
    flexShrink: 0,
  },
  scoreCard_error: {
    bgcolor: '#fdecea',
    borderColor: 'var(--error-main)',
  },
  scoreCard_warning: {
    bgcolor: '#fff4e5',
    borderColor: 'var(--orange-main)',
  },
  scoreCard_success: {
    bgcolor: '#e9f7ef',
    borderColor: 'var(--success-main)',
  },
  scoreCardTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 2,
  },
  scoreCardLabel: {
    color: 'text.secondary',
    letterSpacing: '0.06em',
    fontWeight: 700,
    whiteSpace: 'nowrap',
  },
  scoreCardValue: {
    lineHeight: 1,
    whiteSpace: 'nowrap',
  },
  fieldGroup: {
    mb: 1.5,
    '&:last-child': { mb: 0 },
  },
  fieldGroupHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    cursor: 'pointer',
    py: 1,
  },
  fieldGroupLabel: {
    whiteSpace: 'nowrap',
  },
  fieldGroupCountChip: {
    fontWeight: 700,
    fontSize: '0.65rem',
    height: 20,
  },
  fieldGroupBody: {
    pl: 0.5,
  },
  fieldRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    py: 0.75,
    px: 1,
    borderRadius: 1,
  },
  fieldRowFailed: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    py: 0.75,
    px: 1,
    borderRadius: 1,
    bgcolor: '#fdecea',
  },
  fieldDivider: {
    borderColor: 'divider',
  },
  fieldName: {
    minWidth: 180,
  },
  fieldValue: {
    wordBreak: 'break-word',
  },
  inlineExpected: {
    color: 'var(--error-dark)',
    fontWeight: 400,
  },
  passIcon: {
    fontSize: 18,
    color: 'var(--success-main)',
    flexShrink: 0,
  },
  failIcon: {
    fontSize: 18,
    color: 'var(--error-main)',
    flexShrink: 0,
  },
  infoIcon: {
    fontSize: 18,
    color: 'text.secondary',
    flexShrink: 0,
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    py: 6,
  },
  emptyStateIcon: {
    fontSize: 32,
    color: 'text.disabled',
  },
  actionBar: {
    px: 3,
    py: 2,
    bgcolor: 'var(--grey-100)',
  },
};
