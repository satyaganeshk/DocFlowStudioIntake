import React, { useState } from 'react';
import { MenuItem } from '@mui/material';
import { AddTask } from '@mui/icons-material';
import DocumentDialogBox from '../../../../../../../../../ui/AddTitlesDialogBox';
import { useSnackbar } from '../../../../../../../../../ui/SnackbarProvider';
import { updatePdfDocumentTitle } from '../../../../../../../../../../functions/documentFunctions/updatePdfDocumentTitle';
import { DocumentTypesModel, UpdateTitles } from '../../../../../../../../../../models/DocumentTypesModel';

interface Props {
  document: DocumentTypesModel | null;
  onCloseMenu?: () => void;
  onSaved: () => void;
}

const AddTitlesDialog: React.FC<Props> = ({ document, onCloseMenu, onSaved }) => {
  const { showSnackbar } = useSnackbar();
  const [open, setOpen] = useState<boolean>(false);

  const handleClose = () => {
    setOpen(false);
    onCloseMenu?.();
  };

  const handleSubmit = async (data: UpdateTitles) => {
    try {
      const response = await updatePdfDocumentTitle(data);
      if (response) {
        showSnackbar('Version titles added successfully', 'success');
        onSaved();
      } else {
        showSnackbar("Couldn't add titles to version. Please try again", 'error');
      }
    } catch (error) {
      console.error('Error adding titles to version:', error);
      showSnackbar("Couldn't titles in version. Please try again", 'error');
    }
  };

  return (
    <>
      <MenuItem onClick={() => setOpen(true)} sx={{ fontSize: '0.875rem' }}>
        <AddTask sx={{ color: 'primary', mr: 1, fontSize: '1.25rem' }} />
        Add Titles
      </MenuItem>
      <DocumentDialogBox
        open={open}
        title={document?.documentName || 'Add Document Title'}
        onClose={handleClose}
        formData={{
          uId: document?.uId ?? '',
          stateUId: document?.stateUId ?? '',
          subTitle: !document?.subTitle || document.subTitle.length === 0 ? ['Subtitle 1', 'Subtitle 2'] : document.subTitle,
          title: document?.title || 'Document Title',
          sla: document?.sla ?? 0,
          possibleTitles: !document?.possibleTitles || document.possibleTitles.length === 0 ? ['Title Option 1', 'Title Option 2'] : document.possibleTitles,
          subtitlePrompt: document?.subtitlePrompt || '',
        }}
        onSubmit={handleSubmit}
      />
    </>
  );
};

export default AddTitlesDialog;
