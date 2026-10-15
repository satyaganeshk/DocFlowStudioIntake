import { dialogColors as colors } from '../../../../../../../../../constants/dialogColors';

export const styles = {
  trigger: {
    height: '36px',
    fontSize: '0.8125rem',
  },
  dialogPaper: {
    borderRadius: '20px',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
    overflow: 'hidden',
    background: colors.dialogBackground,
  },
  titleBar: {
    background: colors.gradient,
    color: 'white',
    fontWeight: 600,
    fontSize: '22px',
    py: 3,
    px: 4,
    letterSpacing: '0.3px',
    display: 'flex',
    alignItems: 'center',
    gap: 1,
  },
  content: {
    px: 4,
    pt: 4,
    pb: 3,
  },
  sectionsStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  sectionLabel: {
    fontWeight: 600,
    mb: 1.5,
    color: colors.text.secondary,
    fontSize: '14px',
    mt: 2,
  },
  sectionLabelNoMt: {
    fontWeight: 600,
    mb: 2,
    color: colors.text.secondary,
    fontSize: '14px',
  },
  textField: {
    '& .MuiOutlinedInput-root': {
      backgroundColor: colors.background,
      borderRadius: '10px',
      '&:hover': {
        backgroundColor: colors.background,
        '& fieldset': { borderColor: colors.borderHover },
      },
      '&.Mui-focused': {
        backgroundColor: colors.background,
        '& fieldset': { borderColor: colors.primary, boxShadow: `0 0 0 3px ${colors.primary}1a` },
      },
    },
    '& .MuiOutlinedInput-input': {
      padding: '12px 16px',
      fontSize: '15px',
    },
    '& .MuiInputLabel-root': {
      fontSize: '14px',
      fontWeight: 600,
      color: colors.text.secondary,
    },
  },
  cardsRow: {
    display: 'flex',
    gap: 3,
    flexWrap: 'wrap',
    pl: 1,
  },
  card: (isSelected: boolean) => ({
    flex: 1,
    p: 3,
    borderRadius: 2,
    backgroundColor: colors.background,
    border: isSelected ? `2px solid ${colors.secondary}` : `1px solid ${colors.border}`,
    transition: 'all 0.2s ease-in-out',
    cursor: 'pointer',
  }),
  cardCheckbox: {
    color: colors.secondary,
    '&.Mui-checked': { color: colors.secondary },
  },
  cardLabelRow: {
    mb: 1,
  },
  cardLabel: {
    fontWeight: 600,
    color: colors.text.primary,
  },
  cardDescription: {
    color: colors.text.secondary,
    ml: 4,
    lineHeight: 1.5,
  },
  errorText: {
    color: colors.error,
    mt: 1,
    pl: 1,
    fontSize: '0.875rem',
  },
  assigneeGrid: {
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
    gap: 3,
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 2,
    px: 4,
    py: 3,
    borderTop: `2px solid ${colors.border}`,
    backgroundColor: colors.surface,
  },
  cancelButton: {
    px: 3,
    py: 1.25,
    textTransform: 'none',
    fontWeight: 600,
    borderRadius: '10px',
    borderColor: colors.border,
    color: colors.text.secondary,
    '&:hover': {
      borderColor: colors.text.secondary,
      backgroundColor: 'transparent',
      color: 'black',
    },
  },
  submitButton: {
    px: 3,
    py: 1.25,
    textTransform: 'none',
    fontWeight: 600,
    borderRadius: '10px',
    backgroundColor: colors.primary,
    boxShadow: 'none',
    '&:hover': {
      backgroundColor: '#2563eb',
      transform: 'translateY(-2px)',
    },
    '&:disabled': {
      backgroundColor: colors.text.muted,
    },
  },
};
