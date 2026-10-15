// src/login/login.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobalStore } from '../../store/useStore';
import { LocalStorageHelper } from '../../utils/localStorageHelper';
import { normalizeRoleToString } from '../../utils/roleHelpers';
import { getDemoAccounts } from '../../mockData/mockDb';
import { getRoleDisplayName } from '../../utils/roleUtils';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import { Alert, Box, Button, Card, CardActions, CardContent, CardHeader, CircularProgress, Divider, Table, TableBody, TableCell, TableRow, TextField, Typography } from '@mui/material';
import { UseAuth } from '../auth/AuthProvider';

const LoginPage = () => {
  const { isAuthenticated, user, logout, login, isLoading } = UseAuth();
  const navigate = useNavigate();
  const { userFromApi, isLoading: isLoadingUserData } = useGlobalStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ errorType: string; errorDescription: string }>({ errorType: '', errorDescription: '' });
  const [roleError, setRoleError] = useState(false);

  const demoAccounts = getDemoAccounts();

  const handleLogin = async (overrideUsername?: string, overridePassword?: string) => {
    setError({ errorType: '', errorDescription: '' });
    setRoleError(false);
    setSubmitting(true);
    const ok = await login(overrideUsername ?? username, overridePassword ?? password);
    setSubmitting(false);
    if (!ok) {
      setError({ errorType: 'invalid_credentials', errorDescription: 'That username/password combination does not match a demo account.' });
    }
  };

  const handleDemoAccountClick = (demoUsername: string, demoPassword: string) => {
    setUsername(demoUsername);
    setPassword(demoPassword);
    handleLogin(demoUsername, demoPassword);
  };

  useEffect(() => {
    if (isAuthenticated && user && userFromApi) {
      if (userFromApi.role || userFromApi.currentRole || userFromApi.roleEntities) {
        const roleForStorage = normalizeRoleToString(userFromApi.currentRole ?? userFromApi.role ?? userFromApi.roleEntities?.[0]);
        LocalStorageHelper.setUserRole(roleForStorage);
        navigate('/');
      } else {
        setTimeout(() => {
          setRoleError(true);
        }, 1000);
      }
    }
  }, [isAuthenticated, user, userFromApi, navigate]);

  const handleLogout = async () => {
    logout();
  };

  if (isLoading || submitting) {
    return (
      <Box display="flex" height="100vh" alignItems="center" justifyContent="center">
        <Card sx={{ width: 400, textAlign: 'center', p: 2 }}>
          <CardHeader title="Signing in" subheader="Please wait..." />
          <CardContent>
            <CircularProgress color="primary" size={48} />
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (roleError && !isLoadingUserData) {
    return (
      <Box display="flex" height="100vh" alignItems="center" justifyContent="center" p={2}>
        <Card sx={{ width: '100%', maxWidth: 500 }}>
          <CardHeader title={<Typography color="error">Access Restricted</Typography>} />
          <CardContent>
            <Alert severity="error" icon={<ErrorOutlineRoundedIcon />}>
              <Typography variant="h6">Not Authorized</Typography>
              <Typography variant="body2" mt={1}>
                This demo account does not have a role assigned.
              </Typography>
            </Alert>
          </CardContent>
          <CardActions sx={{ justifyContent: 'center' }}>
            <Button onClick={handleLogout} variant="outlined" startIcon={<LogoutRoundedIcon />}>
              Sign Out
            </Button>
          </CardActions>
        </Card>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        width: '100vw',
        background: 'linear-gradient(to right, var(--primary-light), var(--info-light))',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        py: 4,
      }}
    >
      <Card
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: 560,
          boxShadow: '0px 2px 10px rgba(0, 0, 0, 0.05)',
        }}
      >
        <CardContent sx={{ p: 4 }}>
          <img
            src="/logo.svg"
            alt="DocFlow Studio logo"
            style={{
              maxWidth: '45%',
              display: 'block',
              margin: '0 auto 16px',
            }}
          />
          <Typography variant="h6" component="h1" align="center" fontWeight="600" gutterBottom>
            From Documents to Decisions, Instantly
          </Typography>
          <Typography variant="body2" align="center" color="text.secondary" sx={{ mb: 2 }}>
            Portfolio demo — no real backend, no real documents. Sign in with any demo account below.
          </Typography>

          {error.errorType && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error.errorDescription}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin();
            }}
          >
            <TextField label="Username" fullWidth margin="dense" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
            <TextField label="Password" type="password" fullWidth margin="dense" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            <Button type="submit" variant="contained" fullWidth sx={{ mt: 2, py: 1.5 }}>
              Sign In
            </Button>
          </Box>

          <Divider sx={{ my: 3 }}>or pick a demo account</Divider>

          <Table size="small">
            <TableBody>
              {demoAccounts.map((account) => (
                <TableRow key={account.username} hover sx={{ cursor: 'pointer' }} onClick={() => handleDemoAccountClick(account.username, account.password)}>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {account.user.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {(account.user.roleEntities || []).map((r) => getRoleDisplayName(r)).join(', ')}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption">{account.username}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption">{account.password}</Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Box>
  );
};

export default LoginPage;
