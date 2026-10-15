import { alpha } from '@mui/material';

export const styles = {
  triggerMenuItem: {
    fontSize: '0.875rem',
  },
  triggerIcon: {
    color: 'primary',
    mr: 1,
    fontSize: '1.25rem',
  },
  dialogPaper: {
    borderRadius: 3,
    overflow: 'visible',
  },
  titleRow: {
    pb: 2,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 1.5,
  },
  titleIconBox: {
    width: 36,
    height: 36,
    borderRadius: 2,
    bgcolor: 'primary.main',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleIcon: {
    color: '#fff',
    fontSize: '1.1rem',
  },
  content: {
    pt: 1,
    pb: 2,
  },
  optionsStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: 1.5,
  },
  dot: (color: string) => ({
    width: 10,
    height: 10,
    borderRadius: '50%',
    bgcolor: color,
    flexShrink: 0,
  }),
  optionRow: (color: string, isSelected: boolean) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 2,
    p: 1.5,
    borderRadius: 2,
    border: '2px solid',
    borderColor: isSelected ? color : 'divider',
    bgcolor: isSelected ? alpha(color, 0.07) : 'background.paper',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    '&:hover': {
      borderColor: color,
      bgcolor: alpha(color, 0.05),
    },
  }),
  optionCheck: (color: string) => ({
    color,
    fontSize: '1.1rem',
    flexShrink: 0,
  }),
  actions: {
    px: 3,
    pb: 2.5,
    gap: 1,
  },
  actionButton: {
    borderRadius: 2,
    textTransform: 'none',
  },
  loadingRow: {
    display: 'flex',
    justifyContent: 'center',
    py: 4,
  },
  emptyState: {
    py: 3,
  },
  envSummaryRow: (color: string) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    mb: 2,
    px: 1.5,
    py: 1,
    borderRadius: 2,
    border: '1.5px solid',
    borderColor: color,
    bgcolor: alpha(color, 0.07),
  }),
  envSummaryLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
  },
  versionNameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
  },
  versionNumberChip: {
    height: 18,
    fontSize: '0.65rem',
    px: 0.5,
  },
  statusChip: (isActive: boolean) => ({
    mt: 0.5,
    height: 18,
    fontSize: '0.65rem',
    bgcolor: isActive ? '#CCF2DB' : '#FFE1E1',
    color: isActive ? '#1E774A' : '#9A2530',
    fontWeight: 600,
  }),
};
