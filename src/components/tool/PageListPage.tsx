import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGlobalStore, useTabStore } from '../../store/useStore';
import MainLayout from '../layout/Layout';
import { Box, Button, Tab, Tabs, Typography } from '@mui/material';
import TabPage from './TabPage';
import FormDialog from '../ui/FormDialog';
import { FieldConfig } from '../../models/FieldConfig';
import { useSnackbar } from '../ui/SnackbarProvider';
import { CallSplit } from '@mui/icons-material';
import ConfirmationDialog from '../ui/ConfirmationDialog';
import { approvePdfDocumentVersion } from '../../functions/versionFunctions/approveDocument';
import { LoadingPageList } from '../ui/AllSkeletionList';
import { splitPdfDocumentVersion } from '../../functions/versionFunctions/splitPdfDocumentVersion';
import { normalizeRoleToString } from '../../utils/roleHelpers';

const PageListPage: React.FC = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<0 | 1>(0);
  const [confirmationDialogOpen, setConfirmationDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { showSnackbar } = useSnackbar();
  const { versionId, stateId } = useParams<{ versionId: string; stateId: string }>();
  const [splitDialogOpen, setSplitDialogOpen] = useState(false);
  const [sameVersion, setSameVersion] = useState('yes');

  const { currentVersion, pages, currentStateUid, versions, currentState, currentDocument, setCurrentVersion, setCurrentPage, setCurrentStateUid, setCurrentState, setCurrentDocument, setDocumentMetadata, fetchDocumentVersions, fetchVersionPages, isLoading: tabIsLoading } = useTabStore();

  const { userFromApi, states, isLoading: globalIsLoading, fetchStates, fetchValidationRules } = useGlobalStore();

  // Reset context when navigating to a different version/state
  // This prevents stale page data from previous contexts
  useEffect(() => {
    // Clear pages when version or state changes to prevent showing stale data
    return () => {
      if (versionId && stateId) {
        setDocumentMetadata(null);
      }
    };
  }, [versionId, stateId, setDocumentMetadata]);

  useEffect(() => {
    if (!userFromApi) {
      navigate('/login');
    }
  }, [userFromApi, navigate]);

  useEffect(() => {
    fetchValidationRules();
  }, [fetchValidationRules]);

  useEffect(() => {
    if (versionId && stateId) {
      setCurrentVersion(currentVersion);
      setCurrentStateUid(stateId);
      fetchVersionPages(versionId, stateId);
    }
  }, [versionId, stateId, currentVersion, setCurrentVersion, setCurrentStateUid, fetchVersionPages]);

  const handlePageSelect = (pageId: string, pageNumber: number) => {
    setCurrentPage(pageNumber);
    if (tab === 0) {
      navigate(`/pages/${pageId}/${pageNumber}/editor`);
    } else {
      navigate(`/pages/${pageId}/${pageNumber}/testEditor`);
    }
  };

  // Function to clear metadata and navigate to test editor
  const handleTestValidationRules = () => {
    // Clear any existing document metadata to prevent showing stale data
    setDocumentMetadata(null);
    // Navigate to test editor with versionId and stateId for shared link
    navigate(`/test-editor/${versionId}/${stateId}`);
  };

  if (!userFromApi) {
    return null;
  }

  const getSplitDocumentFields = () => {
    const baseFields: FieldConfig[] = [
      {
        name: 'splitFromPageNumber',
        label: 'Split From Page Number',
        type: 'number',
        required: true,
        validation: {
          min: 1,
        },
      },
      {
        name: 'sameVersion',
        label: 'You want this version in same document? ',
        type: 'radio',
        required: true,
        options: [
          { label: 'Yes', value: 'yes' },
          { label: 'No', value: 'no' },
        ],
      },
      {
        name: 'versionName',
        label: 'Version Name',
        type: 'text',
        required: true,
      },
    ];

    // Add document name field only if "No" is selected
    if (sameVersion === 'no') {
      baseFields.push({
        name: 'documentTypeName',
        label: 'Document Name',
        type: 'text',
        required: true,
      });
    }

    return baseFields;
  };

  const handleConfirm = async () => {
    try {
      const response = await approvePdfDocumentVersion(versionId || '', pages[0].stateUId, location.href);
      if (response.data) {
        setConfirmationDialogOpen(false);
        showSnackbar('Document approved successfully!', 'success');
      }
    } catch (error) {
      showSnackbar('Document approved unsuccessfull!', 'error');
    }
  };

  const handleSplitDocumentSubmit = async (formData: Record<string, any>) => {
    try {
      setLoading(true);

      // Prepare payload matching your API structure
      const payload = {
        uId: versionId, // Current version ID
        stateUId: pages[0]?.stateUId || stateId,
        splitFromPageNumber: parseInt(formData.splitFromPageNumber),
        versionName: formData.versionName,
        documentTypeUId: pages[0]?.pdfDocumentTypeUid,
        ...(formData.sameVersion === 'no' && {
          documentTypeName: formData.documentTypeName,
          documentTypeUId: '', // If you want to create a new document type
          // You might need to generate a new one
        }),
      };

      // Call your API endpoint here
      const response = await splitPdfDocumentVersion(payload);
      if (response) {
        showSnackbar('Document split successfully!', 'success');
        setSplitDialogOpen(false);
      } else {
        showSnackbar('Failed to split document. Please try again.', 'error');
        setSplitDialogOpen(false);
        return;
      }
      // Refresh the page list or redirect as needed
      fetchVersionPages(versionId || pages[0]?.pdfDocumentUId || '', stateId || pages[0].stateUId);
    } catch (error) {
      console.error('Error splitting document:', error);
      showSnackbar('Failed to split document. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };
  const handleSplitFormChange = (fieldName: any, value: any) => {
    if (fieldName === 'sameVersion') {
      setSameVersion(value);
    }
  };

  const roleNames = (() => {
    if (!userFromApi) return [];
    const rolesInput = userFromApi.roleEntities ?? userFromApi.role ?? userFromApi.roles ?? userFromApi.currentRole;
    const rolesArray = Array.isArray(rolesInput) ? rolesInput : rolesInput ? [rolesInput] : [];
    return rolesArray.map((role) => normalizeRoleToString(role));
  })();

  const hasRole = (roleCode: string) => roleNames.includes(roleCode);

  useEffect(() => {
    if (!userFromApi || !versionId) return;
    if (states.length === 0) {
      const roleForFetch = normalizeRoleToString(userFromApi.roleEntity ?? userFromApi.currentRole ?? userFromApi.role);
      fetchStates(roleForFetch, userFromApi.uId);
    }
    let version = versions.find((v) => v.uId === versionId);
    if (!version && pages.length > 0) {
      fetchDocumentVersions(pages[0].pdfDocumentTypeUid, pages[0].stateUId);
      return;
    }
    if (version) {
      if (currentVersion !== version.versionNumber) {
        setCurrentVersion(version.versionNumber);
      }
      if (!currentDocument && version.pdfDocumentUId) {
        setCurrentDocument(version.pdfDocumentUId);
      }
      if (!currentStateUid) {
        // Use stateId from URL params as primary source, fallback to version.stateUId
        const stateToUse = stateId || version.stateUId;
        if (stateToUse) {
          setCurrentStateUid(stateToUse);
        }
      }
      if (!currentState && version.stateUId) {
        const stateName = states.find((state) => state.uId === version.stateUId)?.stateName;
        if (stateName) {
          setCurrentState(stateName);
        }
      }
    }
  }, [userFromApi, versionId, versions, states, pages, currentVersion, currentDocument, currentStateUid, currentState]);
  if (tabIsLoading || globalIsLoading) {
    return <LoadingPageList />;
  }
  if (!userFromApi) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
        <Typography variant="h5" style={{ color: 'black' }} fontWeight={600}>
          Please login to access this page
        </Typography>
      </Box>
    );
  }

  const currentVersionData = versions.find((v) => v.uId === versionId);

  return (
    <MainLayout>
      <Box display="flex" justifyContent="space-between" m={2} flexDirection="column">
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h5" style={{ color: 'black' }} fontWeight={600}>
            {`${pages[0]?.documentName ?? ''} : Version ${currentVersion} - Pages`}
          </Typography>
          <Box display="flex" flexDirection="row" gap={2}>
            <>
              <Button
                variant="outlined"
                sx={{
                  border: 1,
                  borderColor: 'var(--success-main)',
                  color: 'var(--success-main)',
                  '&:hover': {
                    backgroundColor: 'var(--success-main)',
                    color: 'var(--common-white)',
                    borderColor: 'var(--common-white)',
                  },
                }}
                onClick={handleTestValidationRules}
              >
                Test the Validation Rules
              </Button>
              {!currentVersionData?.isAiTrainedVersion && (
                <Button variant="outlined" color="error" onClick={() => setSplitDialogOpen(true)}>
                  <CallSplit /> Split Document Version
                </Button>
              )}
            </>
          </Box>
        </Box>

        <Tabs
          value={tab}
          onChange={(_e, newValue) => setTab(newValue)}
          sx={{
            display: 'flex',
            padding: 0.5,
            marginBottom: 2,
            bgcolor: 'var(--grey-200)',
            width: pages[0]?.actualdocumentImagePath === '' || hasRole('cca') ? '17rem' : '32rem',
            borderRadius: '10px',
            color: 'var(--primary-dark)',
            '& .MuiTabs-indicator': {
              display: 'none',
            },
          }}
        >
          <Tab
            label="Prepare Model Extraction"
            onClick={() => setTab(0)}
            sx={{
              borderRadius: '5px',
              minHeight: '2rem',
              minWidth: '4.5rem',
              bgcolor: tab === 0 ? 'var(--common-white)' : 'var(--grey-200)',
              margin: 0.2,
            }}
          />
          {pages[0]?.actualdocumentImagePath !== '' && !hasRole('cca') && !hasRole('tra') && (
            <Tab
              label="Verify Model Extraction"
              onClick={() => setTab(1)}
              sx={{
                borderRadius: '5px',
                minHeight: '2rem',
                minWidth: '9rem',
                bgcolor: tab === 1 ? 'var(--common-white)' : 'var(--grey-200)',
                margin: 0.2,
              }}
            />
          )}
        </Tabs>
        <TabPage handlePageSelect={handlePageSelect} tab={tab} />
      </Box>
      <ConfirmationDialog isRejection={false} open={confirmationDialogOpen} onClose={() => setConfirmationDialogOpen(false)} onConfirm={handleConfirm} title="Approve Document" description="Are you sure you want to approve the document?" />
      <FormDialog
        open={splitDialogOpen}
        title="Split Document Version"
        fields={getSplitDocumentFields()}
        onClose={() => {
          setSplitDialogOpen(false);
          setSameVersion('yes'); // Reset to default
        }}
        onSubmit={handleSplitDocumentSubmit}
        formData={{
          sameVersion: sameVersion, // Pre-populate the radio selection
        }}
        loading={loading}
        // Add custom onChange handler to track radio changes
        onFieldChange={handleSplitFormChange}
      />
    </MainLayout>
  );
};

export default PageListPage;
