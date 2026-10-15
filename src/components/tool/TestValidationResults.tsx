import { Box } from '@mui/material';
import { useRef, useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import TestHeader from '../test-editor/TestHeader';
import PdfDocContainer from '../test-editor/PdfViewer';
import MainLayout from '../layout/Layout';
import JsonContainer from '../test-editor/JsonContainer';
import SkySlopeTransactionDisplay from '../test-editor/SkySlopeTransactionDisplay';
import SkyFormDialog from '../ui/skyslopeDialogBox';
import { getDocumentMetaDataByDocumentUId } from '../../functions/versionFunctions/getDocumentMetaDataByDocumentUId';
import { useGlobalStore, useTabStore } from '../../store/useStore';
import { normalizeRoleToString } from '../../utils/roleHelpers';

const TestValidationResults = () => {
  const { versionId, stateUId } = useParams<{ versionId: string; stateUId: string }>();
  const pdfRef = useRef<HTMLDivElement>(null);
  const jsonRef = useRef<HTMLDivElement>(null);
  const [numPages, setNumPages] = useState<number | null>(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [showSkySlope, setShowSkySlope] = useState(false);
  const [loading, setLoading] = useState(true);

  const { documentMetadata, setDocumentMetadata, setCurrentDocumentVersionUid, setCurrentStateUid, setCurrentState, setCurrentDocument, setCurrentVersion, versions, documents, pages, fetchDocumentVersions, fetchDocumentTypes, fetchVersionPages } = useTabStore();

  const { states, fetchStates, userFromApi } = useGlobalStore();

  // Handle store updates when data is available
  function parseBoolean(value: string | null) {
    return String(value).toLowerCase() === 'true';
  }
  const isTransactionDocument = parseBoolean(sessionStorage.getItem('isTransactionDocument'));

  // Reset tab state when navigating to a different document/version
  // This prevents stale data from previous document contexts
  useEffect(() => {
    return () => {
      // Cleanup on unmount or when versionId/stateUId changes
      if (versionId && stateUId) {
        // Only reset metadata, not the entire tab state, to preserve navigation context
        setDocumentMetadata(null);
      }
    };
  }, [versionId, stateUId, setDocumentMetadata]);

  useEffect(() => {
    if (versionId && stateUId && states.length > 0) {
      // Set the current state name for breadcrumbs
      const currentStateData = states.find((state) => state.uId === stateUId);
      if (currentStateData) {
        setCurrentState(currentStateData.stateName);
      }
    }
  }, [versionId, stateUId, states, setCurrentState]);

  // Handle version and document updates when data is available
  useEffect(() => {
    if (versionId && versions.length > 0) {
      const currentVersionData = versions.find((v) => v.uId === versionId);
      if (currentVersionData) {
        setCurrentDocument(currentVersionData.pdfDocumentUId);
        setCurrentVersion(currentVersionData.versionNumber);
      }
    }
  }, [versionId, versions, setCurrentDocument, setCurrentVersion]);

  // Set the current version and state from URL params and fetch data
  useEffect(() => {
    const fetchDocumentMetadata = async () => {
      if (!versionId || !stateUId || !userFromApi) {
        console.warn('Required parameters not available:', { versionId, stateUId, userFromApi: !!userFromApi });
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Set the current version and state in the store
        setCurrentDocumentVersionUid(versionId);
        setCurrentStateUid(stateUId);

        // Fetch states if not available (needed for breadcrumbs)
        if (states.length === 0) {
          const roleForFetch = normalizeRoleToString(userFromApi.roleEntity ?? userFromApi.currentRole ?? userFromApi.role);
          await fetchStates(roleForFetch, userFromApi.uId);
        }

        // Fetch documents if not available (needed for breadcrumbs)
        if (documents.length === 0) {
          await fetchDocumentTypes({
            page: 1,
            pageSize: 10,
            Searchquery: '',
            filter: {
              uId: stateUId,
            },
          });
        }

        // Fetch versions if not available (needed for breadcrumbs)
        if (versions.length === 0 && documents.length > 0) {
          for (const doc of documents) {
            try {
              await fetchDocumentVersions(doc.uId, stateUId);
            } catch (error) {
              console.warn(`Failed to fetch versions for document ${doc.uId}:`, error);
            }
          }
        }

        // Fetch the validation results
        const response = await getDocumentMetaDataByDocumentUId(versionId, stateUId);
        if (response) {
          setDocumentMetadata(response);
          setNumPages(response.totalPage);
        }

        await fetchVersionPages(versionId, stateUId);
      } catch (error) {
        console.error('Error fetching document metadata:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDocumentMetadata();
  }, [versionId, stateUId, userFromApi?.uId]); // Simplified dependencies

  const onPdfScroll = () => {
    // Handle PDF scroll events if needed
  };

  // Refresh metadata function with retry logic
  const handleRefreshMetadata = useCallback(async () => {
    if (!versionId || !stateUId) {
      console.warn('Missing parameters for metadata refresh');
      return;
    }

    try {
      setLoading(true);

      const response = await getDocumentMetaDataByDocumentUId(versionId, stateUId);
      if (response) {
        setDocumentMetadata(response);
        setNumPages(response.totalPage);
      }
      await fetchVersionPages(versionId, stateUId);
    } catch (error) {
      console.error('Error refreshing metadata:', error);
    } finally {
      setLoading(false);
    }
  }, [versionId, stateUId, setDocumentMetadata, fetchVersionPages]);

  return (
    <MainLayout>
      <Box display="flex" flexDirection="column" height="calc(100vh - 64px)" padding={2} gap={2}>
        {/* Header */}
        <Box flexShrink={0}>
          <TestHeader title={documentMetadata?.documentName || 'Loading.....'} url={documentMetadata?.fileUrl || ''} pdfDocumentUId={documentMetadata?.pdfDocumentUId || ''} onEditSkySlope={() => setShowSkySlope(!showSkySlope)} isSkySlopeOpen={showSkySlope} status={documentMetadata?.status} escalatedOn={documentMetadata?.esclatedOn} escalatedBy={documentMetadata?.esclatedBy} escalationComment={documentMetadata?.comment} actualSampleTestedOn={documentMetadata?.actualSampleTestedOn} JiraEscationCardLink={documentMetadata?.JiraEscationCardLink} JiraApprovalCardLink={documentMetadata?.JiraApprovalCardLink} />
        </Box>

        {/* Main Content */}
        <Box display="flex" flex={1} overflow="hidden">
          {/* Left: SkySlope Transaction Details */}
          <Box flex={1.4} overflow="auto" height="100%" minWidth={0} borderRight="1px solid #ccc">
            <SkySlopeTransactionDisplay documentMetadata={documentMetadata} />
          </Box>

          {/* Middle: PDF Viewer */}
          <Box ref={pdfRef} flex={3.75} overflow="auto" height="100%" minWidth={0} borderRight="1px solid #ccc">
            {documentMetadata?.fileUrl ? (
              <PdfDocContainer documentMetadata={documentMetadata} pdfRef={pdfRef} file={documentMetadata.fileUrl} numPages={numPages} setNumPages={setNumPages} onScroll={onPdfScroll} setCurrentPage={setCurrentPage} pages={pages} />
            ) : (
              <Box
                sx={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#666',
                  fontSize: '1.1rem',
                  padding: '25px',
                }}
              >
                {loading ? 'Loading document...' : 'No Actual Document was uploaded. Click on the Upload Actual Document button to upload the actual document.'}
              </Box>
            )}
          </Box>

          {/* Right: Validation Test Results or SkySlope Dialog */}
          <Box
            ref={jsonRef}
            flex={1.5}
            marginLeft={1}
            overflow="auto"
            sx={{
              '&::-webkit-scrollbar': { display: 'none' },
            }}
            minWidth={0}
          >
            {showSkySlope ? <SkyFormDialog onClose={() => setShowSkySlope(false)} /> : <JsonContainer jsonRef={jsonRef} currentPage={currentPage} documentMetadata={documentMetadata} loading={loading} actualSampleTestedOn={documentMetadata?.actualSampleTestedOn} url={documentMetadata?.fileUrl} showTabbedView={isTransactionDocument} onRefreshMetadata={handleRefreshMetadata} />}
          </Box>
        </Box>
      </Box>
    </MainLayout>
  );
};

export default TestValidationResults;
