import { Box, CircularProgress, Typography } from '@mui/material';
import MainLayout from '../layout/Layout';
import JsonEditor from '../page-editor/JsonEditor';
import PageHeader from '../page-editor/PageHeader';
import PageImageViewer from '../page-editor/PageImageViewer';
import ValidationRulesEditor from '../page-editor/ValidationRulesEditor';
import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGlobalStore, useTabStore } from '../../store/useStore';
import { normalizeRoleToString } from '../../utils/roleHelpers';
import { FieldZone, PageExtractionMode, ValidationRule, VersionPageModel } from '../../models/VersionPageModel';
import PageExtractionModeTabs from '../page-editor/PageExtractionModeTabs';
import SearchBar from './SearchBar';
import JsonList from './SuggestionJsonConfig.json';
import { SaveJsonAPi } from '../../functions/jsonFunctions/SaveJsonAPi';
import { useSnackbar } from '../ui/SnackbarProvider';
import LoadingPage from '../ui/AllSkeletionList';
import { getPdfDocumentTypeById } from '../../functions/documentFunctions/getAllPdfDocumentTypes';
import { DocumentTypesModel } from '../../models/DocumentTypesModel';
// import { getDisplayImagePath } from '../../utils/getDisplayImagePath';
import { usePermissions } from '../../hooks/usePermissions';
import { PERMISSIONS } from '../../constants/permissions';
import PageZonesPanel from '../page-editor/PageZonesPanel';
import DeleteDialog from '../ui/DeleteDailog';

const PageEditorPage: React.FC = () => {
  const navigate = useNavigate();
  const { pageId, currentPageNumber, currentDisplayedPage } = useParams<{
    pageId: string;
    currentPageNumber: string;
    currentDisplayedPage: string;
  }>();
  const { pages, currentPage, currentVersion, currentState, currentStateUid, setCurrentVersion, setCurrentStateUid, setCurrentState, setCurrentDocument, setCurrentPage, fetchVersionPages, isLoading: tabIsLoading } = useTabStore();

  const { userFromApi, states, fetchStates, isLoading: globalIsLoading } = useGlobalStore();
  const { hasPermission } = usePermissions();
  const canCropTheImage = hasPermission(PERMISSIONS.CAN_CROP_THE_IMAGE);

  const [jsonContent, setJsonContent] = useState<string>('');
  const [actualJsonContent, setActualJsonContent] = useState<string>('');
  const [validationRules, setValidationRules] = useState<ValidationRule[]>([]);
  const [lockedRuleIds, setLockedRuleIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const isTestEditor = currentDisplayedPage === 'testEditor';
  const [validationExpanded, setValidationExpanded] = useState(true);
  const { showSnackbar } = useSnackbar();
  const [jsonEditorExpanded, setJsonEditorExpanded] = useState(true);
  const [documentType, setDocumentType] = useState<DocumentTypesModel | null>(null);
  const [isTransactionDocument, setIsTransactionDocument] = useState<boolean | null>(null);
  const isSaveInFlightRef = useRef(false);
  const lastSavedVRsRef = useRef<string>('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // Free-form regions drawn on this page's image - not tied to any specific
  // validation rule. PageImageViewer and ValidationRulesEditor are siblings
  // below, so this state (and its save-payload inclusion) lives here.
  const [pageZones, setPageZones] = useState<FieldZone[]>([]);
  // Page-level extraction mode - at most one of the four tabs is selected.
  const [extractionMode, setExtractionMode] = useState<PageExtractionMode | undefined>(undefined);
  // Shared between PageImageViewer and PageZonesPanel so hovering a region
  // in either one highlights it in both.
  const [hoveredZoneIndex, setHoveredZoneIndex] = useState<number | null>(null);
  // "Clear all regions" is destructive and has no undo, so both entry points
  // (the button beside "Draw Region" and PageZonesPanel's "Clear all" link)
  // open this confirmation instead of clearing directly.
  const [clearZonesDialogOpen, setClearZonesDialogOpen] = useState(false);

  // Guards to prevent duplicate API calls (e.g., React Strict Mode double effects)
  const lastFetchedPagesKey = useRef<string | null>(null);
  const lastFetchedDocTypeUid = useRef<string | null>(null);
  const hasRequestedStatesRef = useRef(false);

  // Resizer state
  const [imageViewerWidth, setImageViewerWidth] = useState(40); // percentage
  const [isResizing, setIsResizing] = useState(false);

  // Ref to reset undo/redo in ValidationRulesEditor
  const resetUndoRedoRef = useRef<(() => void) | undefined>(undefined);
  // Add this state to store the API validation rules

  // Directly extract fields from the JSON string
  useEffect(() => {
    if (!userFromApi) {
      navigate('/login');
    }
  }, [userFromApi, navigate]);
  useEffect(() => {
    if (pageId && pages.length > 0 && currentPageNumber !== undefined) {
      mapPageData(pages, currentPageNumber);
    }
  }, [pageId, pages, currentPageNumber, refreshKey]);

  // Utility to convert field names: first word lowercase, rest with original case
  const toSnakeCase = (str: string) => {
    // Split by spaces and handle each word
    const words = str.trim().split(/\s+/);

    if (words.length === 0) return '';

    // First word: lowercase
    const firstWord = words[0].toLowerCase();

    // Rest of the words: keep original case
    const restWords = words.slice(1).map((word) => word);

    // Join with underscores
    return [firstWord, ...restWords].join('_');
  };

  // When loading from backend, ensure fieldData is present
  const mapPageData = (pages: VersionPageModel[], currentPageNumber: string) => {
    const pageIndex = Number(currentPageNumber) - 1;

    if (isNaN(pageIndex) || pageIndex < 0 || pageIndex >= pages.length) {
      setError('Page not found.');
      return;
    }
    const page = pages[pageIndex];
    setCurrentPage(pageIndex);
    setJsonContent(page.jsonBody);
    setActualJsonContent(page.actualJsonBody);
    // Ensure fieldData is always present
    const mappedRules = (page.modifiedJsonBody?.fields || []).map((rule) => ({
      ...rule,
      fieldData: rule.fieldData || (rule.fieldName ? toSnakeCase(rule.fieldName) : ''),
    }));
    setValidationRules(mappedRules);
    setPageZones(page.coordinatesJson || []);
    setExtractionMode(page.extractionMode);
    // Snapshot which rule ids already existed on load/remap — these are locked from
    // editing/deletion for a Transaction Trainer. Rows added or duplicated after this
    // point get fresh ids and aren't in this set, so they stay editable until the next save.
    setLockedRuleIds(new Set(mappedRules.filter((rule) => rule.id).map((rule) => rule.id as string)));

    // Update last-saved snapshot when loading from backend
    const rulesWithFieldData = mappedRules.map((rule) => ({
      ...rule,
      fieldData: rule.fieldData || toSnakeCase(rule.fieldName || ''),
    }));
    // A single combined string just for the "anything changed?" check below -
    // zones/extractionMode are sent to the backend as their OWN separate
    // save parameters (coordinatesJson/extractionMode), not nested in this string.
    lastSavedVRsRef.current = JSON.stringify({ fields: rulesWithFieldData, zones: page.coordinatesJson || [], extractionMode: page.extractionMode });
    setHasUnsavedChanges(false);
    
    setError(null);
  };

  const handleRemap = () => {
    if (pageId && pages.length > 0 && currentPageNumber !== undefined) {
      mapPageData(pages, currentPageNumber);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!pageId) return;

        // Avoid duplicate fetches for the same pageId/refreshKey combo (e.g., Strict Mode)
        const fetchKey = `${pageId}-${refreshKey}`;
        if (lastFetchedPagesKey.current === fetchKey) return;

        lastFetchedPagesKey.current = fetchKey;
        setLoading(true);

        // Always fetch pages when refreshKey changes
        await fetchVersionPages(pageId, currentStateUid || '');
      } catch (err) {
        console.error('Error fetching pages:', err);
        setError('Failed to load pages. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [pageId, refreshKey]);

  // Separate useEffect to handle pages data after it's loaded
  useEffect(() => {
    if (pages.length > 0) {
      setCurrentDocument(pages[0].pdfDocumentTypeUid);
      setCurrentVersion(currentVersion);

      if (states.length === 0 && userFromApi && !hasRequestedStatesRef.current) {
        hasRequestedStatesRef.current = true;
        const roleForFetch = normalizeRoleToString(userFromApi.roleEntity ?? userFromApi.currentRole ?? userFromApi.role);
        fetchStates(roleForFetch, userFromApi.uId);
      }

      const state = states.find((state) => state.uId === pages[0].stateUId)?.stateName;

      if (!currentStateUid) {
        setCurrentStateUid(pages[0].stateUId);
      }
      if (!currentState) {
        setCurrentState(state ?? '');
      }
    }
  }, [pages, currentStateUid, currentVersion, states, userFromApi]);

  // Fetch document type information (single call per docTypeUid)
  const firstPageDocTypeUid = pages[0]?.pdfDocumentTypeUid;
  useEffect(() => {
    if (!firstPageDocTypeUid) return;
    if (lastFetchedDocTypeUid.current === firstPageDocTypeUid) return;

    lastFetchedDocTypeUid.current = firstPageDocTypeUid;

    const fetchDocumentType = async () => {
      try {
        const response: DocumentTypesModel = await getPdfDocumentTypeById(firstPageDocTypeUid);
        if (response) {
          setDocumentType(response);
          setIsTransactionDocument(response.isTransactionDocument === true);
        }
      } catch (error) {
        console.error('Error fetching document type:', error);
      }
    };

    fetchDocumentType();
  }, [firstPageDocTypeUid]);
  // Add this state to store the API validation rules

  const handleAddToValidationRules = (field: ValidationRule) => {
    setValidationRules((prev) => [...prev, { ...field, id: Math.floor(10000000 + Math.random() * 90000000).toString(), fieldData: toSnakeCase(field.fieldName || '') }]);
  };

  const saveRulesNoRefresh = async (successMessage?: string): Promise<boolean> => {
    if (isSaveInFlightRef.current) {
      return false;
    }
    if (!pages[currentPage]) {
      return false;
    }
    
    const rulesWithFieldData = validationRules.map((rule) => ({
      ...rule,
      fieldData: rule.fieldData || toSnakeCase(rule.fieldName || ''),
    }));
    const vRJsonPayload = JSON.stringify({ fields: rulesWithFieldData });
    // Combined only for the "anything changed?" check - coordinatesJson/extractionMode
    // are their own separate save parameters, not nested inside vRJson.
    const combinedSnapshot = JSON.stringify({ fields: rulesWithFieldData, zones: pageZones, extractionMode });

    // Skip if no changes
    if (combinedSnapshot === lastSavedVRsRef.current) {
      return false;
    }

    // A drawn region only takes effect with "Crop only"/"Full + crop" (see
    // PageExtractionModeTabs) - without one of those, buildExtractionImages
    // on the backend would silently ignore every region on this page. Block
    // the save instead of letting that go unnoticed.
    if (pageZones.length > 0 && extractionMode !== 'crop' && extractionMode !== 'full_crop') {
      showSnackbar('Select "Crop only" or "Full + crop" for the drawn region(s) before saving.', 'error');
      return false;
    }

    isSaveInFlightRef.current = true;
    try {
      setIsSaving(true);
      const res = await SaveJsonAPi(pages[currentPage]?.uId, pages[currentPage].stateUId, pages[currentPage]?.pdfDocumentUId, undefined, vRJsonPayload, undefined, pageZones, extractionMode);
      if (res) {
        lastSavedVRsRef.current = combinedSnapshot;
        setIsSaving(false);
        setHasUnsavedChanges(false);
        if (successMessage) {
          showSnackbar(successMessage, 'success');
        }
        return true;
      }
      showSnackbar("Couldn't save. Please try again", 'error');
      setIsSaving(false);
      return false;
    } catch (error) {
      console.error('Error saving JSON:', error);
      showSnackbar("Couldn't save JSON. Please try again", 'error');
      setIsSaving(false);
      return false;
    } finally {
      isSaveInFlightRef.current = false;
      setIsSaving(false);
    }
  };

  const prevPage = currentPage > 0 ? pages[currentPage - 1] : ({} as VersionPageModel);
  const nextPage = currentPage >= 0 && currentPage < pages.length - 1 ? pages[currentPage + 1] : ({} as VersionPageModel);

  const handleJsonChange = (value: string | undefined) => {
    if (value) {
      setJsonContent(value);
    }
  };

  const handleValidationRuleChange = (index: number, field: keyof ValidationRule, value: string) => {
    const updatedRules = [...validationRules];
    if (field === 'fieldName') {
      updatedRules[index] = {
        ...updatedRules[index],
        fieldName: value,
        fieldData: toSnakeCase(value),
      };
    } else {
      updatedRules[index] = {
        ...updatedRules[index],
        [field]: value,
      };
    }
    setValidationRules(updatedRules);
    setHasUnsavedChanges(true);
  };

  const handleZoneDrawn = (zone: FieldZone) => {
    setPageZones((prev) => [...prev, zone]);
    setExtractionMode((prev) => (prev === 'three_split' ? undefined : prev));
    setHasUnsavedChanges(true);
  };

  const handleRemoveZone = (index: number) => {
    setPageZones((prev) => {
      const next = prev.filter((_, i) => i !== index);
      // No zones left -> "crop"/"full_crop" are no longer valid choices
      // (see PageExtractionModeTabs), so clear a stale selection instead of
      // leaving one that can't be re-picked or acted on.
      if (next.length === 0) setExtractionMode(undefined);
      return next;
    });
    // Indices shift after a removal - stop highlighting whatever now
    // happens to sit at the removed index instead of the zone the user
    // actually had hovered.
    setHoveredZoneIndex(null);
    setHasUnsavedChanges(true);
  };

  const handleClearZones = () => {
    setPageZones([]);
    setExtractionMode(undefined);
    setHasUnsavedChanges(true);
    setClearZonesDialogOpen(false);
  };

  const handleExtractionModeChange = (mode: PageExtractionMode | undefined) => {
    setExtractionMode(mode);
    setHasUnsavedChanges(true);
  };

  const handleAddValidationRule = (dataType?: 'string' | 'boolean' | '', fieldType?: string) => {
    // Set default validation rule based on field type
    let defaultValidationRule = '';
    if (fieldType === 'Optional') {
      defaultValidationRule = 'optional review';
    } else if (fieldType === 'Mandatory') {
      defaultValidationRule = 'This field must contain a value';
    }

    const newRule: ValidationRule = {
      fieldName: '',
      dataType: dataType || '',
      fieldType: fieldType || '',
      validationRule: defaultValidationRule,
      id: Math.floor(10000000 + Math.random() * 90000000).toString(),
      fieldData: '', // always present
    };
    setValidationRules([...validationRules, newRule]);
    setHasUnsavedChanges(true);
  };

  const handleRemoveValidationRule = (index: number) => {
    const updatedRules = [...validationRules];
    updatedRules.splice(index, 1);
    setValidationRules(updatedRules);
    setHasUnsavedChanges(true);
  };

  const handleReorderValidationRules = (startIndex: number, endIndex: number) => {
    const reorderedRules = [...validationRules];
    const [movedRule] = reorderedRules.splice(startIndex, 1);
    reorderedRules.splice(endIndex, 0, movedRule);
    setValidationRules(reorderedRules);
    setHasUnsavedChanges(true);
  };

  const goToPage = (id: string, page: number) => {
    if (!isTestEditor) {
      navigate(`/pages/${id}/${page}/editor`);
    } else {
      navigate(`/pages/${id}/${page}/testEditor`);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing) return;

    const container = document.getElementById('resizable-container');
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;

    const constrainedWidth = Math.max(15, Math.min(50, newWidth));
    setImageViewerWidth(constrainedWidth);
  };

  const handleMouseUp = () => {
    setIsResizing(false);
  };

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing]);


  // --- Render Logic ---
  if (loading) {
    return (
      <MainLayout>
        <Box display="flex" justifyContent="center" alignItems="center" height="60vh">
          <CircularProgress />
        </Box>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout>
        <Box m={3}>
          <Typography color="error">{error}</Typography>
        </Box>
      </MainLayout>
    );
  }

  if (!userFromApi || currentPage < 0 || !pages[currentPage]) {
    if (tabIsLoading || globalIsLoading) {
      return <LoadingPage />;
    } else {
      return (
        <MainLayout>
          <Box m={3}>
            <Typography color="error">Page not available.</Typography>
          </Box>
        </MainLayout>
      );
    }
  }

  const page = pages[currentPage];
  // const pageVersion = versions.find((v) => v.uId === page?.pdfDocumentUId);

  if (tabIsLoading || globalIsLoading) {
    return <LoadingPage />;
  }

  return (
    <div key={refreshKey}>
      <MainLayout>
        <Box m={2}>
          <PageHeader
            title={`${pages[currentPage].documentName ?? ''} : Version ${currentVersion} - Page ${currentPage + 1}`}
            additionalDocumentType={
              documentType && (
                <Typography fontSize="0.875rem" color="text.secondary">
                  Document Type:{' '}
                  {(() => {
                    const isCompliance = documentType.isComplianceDocument || false;
                    const isTransaction = documentType.isTransactionDocument || false;
                    if (isCompliance && isTransaction) {
                      return 'Compliance and Transaction';
                    } else if (isCompliance) {
                      return 'Compliance';
                    } else if (isTransaction) {
                      return 'Transaction';
                    }
                    return 'N/A';
                  })()}
                </Typography>
              )
            }
            currentPage={currentPage + 1}
            prevPage={prevPage}
            nextPage={nextPage}
            totalPages={pages.length}
            goToPage={goToPage}
            validationRules={validationRules}
            currentPageData={pages}
            jsonContent={jsonContent}
            refreshKey={refreshKey}
            setRefreshKey={setRefreshKey}
            handleRemap={handleRemap}
            saveRulesNoRefresh={saveRulesNoRefresh}
            hasUnsavedChanges={hasUnsavedChanges}
            isSaving={isSaving}
          />
          <Box id="resizable-container" display="flex" flexDirection="row" height="100vh" flexShrink={1} position="relative">
            {/* Image Viewer */}
            <Box
              sx={{
                width: `${imageViewerWidth}%`,
                minWidth: '200px',
                height: '100%',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {!isTestEditor && canCropTheImage && <PageExtractionModeTabs mode={extractionMode} onChange={handleExtractionModeChange} hasZones={pageZones.length > 0} />}
              <Box sx={{ flex: 1, overflow: 'hidden' }}>
                <PageImageViewer
                  imageUrl={isTestEditor ? page.actualdocumentImagePath : page.blankdocumentImagePath}
                  pageNumber={currentPage}
                  zones={pageZones}
                  canDraw={canCropTheImage}
                  onZoneDrawn={handleZoneDrawn}
                  onClearZones={() => setClearZonesDialogOpen(true)}
                  hoveredZoneIndex={hoveredZoneIndex}
                  onHoverZoneChange={setHoveredZoneIndex}
                  onRemoveZone={canCropTheImage ? handleRemoveZone : undefined}
                />
              </Box>
              {!isTestEditor && (
                <PageZonesPanel
                  zones={pageZones}
                  canEdit={canCropTheImage}
                  onRemove={handleRemoveZone}
                  onClearAll={() => setClearZonesDialogOpen(true)}
                  hoveredZoneIndex={hoveredZoneIndex}
                  onHoverZoneChange={setHoveredZoneIndex}
                />
              )}
            </Box>

            {/* Resizer */}
            <Box
              onMouseDown={handleMouseDown}
              sx={{
                marginLeft: '5px',
                width: '3px',
                height: '100%',
                backgroundColor: '#e0e0e0',
                cursor: 'col-resize',
                position: 'relative',
                transition: isResizing ? 'none' : 'background-color 0.2s',
                '&:hover': {
                  backgroundColor: '--var(--secondary-dark)',
                  width: '7px',
                  borderRadius: '4px',
                  transition: 'background-color 0.2s',
                },
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '20px',
                  height: '40px',
                  backgroundColor: 'transparent',
                  cursor: 'col-resize',
                },
              }}
            />

            {/* JSON Editor and Validation Rules */}
            <Box
              display="flex"
              flexDirection="column"
              gap={3}
              sx={{
                width: `${100 - imageViewerWidth}%`,
                height: '100vh',
                flex: 1,
                paddingLeft: 2,
                overflow: 'hidden',
              }}
            >
              {!isTestEditor && (
                <SearchBar
                  jsonContent={{
                    fields: (JsonList.fields as ValidationRule[]).map((field) => ({
                      fieldName: field.fieldName,
                      dataType: field.dataType,
                      fieldType: field.fieldType,
                      validationRule: field.validationRule,
                      validationResult: field.validationResult,
                      hideCondition: field.hideCondition,
                    })),
                  }}
                  onAddToValidationRules={handleAddToValidationRules}
                />
              )}
              {isTestEditor && <JsonEditor jsonContent={jsonContent} extractionContent={actualJsonContent} setExtractionContent={setActualJsonContent} onJsonChange={handleJsonChange} canEdit={pages[currentPage]?.status !== 'ready-for-CCA'} setExpanded={setJsonEditorExpanded} expanded={jsonEditorExpanded} currentPageData={pages} isTestEditor={isTestEditor} editorHeight={validationExpanded ? 650 : 700} pageId={pageId || ''} />}

              {!isTestEditor && (
                <ValidationRulesEditor
                  isTransactionDocument={!!isTransactionDocument}
                  lockedRuleIds={lockedRuleIds}
                  validationRules={validationRules}
                  setValidationRules={setValidationRules}
                  onValidationRuleChange={handleValidationRuleChange}
                  onAddValidationRule={handleAddValidationRule}
                  onRemoveValidationRule={handleRemoveValidationRule}
                  canEdit={true}
                  saveRulesNoRefresh={saveRulesNoRefresh}
                  pageNumber={currentPage + 1}
                  onReorderValidationRules={handleReorderValidationRules}
                  expanded={validationExpanded}
                  setExpanded={setValidationExpanded}
                  setRefreshKey={setRefreshKey}
                  handleRemap={handleRemap}
                  onDuplicateValidationRule={(index: number) => {
                    const ruleToDuplicate = validationRules[index];
                    const id = Math.floor(10000000 + Math.random() * 90000000).toString();
                    if (ruleToDuplicate) {
                      setValidationRules((prev) => [
                        ...prev.slice(0, index + 1),
                        { ...ruleToDuplicate, id }, // assign new id here
                        ...prev.slice(index + 1),
                      ]);
                    }
                  }}
                  onBulkUpdateValidationRules={(rules) => {
                    setValidationRules(rules);
                    setHasUnsavedChanges(true);
                  }}
                  resetUndoRedoRef={resetUndoRedoRef}
                  pageZones={pageZones}
                  pageExtractionMode={extractionMode}
                />
              )}
            </Box>
          </Box>
        </Box>
      </MainLayout>
      <DeleteDialog
        open={clearZonesDialogOpen}
        onClose={() => setClearZonesDialogOpen(false)}
        onConfirm={handleClearZones}
        title="Clear all regions?"
        description="This removes all drawn regions on this page and resets the extraction mode back to unset. This can't be undone once saved."
        confirmButtonText="Clear all"
      />
    </div>
  );
};

export default PageEditorPage;
