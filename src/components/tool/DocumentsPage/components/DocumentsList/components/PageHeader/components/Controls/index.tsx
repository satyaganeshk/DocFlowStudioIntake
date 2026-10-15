import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Button, FormControlLabel, Popover, Switch, Typography } from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import { styles } from './styles';
import { useGlobalStore } from '../../../../../../../../../store/useStore';
import { useSnackbar } from '../../../../../../../../ui/SnackbarProvider';
import { updateVersionMismatchDetectionForState } from '../../../../../../../../../functions/stateFunctions/updateVersionMismatchDetectionForState';

const Controls: React.FC = () => {
  const { stateId } = useParams<{ stateId: string }>();
  const { states, setStates } = useGlobalStore();
  const { showSnackbar } = useSnackbar();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [updating, setUpdating] = useState<boolean>(false);

  const currentState = states.find((state) => state.uId === stateId);
  const enabled = !!currentState?.versionMismatchDetectionEnabled;

  const handleToggle = async () => {
    if (!stateId) return;
    const nextValue = !enabled;
    setUpdating(true);
    const result = await updateVersionMismatchDetectionForState(stateId, nextValue);
    if (result) {
      setStates(states.map((state) => (state.uId === stateId ? { ...state, versionMismatchDetectionEnabled: nextValue } : state)));
      showSnackbar(`Version Mismatch Detection ${nextValue ? 'enabled' : 'disabled'} for ${currentState?.stateName || 'this state'}`, 'success');
    } else {
      showSnackbar('Failed to update Version Mismatch Detection. Please try again', 'error');
    }
    setUpdating(false);
  };

  return (
    <>
      <Button variant="outlined" color="secondary" size="small" startIcon={<TuneIcon />} onClick={(event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget)} sx={{ height: '36px', fontSize: '0.8125rem' }}>
        Controls
      </Button>
      <Popover open={!!anchorEl} anchorEl={anchorEl} onClose={() => setAnchorEl(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} transformOrigin={{ vertical: 'top', horizontal: 'left' }} slotProps={{ paper: { sx: styles.popoverPaper } }}>
        <Box sx={styles.panel}>
          <Box sx={styles.toggleRow}>
            <FormControlLabel control={<Switch checked={enabled} onChange={handleToggle} disabled={updating} />} label="Activate Version Mismatch Detection" />
          </Box>
          <Typography variant="caption" color="text.secondary" sx={styles.infoText}>
            When enabled, uploading a SkySlope document with a version date ahead of what's currently trained here in the Intake Tool will automatically create an AI-generated version-upgrade proposal for review in the AI Generated Upgrades tab. When disabled, no new proposals are created automatically for this state — anything already in progress isn't affected.
          </Typography>
        </Box>
      </Popover>
    </>
  );
};

export default Controls;
