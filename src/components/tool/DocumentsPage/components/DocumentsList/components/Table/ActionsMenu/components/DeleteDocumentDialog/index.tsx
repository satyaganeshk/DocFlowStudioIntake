import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { MenuItem } from '@mui/material';
import { Delete } from '@mui/icons-material';
import DeleteDialog from '../../../../../../../../../ui/DeleteDailog';
import { useSnackbar } from '../../../../../../../../../ui/SnackbarProvider';
import { usePermissions } from '../../../../../../../../../../hooks/usePermissions';
import { deletePdfDocumentTypeById } from '../../../../../../../../../../functions/documentFunctions/deletePdfDocumentTypeById';
import { DocumentTypesModel } from '../../../../../../../../../../models/DocumentTypesModel';

interface Props {
  document: DocumentTypesModel | null;
  onCloseMenu?: () => void;
  onDeleted: () => void;
}

const DeleteDocumentDialog: React.FC<Props> = ({ document, onCloseMenu, onDeleted }) => {
  const { stateId } = useParams<{ stateId: string }>();
  const { showSnackbar } = useSnackbar();
  const { hasPermission } = usePermissions();
  const [open, setOpen] = useState<boolean>(false);

  const handleClose = () => {
    setOpen(false);
    onCloseMenu?.();
  };

  const handleConfirm = async () => {
    if (!document) return;
    try {
      const response = await deletePdfDocumentTypeById(document.uId, stateId || '');
      if (response) {
        showSnackbar('Version deleted successfully', 'success');
        setOpen(false);
        onCloseMenu?.();
        onDeleted();
      } else {
        showSnackbar("Couldn't delete version. Please try again", 'error');
      }
    } catch (error) {
      console.error('Error deleting version:', error);
      showSnackbar("Couldn't delete version. Please try again", 'error');
    }
  };

  return (
    <>
      <MenuItem disabled={!hasPermission('deleteDocument')} onClick={() => setOpen(true)} sx={{ fontSize: '0.875rem', color: 'error.main' }}>
        <Delete sx={{ color: 'error', mr: 1, fontSize: '1.25rem' }} />
        Delete Document
      </MenuItem>
      <DeleteDialog open={open} onClose={handleClose} onConfirm={handleConfirm} title="Confirm Delete" description="Are you sure you want to delete this version? This action cannot be undone." />
    </>
  );
};

export default DeleteDocumentDialog;
