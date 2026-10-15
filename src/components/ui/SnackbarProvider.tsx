import React, { createContext, useContext, useState } from 'react';
import { Snackbar, Alert, Link } from '@mui/material';

type SnackbarSeverity = 'success' | 'error' | 'warning' | 'info';

interface SnackbarAction {
  label: string;
  onClick: () => void;
}

interface SnackbarContextType {
  showSnackbar: (message: string, severity?: SnackbarSeverity, action?: SnackbarAction) => void;
}

const SnackbarContext = createContext<SnackbarContextType | undefined>(undefined);
let globalShowSnackbar: (msg: string, sev?: SnackbarSeverity) => void;

export const showGlobalSnackbar = (msg: string, sev: SnackbarSeverity = 'error') => {
  if (globalShowSnackbar) globalShowSnackbar(msg, sev);
};

export const useSnackbar = () => {
  const context = useContext(SnackbarContext);
  if (!context) {
    throw new Error('useSnackbar must be used within a SnackbarProvider');
  }
  return context;
};

export const SnackbarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<SnackbarSeverity>('success');
  const [action, setAction] = useState<SnackbarAction | undefined>(undefined);

  const showSnackbar = (msg: string, sev: SnackbarSeverity = 'success', act?: SnackbarAction) => {
    setMessage(msg);
    setSeverity(sev);
    setAction(act);
    setOpen(true);
  };

  // Assign the local showSnackbar to the global variable
  globalShowSnackbar = showSnackbar;

  const handleClose = () => {
    setOpen(false);
  };

  return (
    <SnackbarContext.Provider value={{ showSnackbar }}>
      {children}
      <Snackbar open={open} autoHideDuration={action ? 8000 : 4000} onClose={handleClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert
          onClose={handleClose}
          severity={severity}
          sx={{
            width: '100%',
          }}
        >
          {message}
          {action && (
            <Link
              component="button"
              type="button"
              onClick={() => {
                action.onClick();
                handleClose();
              }}
              sx={{ ml: 1, fontWeight: 600 }}
            >
              {action.label}
            </Link>
          )}
        </Alert>
      </Snackbar>
    </SnackbarContext.Provider>
  );
};
