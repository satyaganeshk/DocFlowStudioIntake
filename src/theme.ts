// theme.ts
import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
        },
        contained: {
          backgroundColor: 'var(--primary-dark)',
          color: 'var(--primary-contrast-text)',
          '&:hover': {
            backgroundColor: 'var(--primary-main)',
          },
        },
        outlined: {
          borderColor: 'var(--primary-dark)',
          color: 'var(--primary-dark)',
          '&:hover': {
            backgroundColor: 'var(--primary-main)',
            borderColor: 'var(--primary-main)',
            color: 'var(--primary-contrast-text)',
          },
        },
        text: {
          color: 'var(--primary-dark)',
          '&:hover': {
            backgroundColor: 'var(--primary-main)',
            color: 'var(--primary-contrast-text)',
          },
        },
      },
    },
  },
});
export default theme;
