import React, { useState } from 'react';
import { Button, CircularProgress, Tooltip } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import PublishModal, { PublishOverrides } from '../../../PublishModal';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../../../models/VersionUpgradeProposalModel';

interface Props {
  event: EnrichedVersionUpgradeProposalModel;
  disabled: boolean;
  tooltip: string;
  submitting: boolean;
  onConfirm: (overrides: PublishOverrides) => Promise<boolean>;
}

const PublishAction: React.FC<Props> = ({ event, disabled, tooltip, submitting, onConfirm }) => {
  const [open, setOpen] = useState<boolean>(false);

  const handleConfirm = async (overrides: PublishOverrides) => {
    const published = await onConfirm(overrides);
    if (published) {
      setOpen(false);
    }
  };

  return (
    <>
      <Tooltip title={tooltip}>
        <span>
          <Button variant="contained" startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <CheckIcon />} onClick={() => setOpen(true)} disabled={disabled}>
            {submitting ? 'Publishing...' : 'Publish'}
          </Button>
        </span>
      </Tooltip>
      {open && <PublishModal event={event} onClose={() => setOpen(false)} onConfirm={handleConfirm} />}
    </>
  );
};

export default PublishAction;
