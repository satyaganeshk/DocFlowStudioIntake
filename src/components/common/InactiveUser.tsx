import { Box, Typography, Paper, Button } from '@mui/material';
import { PersonOff, Logout } from '@mui/icons-material';
import React from 'react';

const InactiveUser: React.FC = () => {
  const handleLogout = () => {
    // Clear all storage including inactive flag
    localStorage.clear();
    sessionStorage.clear();
    
    // Redirect to login
    window.location.href = '/';
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f5f5f5',
      }}
    >
      <Paper
        elevation={3}
        sx={{
          maxWidth: 600,
          width: '90%',
          p: 6,
          textAlign: 'center',
          borderRadius: 3,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            mb: 3,
          }}
        >
          <PersonOff
            sx={{
              fontSize: 80,
              color: '#757575',
            }}
          />
        </Box>
        
        <Typography
          variant="h4"
          sx={{
            fontWeight: 600,
            color: '#424242',
            mb: 2,
          }}
        >
          Account Deactivated
        </Typography>
        
        <Typography
          variant="body1"
          sx={{
            color: '#666',
            fontSize: '1.1rem',
            lineHeight: 1.6,
            mb: 3,
          }}
        >
          Your account has been deactivated by an Administrator.
        </Typography>
        
        <Typography
          variant="body2"
          sx={{
            color: '#888',
            fontSize: '0.95rem',
            mb: 3,
          }}
        >
          Please contact your administrator to reactivate your account and regain access to the system.
        </Typography>

        <Button
          variant="contained"
          startIcon={<Logout />}
          onClick={handleLogout}
          sx={{
            mt: 2,
            backgroundColor: '#1976d2',
            '&:hover': {
              backgroundColor: '#1565c0',
            },
          }}
        >
          Logout
        </Button>
      </Paper>
    </Box>
  );
};

export default InactiveUser;

