import React, { useState } from 'react';
import { Button, Tooltip } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import ApproveModal from '../../../ApproveModal';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../../../models/VersionUpgradeProposalModel';

interface Props {
  event: EnrichedVersionUpgradeProposalModel;
  disabled: boolean;
  tooltip?: string;
  onConfirm: (versionName: string, validFrom: string) => Promise<boolean>;
}

const ApproveAction: React.FC<Props> = ({ event, disabled, tooltip, onConfirm }) => {
  const [open, setOpen] = useState<boolean>(false);

  return (
    <>
      <Tooltip title={tooltip ?? (disabled ? 'Switch to BTA Trainer to approve' : 'Approve this proposal — applies your edits and starts batch retraining')}>
        <span>
          <Button variant="contained" startIcon={<CheckIcon />} onClick={() => setOpen(true)} disabled={disabled}>
            Approve
          </Button>
        </span>
      </Tooltip>
      {open && <ApproveModal event={event} onClose={() => setOpen(false)} onConfirm={onConfirm} />}
    </>
  );
};

export default ApproveAction;
