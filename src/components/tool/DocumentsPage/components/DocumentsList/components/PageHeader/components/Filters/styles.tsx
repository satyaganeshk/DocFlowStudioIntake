export const styles = {
  popoverPaper: {
    borderRadius: 3,
    boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
    border: '1px solid #e5e7eb',
    mt: 1,
  },
  panel: {
    p: 2.5,
    width: 340,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  searchRow: {
    display: 'flex',
    gap: 1,
    alignItems: 'flex-start',
  },
  field: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '10px',
      backgroundColor: 'var(--grey-100)',
      '& fieldset': {
        borderColor: 'var(--grey-200)',
      },
      '&:hover fieldset': {
        borderColor: '#bdbdbd',
      },
      '&.Mui-focused fieldset': {
        borderColor: 'var(--primary-main)',
        borderWidth: '1.5px',
      },
    },
  },
};
