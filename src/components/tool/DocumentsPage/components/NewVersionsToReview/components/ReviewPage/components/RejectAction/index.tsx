import React, { useState } from 'react';
import { Button, Tooltip } from '@mui/material';
import { styles } from '../../styles';
import RejectModal from '../../../RejectModal';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../../../models/VersionUpgradeProposalModel';

interface Props {
  event: EnrichedVersionUpgradeProposalModel;
  disabled: boolean;
  tooltip: string;
  onSubmit: (comment: string) => Promise<boolean>;
}

const RejectAction: React.FC<Props> = ({ event, disabled, tooltip, onSubmit }) => {
  const [open, setOpen] = useState<boolean>(false);

  const handleSubmit = async (comment: string) => {
    const rejected = await onSubmit(comment);
    if (rejected) {
      setOpen(false);
    }
  };

  return (
    <>
      <Tooltip title={tooltip}>
        <span>
          <Button variant="outlined" color="error" onClick={() => setOpen(true)} disabled={disabled} sx={styles.rejectButton}>
            Reject
          </Button>
        </span>
      </Tooltip>
      {open && <RejectModal event={event} onClose={() => setOpen(false)} onSubmit={handleSubmit} />}
    </>
  );
};

export default RejectAction;
