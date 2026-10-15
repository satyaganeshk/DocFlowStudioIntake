// StateAccessManagement.tsx
import React, { useEffect, useState } from 'react';
import { Box, Button, Card, Grid, Typography } from '@mui/material';
import PublicIcon from '@mui/icons-material/Public';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import { useGlobalStore, useTabStore } from '../../store/useStore';
import { deleteState } from '../../functions/stateFunctions/deleteState';
import DeleteDialog from '../ui/DeleteDailog';
import { useNavigate } from 'react-router-dom';
import { StateModel } from '../../models/StateModel';
import { LoadingPagePage } from '../ui/AllSkeletionList';

const StateAccessManagement: React.FC = () => {
  const navigate = useNavigate();
  const { states, setStates, fetchStates, isLoading } = useGlobalStore();
  const { setCurrentState } = useTabStore();
  const [openDeleteDialog, setOpenDeleteDialog] = useState({
    setOpen: false,
    setOpenForUID: '',
  });

  useEffect(() => {
    setStates([]);
    fetchStates('admin');
  }, []);

  const setSelectedState = async (state: StateModel) => {
    setCurrentState(state.stateName);
    navigate(`/states/${state.uId}`, { state: { fromAdmin: true } });
  };

  const handleDeleteConfirm = async (uId: string) => {
    await deleteState(uId);
    setOpenDeleteDialog({ setOpen: false, setOpenForUID: '' });
    fetchStates('admin');
  };
  if (isLoading) {
    return <LoadingPagePage />;
  }

  return (
    <Box marginY={3} sx={{ height: '100%', display: 'flex', flexDirection: 'column', flex: 1 }}>
      <Grid container columns={{ xs: 3, sm: 6, md: 9 }} spacing={3} sx={{ overflowY: 'auto', maxHeight: '100%', '&::-webkit-scrollbar': { display: 'none' } }}>
        {states.map((state) => (
          <Grid key={state.stateName} size={3}>
            <Card
              sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                height: '100%',
                padding: 2,
                gap: 2,
                boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
                border: '0.5px solid var(--grey-200)',
                transition: 'all 0.25s ease',
                '&:hover': {
                  cursor: 'pointer',
                  transform: 'scale(1.03)',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                  backgroundColor: 'var(--info-light)',
                },
              }}
              onClick={() => setSelectedState(state)}
            >
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <PublicIcon sx={{ color: 'primary.main', mr: 1 }} />
                  <Typography variant="h6">{state.stateName}</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Documents in state: {state.totalDocument}
                </Typography>
              </Box>
              <Button
                variant="outlined"
                fullWidth
                sx={{
                  display: 'flex',
                  flexDirection: 'row',
                  gap: 2,
                  bgcolor: 'var(--error-light)',
                }}
                onClick={(e) => {
                  e.stopPropagation(); // Prevent card click
                  setOpenDeleteDialog({
                    setOpen: true,
                    setOpenForUID: state.uId,
                  });
                }}
              >
                <DeleteForeverIcon />
                Delete State
              </Button>
            </Card>
          </Grid>
        ))}
      </Grid>

      <DeleteDialog open={openDeleteDialog.setOpen || false} title={`Delete State`} onConfirm={() => handleDeleteConfirm(openDeleteDialog.setOpenForUID)} onClose={() => setOpenDeleteDialog({ setOpen: false, setOpenForUID: '' })} />
    </Box>
  );
};

export default StateAccessManagement;
