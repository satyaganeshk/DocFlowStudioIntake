import React, { useState } from 'react';
import { Button, Stack, Typography, Box, Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import { ModifiedJsonBodyModel, ValidationRule, VersionPageModel } from '../../models/VersionPageModel';
import { updatePageByUId } from '../../functions/pageFunctions/updatePageByUId';
import ConfirmationDialog from '../ui/ConfirmationDialog';
import { useTabStore } from '../../store/useStore';
import { requestChange } from '../../functions/pageFunctions/requestChange';
// import { approvePage } from "../../functions/pageFunctions/approvePage";
// import { regenerateJsonBodyfromOpenAi } from "../../functions/jsonFunctions/regenerateJsonBodyfromOpenAi";
import { useSnackbar } from '../ui/SnackbarProvider';
import { addCustomPrompt } from '../../functions/promptFunctions/addCustomPrompt';
import FormDialog from '../ui/FormDialog';
import { usePermissions } from '../../hooks/usePermissions';

interface PageHeaderProps {
  title: string;
  prevPage: VersionPageModel;
  nextPage: VersionPageModel;
  goToPage: (pageId: string, pageNumber: number) => void;
  currentPage: number;
  totalPages: number;
  validationRules: ValidationRule[];
  currentPageData: VersionPageModel[];
  jsonContent: string;
  refreshKey: number;
  setRefreshKey: React.Dispatch<React.SetStateAction<number>>;
  handleRemap: () => void;
  additionalDocumentType?: React.ReactNode;
  saveRulesNoRefresh?: (successMessage?: string) => Promise<boolean>;
  hasUnsavedChanges?: boolean;
  isSaving?: boolean;
}

const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  prevPage,
  nextPage,
  currentPage,
  totalPages,
  goToPage,
  currentPageData,
  validationRules,
  refreshKey,
  setRefreshKey,
  handleRemap,
  jsonContent, // Added setJsonContent prop
  additionalDocumentType,
  saveRulesNoRefresh,
  hasUnsavedChanges,
  isSaving,
}) => {
  const navigate = useNavigate();
  const { fetchVersionPages } = useTabStore();
  const { showSnackbar } = useSnackbar();
  const { hasPermission } = usePermissions();
  const [customPrompt, setCustomPrompt] = useState(currentPageData[currentPage - 1].customPrompt || '');
  const [rejectionDialogOpen, setRejectionDialogOpen] = useState(false);
  const [openAddCustomDialog, setOpenAddCustomDialog] = useState(false);
  const [openSubmitDialog, setOpenSubmitDialog] = useState(false);
  const [openExtractionJsonDialog, setOpenExtractionJsonDialog] = useState(false);
  const [isSubmitDisabled, setIsSubmitDisabled] = useState(false);
  const [navConfirmDialogOpen, setNavConfirmDialogOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<{ pageId: string; pageNumber: number } | null>(null);

  const handleAddCustomPrompt = async (formData: Record<string, any>) => {
    try {
      setIsSubmitDisabled(true);
      const response: { data: VersionPageModel } = await addCustomPrompt(currentPageData[currentPage - 1].uId, formData['customPrompt'].trim(), currentPageData[currentPage - 1].stateUId);
      setCustomPrompt(response.data.customPrompt);
      showSnackbar(`Custom prompt added successfully for Page Number ${currentPageData[currentPage - 1].pageNumber}`, 'success');
      setOpenAddCustomDialog(false);
      setIsSubmitDisabled(false);
    } catch (error) {
      console.error('Error saving JSON:', error);
      showSnackbar('Failed to add custom prompt. Please try again', 'error');
      setOpenAddCustomDialog(false);
      setIsSubmitDisabled(false);
    }
  };

  function validateModifiedJsonBody(json: ModifiedJsonBodyModel): boolean {
    json.fields.forEach((field, index) => {
      for (const key in field) {
        if (field[key as keyof ValidationRule] === '') {
          console.error(`Error: Field "${key}" is empty in field at index ${index}.`);
          return false;
        }
      }
    });
    return true;
  }
  // when i click on the show extraction json button, i want to open a dialog box with the extraction json which is in the currentPageData[currentPage - 1].extractionJson and it must not be disabled
  const handleSave = async (uid: string, stateUId: string) => {
    try {
      if (!validateModifiedJsonBody({ fields: validationRules })) {
        showSnackbar('Error saving Validation rules!', 'error');
        showSnackbar('Fields cannot be empty!', 'error');
        console.error('Validation failed. Please check fields.');
        setOpenSubmitDialog(false);
        return;
      } else {
        const response = await updatePageByUId(uid, JSON.stringify({ fields: validationRules }), stateUId);
        if (response) {
          showSnackbar('Changes saved successfully', 'success');
          setOpenSubmitDialog(false);
          fetchVersionPages(currentPageData[currentPage - 1].pdfDocumentUId, currentPageData[currentPage - 1].stateUId);
        }
      }
    } catch (error) {
      console.error('Error fetching documents:', error);
      setOpenSubmitDialog(false);
      showSnackbar("Couldn't save changes. Please try again", 'error');
    }
  };

  const handleRejectionConfirm = async (reason: string) => {
    try {
      const response = await requestChange(currentPageData[currentPage - 1].uId, JSON.parse(jsonContent), reason, currentPageData[currentPage - 1].stateUId);
      if (response) {
        showSnackbar('Page rejected successfully', 'success');
        fetchVersionPages(currentPageData[currentPage - 1].pdfDocumentUId, currentPageData[currentPage - 1].stateUId);
      } else {
        showSnackbar('Failed to reject page', 'error');
      }
    } catch (error) {
      console.error('Error rejecting page:', error);
      showSnackbar("Couldn't reject page. Please try again", 'error');
    } finally {
      setRejectionDialogOpen(false);
    }
  };

  const handleNavigate = (pageId: string, pageNumber: number) => {
    if (hasUnsavedChanges && saveRulesNoRefresh) {
      setPendingNavigation({ pageId, pageNumber });
      setNavConfirmDialogOpen(true);
    } else {
      goToPage(pageId, pageNumber);
      setRefreshKey((k) => k + 1);
      handleRemap();
    }
  };

  const handleNavConfirm = async () => {
    if (!pendingNavigation || !saveRulesNoRefresh) {
      return;
    }
    const saved = await saveRulesNoRefresh('Saved successfully');
    setNavConfirmDialogOpen(false);
    if (saved || !hasUnsavedChanges) {
      goToPage(pendingNavigation.pageId, pendingNavigation.pageNumber);
      setRefreshKey((k) => k + 1);
      handleRemap();
    }
    setPendingNavigation(null);
  };

  const handleNavDiscard = () => {
    if (!pendingNavigation) {
      return;
    }
    setNavConfirmDialogOpen(false);
    goToPage(pendingNavigation.pageId, pendingNavigation.pageNumber);
    setRefreshKey((k) => k + 1);
    handleRemap();
    setPendingNavigation(null);
  };

  return (
    <>
      <div key={refreshKey} className="mb-6 flex justify-between items-center">
        <div className="flex items-center">
          <Button variant="outlined" size="small" onClick={() => navigate(`/versions/${currentPageData[currentPage - 1].pdfDocumentUId}/pages/${currentPageData[currentPage - 1].stateUId}`)} startIcon={<ArrowBackIcon fontSize="small" />} sx={{ mr: 2 }}>
            Back
          </Button>
          <Box display="flex" flexDirection="column" gap={0.5}>
            <Typography variant="h5" style={{ color: 'black' }} fontWeight={600}>
              {title}
            </Typography>
            {additionalDocumentType}
          </Box>
        </div>
        {/* Navigation Controls */}
        <Stack direction="row" spacing={2} mb={2}>
          <Button
            variant="outlined"
            onClick={async () => {
              handleNavigate(prevPage!.pdfDocumentUId, currentPage - 1);
            }}
            disabled={1 >= currentPage}
          >
            Previous Page
          </Button>
          <Button variant="contained" disabled>
            {currentPage}
          </Button>
          <Button
            variant="outlined"
            onClick={async () => {
              handleNavigate(nextPage!.pdfDocumentUId, currentPage + 1);
            }}
            disabled={currentPage >= totalPages}
          >
            Next Page
          </Button>
          <Stack direction="row" spacing={2}>
            {hasPermission('customPrompt') && (
              <Button
                variant="outlined"
                onClick={() => setOpenAddCustomDialog(true)}
                sx={{
                  borderColor: 'success.main',
                  color: 'success.main',
                  '&:hover': {
                    backgroundColor: 'success.main',
                  },
                }}
              >
                <Box display="flex" alignItems="center" gap={1}>
                  <AutoFixHighIcon />
                  Add Custom Prompt
                </Box>
              </Button>
            )}
            <Button
              variant="outlined"
              onClick={() => setOpenExtractionJsonDialog(true)}
              sx={{
                borderColor: 'success.main',
                color: 'success.main',
                '&:hover': {
                  backgroundColor: 'success.main',
                },
              }}
            >
              <Box display="flex" alignItems="center" gap={1}>
                Show Extraction JSON
              </Box>
            </Button>
          </Stack>
        </Stack>
      </div>
      <ConfirmationDialog isRejection={true} open={rejectionDialogOpen} onClose={() => setRejectionDialogOpen(false)} onConfirm={handleRejectionConfirm} title="Rejection Reason" description="Please provide a reason for the rejection:" />
      <ConfirmationDialog isRejection={false} open={openSubmitDialog} onClose={() => setOpenSubmitDialog(false)} onConfirm={() => handleSave(currentPageData[currentPage - 1].uId, currentPageData[currentPage - 1].stateUId)} title="Submit Page" description="Are you sure you want to submit the page? This cannot be reverted!" />
      <FormDialog
        open={openAddCustomDialog}
        title={'Add Custom Prompt For Page'}
        fields={[
          {
            name: 'customPrompt',
            label: 'Custom Prompt',
            type: 'textarea',
            value: customPrompt,
            required: false,
          },
        ]}
        formData={{ customPrompt: customPrompt }}
        onClose={() => {
          setOpenAddCustomDialog(false);
          setIsSubmitDisabled(false);
        }}
        onSubmit={handleAddCustomPrompt}
        submitButtonDisabled={isSubmitDisabled}
      />
      <FormDialog
        open={openExtractionJsonDialog}
        title={'Extraction JSON'}
        isJson={true}
        fields={[
          {
            name: 'extractionJson',
            label: 'Extraction JSON',
            type: 'json',
            value: (() => {
              try {
                // Handle double-escaped JSON format
                let content = jsonContent || '{}';

                // First, try to parse it as a regular JSON string
                let parsed = JSON.parse(content);

                // If the parsed result is still a string, parse it again
                if (typeof parsed === 'string') {
                  parsed = JSON.parse(parsed);
                }

                return JSON.stringify(parsed, null, 2);
              } catch (error) {
                // If parsing fails, return the original content
                return jsonContent || '{}';
              }
            })(),
            required: false,
            readOnly: true,
          },
        ]}
        formData={{
          extractionJson: (() => {
            try {
              // Handle double-escaped JSON format
              let content = jsonContent || '{}';

              // First, try to parse it as a regular JSON string
              let parsed = JSON.parse(content);

              // If the parsed result is still a string, parse it again
              if (typeof parsed === 'string') {
                parsed = JSON.parse(parsed);
              }

              return JSON.stringify(parsed, null, 2);
            } catch (error) {
              // If parsing fails, return the original content
              return jsonContent || '{}';
            }
          })(),
        }}
        onClose={() => setOpenExtractionJsonDialog(false)}
        onSubmit={() => setOpenExtractionJsonDialog(false)}
      />
      <Dialog open={navConfirmDialogOpen} onClose={() => setNavConfirmDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Unsaved Changes</DialogTitle>
        <DialogContent>
          <Typography>You have unsaved changes. Do you want to save before navigating?</Typography>
        </DialogContent>
        <DialogActions>
          {!isSaving && (
            <Button onClick={() => setNavConfirmDialogOpen(false)} color="inherit">
              Cancel
            </Button>
          )}
          {!isSaving && (
            <Button onClick={handleNavDiscard} color="warning">
              Discard
            </Button>
          )}
          <Button onClick={handleNavConfirm} variant="contained" color="primary">
            {isSaving ? <CircularProgress size={20} sx={{ color: 'white', width: '20px', height: '20px' }} /> : 'Save and Navigate'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default PageHeader;
