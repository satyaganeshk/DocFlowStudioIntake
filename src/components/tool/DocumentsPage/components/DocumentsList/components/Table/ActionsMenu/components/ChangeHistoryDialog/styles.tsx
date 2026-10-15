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
    display: 'flex',
    flexDirection: 'column',
  },
  titleRow: {
    pb: 0.5,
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
    flexShrink: 0,
  },
  titleIcon: {
    color: '#fff',
    fontSize: '1.1rem',
  },
  emptyState: {
    py: 3,
    textAlign: 'center',
  },
  tabsWrap: {
    borderBottom: 1,
    borderColor: 'divider',
    px: 1,
  },
  tabs: {
    minHeight: 40,
    '& .MuiTabScrollButton-root': { width: 32 },
    '& .MuiTab-root': { minHeight: 40, py: 0.5, textTransform: 'none', fontSize: '0.78rem', fontWeight: 600 },
  },
  tabLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 0.5,
  },
  tabCountChip: {
    height: 16,
    fontSize: '0.6rem',
    '& .MuiChip-label': { px: 0.6 },
  },
  content: {
    pt: 1,
    pb: 1,
    overflowY: 'auto',
    maxHeight: 420,
  },
  timeline: {
    p: 0,
    m: 0,
    '& .MuiTimelineItem-root:before': {
      flex: 0,
      padding: 0,
    },
  },
  connector: {
    bgcolor: 'divider',
  },
  entryHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
  },
  entryNameBox: {
    flex: 1,
    minWidth: 0,
  },
  entryName: {
    fontSize: '0.78rem',
  },
  entryDate: {
    fontSize: '0.66rem',
  },
  valuesRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 0.4,
    flexShrink: 0,
  },
  arrowText: {
    fontSize: '0.7rem',
  },
  actions: {
    px: 3,
    pb: 2,
    pt: 1,
  },
  closeButton: {
    borderRadius: 2,
    textTransform: 'none',
  },
  dot: (color: string) => ({
    bgcolor: color,
    m: '6px 0',
    width: 10,
    height: 10,
    boxShadow: 'none',
    border: 'none',
  }),
  timelineContent: (isLast: boolean) => ({
    py: 0,
    px: 1.5,
    pb: isLast ? 0 : 1.5,
  }),
  entryCard: (accentColor: string) => ({
    p: 1.25,
    borderRadius: 2,
    border: '1px solid',
    borderColor: alpha(accentColor, 0.28),
    bgcolor: alpha(accentColor, 0.04),
  }),
  entryFieldLabel: (accentColor: string) => ({
    display: 'block',
    mb: 0.5,
    color: accentColor,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontSize: '0.65rem',
  }),
  avatar: (accentColor: string) => ({
    width: 26,
    height: 26,
    fontSize: '0.62rem',
    fontWeight: 700,
    bgcolor: accentColor,
    flexShrink: 0,
  }),
  oldValueChip: (oldColor: string) => ({
    fontWeight: 600,
    fontSize: '0.62rem',
    bgcolor: alpha(oldColor, 0.12),
    color: oldColor,
    textDecoration: 'line-through',
    '& .MuiChip-label': { px: 0.65 },
  }),
  newValueChip: (accentColor: string) => ({
    fontWeight: 700,
    fontSize: '0.62rem',
    bgcolor: accentColor,
    color: '#fff',
    '& .MuiChip-label': { px: 0.65 },
  }),
};
