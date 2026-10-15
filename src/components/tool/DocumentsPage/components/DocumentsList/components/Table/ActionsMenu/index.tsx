import React, { useRef, useState } from 'react';
import { Button, Menu, MenuItem, Tooltip } from '@mui/material';
import { Edit, MoreVert } from '@mui/icons-material';
import ChangeHistoryDialog from './components/ChangeHistoryDialog';
import PushDocumentDialog from './components/PushDocumentDialog';
import DeleteDocumentDialog from './components/DeleteDocumentDialog';
import AddTitlesDialog from './components/AddTitlesDialog';
import { DocumentTypesModel } from '../../../../../../../../models/DocumentTypesModel';

interface Props {
  document: DocumentTypesModel;
  onEditDocument: (document: DocumentTypesModel) => void;
  onRefetch: () => void;
}

const ActionsMenu: React.FC<Props> = ({ document, onEditDocument, onRefetch }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleClose = () => {
    setAnchorEl(null);
    triggerRef.current?.blur();
  };

  const handleEditClick = (e: React.MouseEvent<HTMLLIElement>) => {
    e.stopPropagation();
    onEditDocument(document);
    handleClose();
  };

  return (
    <>
      <Tooltip title="More actions">
        <Button
          ref={triggerRef}
          color="primary"
          size="small"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setAnchorEl(e.currentTarget);
          }}
          sx={{ minWidth: 'auto', p: { xs: 0.5, sm: 1 } }}
        >
          <MoreVert fontSize="small" />
        </Button>
      </Tooltip>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        disablePortal={false}
        disableScrollLock={true}
        onClick={(e) => e.stopPropagation()}
        slotProps={{
          paper: {
            sx: {
              maxHeight: '400px',
              minWidth: '200px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            },
          },
        }}
      >
        <MenuItem onClick={handleEditClick} sx={{ fontSize: '0.875rem' }}>
          <Edit sx={{ color: 'primary', mr: 1, fontSize: '1.25rem' }} />
          Edit Document
        </MenuItem>
        <ChangeHistoryDialog document={document} onCloseMenu={handleClose} />
        <PushDocumentDialog document={document} onCloseMenu={handleClose} />
        <DeleteDocumentDialog document={document} onCloseMenu={handleClose} onDeleted={onRefetch} />
        <AddTitlesDialog document={document} onCloseMenu={handleClose} onSaved={onRefetch} />
      </Menu>
    </>
  );
};

export default ActionsMenu;
