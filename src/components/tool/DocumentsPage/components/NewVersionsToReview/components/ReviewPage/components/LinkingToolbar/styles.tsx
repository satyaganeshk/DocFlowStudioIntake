export const styles = {
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
  },
  selectionBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    pl: 1.5,
    pr: 1.5,
    py: .5,
    borderRadius: '16px',
    border: '1px solid',
    borderColor: 'var(--primary-main)',
    bgcolor: 'var(--info-light, #e3f2fd)',
  },
  selectedCount: {
    fontWeight: 600,
    whiteSpace: 'nowrap',
    fontSize: 12,
    pr: .5,
  },
  selectionButton: {
    py: 0,
    height: 25,
  },
};
