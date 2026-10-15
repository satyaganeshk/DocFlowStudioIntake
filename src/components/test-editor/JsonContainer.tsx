import { useEffect, useRef, useState, useMemo } from 'react';
import { CheckCircle, Cancel, ExpandMore, ExpandLess, Check, Close, Error as ErrorIcon, Info, Refresh } from '@mui/icons-material';
import { capitalizeFirstLetter } from '../../utils/commonFunctions';
import { Box, CircularProgress, Typography, LinearProgress, Collapse, IconButton, Tooltip, Tabs, Tab, Button } from '@mui/material';
import { DocumentMetadata } from '../../models/DocumentMetadataModel';

interface JsonContainerProps {
  jsonRef: React.RefObject<HTMLDivElement | null>;
  currentPage: number;
  documentMetadata?: DocumentMetadata | null;
  loading?: boolean;
  actualSampleTestedOn?: string;
  url?: string;
  showTabbedView?: boolean; // New prop to control tabbed view
  onRefreshMetadata?: () => Promise<void>; // New prop for refresh callback
}

const JsonContainer: React.FC<JsonContainerProps> = ({
  jsonRef,
  currentPage,
  documentMetadata,
  loading = false,
  actualSampleTestedOn,
  url,
  showTabbedView, // Default to false
  onRefreshMetadata,
}) => {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [expandedPages, setExpandedPages] = useState<Record<number, boolean>>({});
  const [newFieldsExpanded, setNewFieldsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState(0); // 0 for Validations, 1 for Extracted Fields
  const [refreshing, setRefreshing] = useState(false);
  const metadataRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Use real metadata from API or fallback to empty array
  const metadataList = useMemo(() => {
    try {
      return documentMetadata?.metadata || [];
    } catch (error) {
      console.warn('Error accessing documentMetadata.metadata:', error);
      return [];
    }
  }, [documentMetadata?.metadata]);

  // Get actual version details from API
  const actualVersionChecks = useMemo(() => {
    try {
      return documentMetadata?.ActualVersionDetails?.checks || [];
    } catch (error) {
      console.warn('Error accessing ActualVersionDetails.checks:', error);
      return [];
    }
  }, [documentMetadata?.ActualVersionDetails?.checks]);

  // Get version details message
  const versionDetailsMessage = useMemo(() => {
    try {
      return documentMetadata?.ActualVersionDetails?.message || '';
    } catch (error) {
      console.warn('Error accessing ActualVersionDetails.message:', error);
      return '';
    }
  }, [documentMetadata?.ActualVersionDetails?.message]);

  const hasVersionChecks = useMemo(() => {
    try {
      return Array.isArray(actualVersionChecks) && actualVersionChecks.length > 0;
    } catch (error) {
      console.warn('Error checking hasVersionChecks:', error);
      return false;
    }
  }, [actualVersionChecks]);

  // Calculate overall version checks status

  useEffect(() => {
    const initialExpandedSections: Record<string, boolean> = {};
    const initialExpandedPages: Record<number, boolean> = {};

    metadataList.forEach((_, index) => {
      initialExpandedPages[index] = true;
      ['validation', 'required', 'extracted', 'txn-extracted'].forEach((type) => {
        initialExpandedSections[`${type}-${index}`] = true;
      });
    });

    setExpandedSections(initialExpandedSections);
    setExpandedPages(initialExpandedPages);

    // Check if any version checks have failed results and expand if so
    const hasFailedResults = actualVersionChecks.some((field) => field.result === 'fail');
    setNewFieldsExpanded(hasFailedResults);
  }, [metadataList, actualVersionChecks]);

  useEffect(() => {
    if (!metadataRefs.current.length) return;
    const pageIndex = Math.max(0, Math.min(currentPage - 1, metadataRefs.current.length - 1));
    const activeElement = metadataRefs.current[pageIndex];
    if (activeElement && jsonRef.current) {
      activeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentPage, metadataList.length]);

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const togglePage = (pageIndex: number) => {
    setExpandedPages((prev) => ({ ...prev, [pageIndex]: !prev[pageIndex] }));
  };

  const sortFields = (fields?: any[]): any[] => {
    if (!Array.isArray(fields)) return [];
    return [...fields.filter((f) => f.status === 'fail'), ...fields.filter((f) => f.status === 'pass')];
  };

  // Get all TRX fields from all pages
  const getAllTRXFields = () => {
    const allTRXFields: any[] = [];
    metadataList.forEach((page, pageIndex) => {
      const allFields = [...(page.validationFields || []), ...(page.requiredFields || []), ...(page.extractedFields || [])];
      const trxFields = allFields.filter((field) => field.isTRXField);
      trxFields.forEach((field) => {
        allTRXFields.push({ ...field, pageNumber: pageIndex + 1 });
      });
    });
    return allTRXFields;
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  // Helper function to format field values properly (handles boolean, number, string, null, undefined)
  const formatFieldValue = (value: any): string => {
    if (value === null || value === undefined) {
      return 'None';
    }
    if (typeof value === 'boolean') {
      return value ? 'true' : 'false';
    }
    if (typeof value === 'number') {
      return value.toString();
    }
    if (typeof value === 'string') {
      return value || 'None';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  };

  // Handle refresh metadata
  const handleRefreshMetadata = async () => {
    if (!onRefreshMetadata) return;
    setRefreshing(true);
    try {
      await onRefreshMetadata();
    } catch (error) {
      console.error('Error refreshing metadata:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Metadata status handling (no page gating)
  // API provides `metaDataStatus` at the root (e.g. "InProgress" | "Completed" | "Failed").
  // Keep backward compatibility with older payloads that used `ActualVersionDetails.metadataStatus`.
  const metaDataStatusRaw = documentMetadata?.metaDataStatus ?? documentMetadata?.ActualVersionDetails?.metadataStatus;
  const metaDataStatus = String(metaDataStatusRaw || '').toLowerCase();

  const actualVersionDetailsMessage = documentMetadata?.ActualVersionDetails?.message;
  const actualVersionDetailsFailed = !!actualVersionDetailsMessage && String(actualVersionDetailsMessage).toLowerCase() !== 'success';

  const hasNoMetadata = metadataList.length === 0;
  const isMetadataFailed = metaDataStatus === 'failed' || actualVersionDetailsFailed;

  const shouldShowProcessingCard = hasNoMetadata && !isMetadataFailed;
  const shouldShowFailedCard = hasNoMetadata && isMetadataFailed;

  const aiProcessingChecksFailed =
    hasVersionChecks && actualVersionChecks.some((field) => field.result === 'fail');
  const shouldShowMetadataProcessingSpinner = shouldShowProcessingCard && !aiProcessingChecksFailed;
  const shouldShowAiFailedMetadataPendingCard = shouldShowProcessingCard && aiProcessingChecksFailed;

  // Show loading state
  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <CircularProgress />
      </div>
    );
  }

  // Show message if no document metadata
  if (!documentMetadata) {
    return (
      <div className="h-screen">
        <div className="animate-pulse bg-gray-300 w-auto h-3/4 rounded-md"></div>
      </div>
    );
  }

  return (
    <div className="h-full bg-white rounded-md shadow-md" style={{ overflowY: 'auto' }} ref={jsonRef}>
      {documentMetadata?.classification === 'unknown' ? (
        <Box
          className="mb-4 p-5 border border-gray-300 rounded-md"
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100%',
          }}
        >
          The document uploaded by the agent has not been trained by Document AI.
        </Box>
      ) : metadataList.length === 0 && !hasVersionChecks && !metaDataStatusRaw && !actualVersionDetailsMessage ? (
        <Box
          className="border border-gray-300 rounded-md"
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100%',
          }}
        >
          No validation data available for this document.
        </Box>
      ) : (
        <div>
          {/* Only show document score if we have metadata */}
          {metadataList.length > 0 && (
            <Box
              style={{
                padding: '8px 12px',
                fontSize: '14px',
                backgroundColor: '#ffffff',
                fontWeight: '600',
                position: 'sticky',
                top: 0,
                zIndex: 10,
                borderBottom: '1px solid #ccc',
                marginBottom: '10px',
                borderRadius: '4px',
                color: '#000000',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <Box sx={{ flexGrow: 1 }}>
                <LinearProgress
                  variant="determinate"
                  value={documentMetadata.documentScore}
                  color={documentMetadata.documentScore < 40 ? 'error' : documentMetadata.documentScore < 70 ? 'warning' : 'success'}
                  sx={{
                    borderRadius: '4px',
                    height: '6px',
                  }}
                />
              </Box>
              <Typography variant="body1" style={{ fontSize: '14px', fontWeight: '600', color: '#000000' }}>
                {documentMetadata.documentScore}%
              </Typography>
            </Box>
          )}
          {/* Only show "Last Tested On" if we have metadata */}
          {actualSampleTestedOn && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <Typography variant="body1" style={{ fontSize: '14px', fontWeight: '600', marginLeft: '10px', color: '#000000' }}>
                Last Tested On:
              </Typography>
              <Typography variant="body1" style={{ fontSize: '14px', fontWeight: '600', color: '#000000' }}>
                {actualSampleTestedOn && (
                  <span className="text-sm text-black italic">
                    {new Date(actualSampleTestedOn).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                      hour12: true,
                    })}
                  </span>
                )}
              </Typography>
            </Box>
          )}
          {/* Version Checks Section */}
          {hasVersionChecks && (
            <Box sx={{ marginBottom: '10px' }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  p: 1,
                  borderRadius: 1,
                  '&:hover': { backgroundColor: 'rgba(0,0,0,0.04)' },
                }}
                onClick={() => setNewFieldsExpanded(!newFieldsExpanded)}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {actualVersionChecks.some((field) => field.result === 'fail') ? <Cancel sx={{ fontSize: 20, color: 'red' }} /> : <CheckCircle sx={{ fontSize: 20, color: 'green' }} />}
                  <Typography variant="body1" style={{ fontSize: '14px', fontWeight: '600', color: '#000000' }}>
                    AI Processing Info
                  </Typography>
                  <Typography variant="body2" style={{ fontSize: '12px', color: '#666' }}>
                    ({actualVersionChecks.length} fields)
                  </Typography>
                </Box>
                <IconButton size="small">{newFieldsExpanded ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</IconButton>
              </Box>

              <Collapse in={newFieldsExpanded}>
                <Box sx={{ pl: 3, pr: 1, pb: 1 }}>
                  {/* Info Box - for fields with result "none" */}
                  {actualVersionChecks.filter((field) => field.result === 'none').length > 0 && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" sx={{ fontSize: '13px', fontWeight: '600', color: '#1976d2', mb: 1 }}>
                        Info
                      </Typography>
                      {actualVersionChecks
                        .filter((field) => field.result === 'none')
                        .map((field, index) => (
                          <Box key={`info-${index}`} sx={{ mb: 1, p: 1, backgroundColor: 'rgba(25,118,210,0.05)', borderRadius: 1, border: '1px solid rgba(25,118,210,0.2)' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Info sx={{ fontSize: 16, color: 'blue', cursor: 'pointer' }} />
                              <Typography variant="body2" style={{ fontSize: '13px', fontWeight: '700' }}>
                                {field.fieldName}:
                              </Typography>
                              <Typography variant="body2" style={{ fontSize: '13px', color: '#666' }}>
                                {formatFieldValue(field.value)}
                              </Typography>
                            </Box>
                            <Box sx={{ pl: 2, mt: 0.5 }}>
                              <Typography variant="body2" style={{ fontSize: '12px', color: 'blue' }}>
                                {field.type}: {field.expectedValue || 'N/A'}
                              </Typography>
                            </Box>
                          </Box>
                        ))}
                    </Box>
                  )}

                  {/* Result Box - for fields with result "pass" or "fail" */}
                  {actualVersionChecks.filter((field) => field.result !== 'none').length > 0 && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" sx={{ fontSize: '13px', fontWeight: '600', color: '#000000', mb: 1 }}>
                        Result
                      </Typography>
                      {actualVersionChecks
                        .filter((field) => field.result !== 'none')
                        .map((field, index) => (
                          <Box key={`result-${index}`} sx={{ mb: 1, p: 1, backgroundColor: 'rgba(0,0,0,0.02)', borderRadius: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Tooltip title={field.message} placement="left" arrow>
                                {field.result === 'fail' ? <Info sx={{ fontSize: 16, color: 'red', cursor: 'pointer' }} /> : <Info sx={{ fontSize: 16, color: 'green', cursor: 'pointer' }} />}
                              </Tooltip>
                              <Typography variant="body2" style={{ fontSize: '13px', fontWeight: '700' }}>
                                {field.fieldName}:
                              </Typography>
                              <Typography variant="body2" style={{ fontSize: '13px', color: '#666' }}>
                                {formatFieldValue(field.value)}
                              </Typography>
                            </Box>
                            {field.result === 'fail' && (
                              <Box sx={{ pl: 2, mt: 0.5 }}>
                                <Typography variant="body2" style={{ fontSize: '12px', color: '#d32f2f' }}>
                                  {field.type}: {field.expectedValue || 'N/A'}
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        ))}
                    </Box>
                  )}
                </Box>
              </Collapse>
              {newFieldsExpanded && versionDetailsMessage && versionDetailsMessage !== 'success' && (
                <Box sx={{ mt: 1, p: 1, backgroundColor: '#fff3cd', border: '1px solid #ffeaa7', borderRadius: 1 }}>
                  <Typography variant="body2" style={{ fontSize: '12px', color: '#856404', wordBreak: 'break-word' }}>
                    {versionDetailsMessage}
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          {/* Metadata in progress but AI Processing already has failures — prompt fix first */}
          {shouldShowAiFailedMetadataPendingCard && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                height: '200px',
                gap: 2,
                p: 3,
              }}
            >
              <Cancel sx={{ fontSize: 40, color: '#d32f2f' }} />
              <Typography variant="h6" style={{ fontSize: '16px', fontWeight: '600', color: '#000000', textAlign: 'center' }}>
                AI processing did not pass
              </Typography>
              <Typography variant="body2" style={{ fontSize: '14px', color: '#666', textAlign: 'center', maxWidth: 420 }}>
                Resolve the issues shown in AI Processing Info above, then try again.
              </Typography>
            </Box>
          )}

          {/* Show metadata processing when empty, no metadata failure, and AI checks are not failing */}
          {shouldShowMetadataProcessingSpinner && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                height: '200px',
                gap: 2,
                p: 3,
              }}
            >
              <CircularProgress size={40} />
              <Typography variant="h6" style={{ fontSize: '16px', fontWeight: '600', color: '#000000' }}>
                Metadata is still processing
              </Typography>
              <Typography variant="body2" style={{ fontSize: '14px', color: '#666', textAlign: 'center' }}>
                Status: Processing. Please click refresh to re-check.
              </Typography>
              <Button variant="contained" startIcon={refreshing ? <CircularProgress size={20} color="inherit" /> : <Refresh />} onClick={handleRefreshMetadata} disabled={refreshing || !onRefreshMetadata} sx={{ mt: 1 }}>
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </Button>
            </Box>
          )}

          {/* Show metadata failed state */}
          {shouldShowFailedCard && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                height: '200px',
                gap: 2,
                p: 3,
              }}
            >
              <Cancel sx={{ fontSize: 40, color: '#d32f2f' }} />
              <Typography variant="h6" style={{ fontSize: '16px', fontWeight: '600', color: '#000000' }}>
                Metadata processing failed
              </Typography>
              <Typography variant="body2" style={{ fontSize: '14px', color: '#666', textAlign: 'center' }}>
                Status: {metaDataStatusRaw || 'Failed'}.{actualVersionDetailsFailed ? ` ${actualVersionDetailsMessage}` : ''}
              </Typography>
            </Box>
          )}

          {/* Show metadata pages if they exist */}
          {!shouldShowProcessingCard && !shouldShowFailedCard && url !== '' && url !== undefined && metadataList.length > 0 ? (
            showTabbedView ? (
              <Box>
                <Tabs value={activeTab} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
                  <Tab label="Validations" />
                  <Tab label="DEAL DESK FIELDS" />
                </Tabs>

                {/* Validations Tab */}
                {activeTab === 0 && (
                  <div>
                    {metadataList.map((metadata: any, index: number) => (
                      <div
                        key={index}
                        ref={(el) => {
                          metadataRefs.current[index] = el;
                        }}
                        className={`mb-4 p-2 border border-gray-300 rounded-md transition-colors duration-200 ${currentPage === index + 1 ? 'bg-blue-100' : ''}`}
                      >
                        <div className="flex justify-between items-center cursor-pointer mb-2" onClick={() => togglePage(index)}>
                          <h6 className="text-lg font-semibold">Page {index + 1}</h6>

                          <div className="p-1">{expandedPages[index] ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</div>
                        </div>

                        {expandedPages[index] && (
                          <>
                            {['validation', 'required'].map((type: string) => {
                              const fields = type === 'validation' ? sortFields(metadata.validationFields) : sortFields(metadata.requiredFields);
                              const fieldStatus = type === 'validation' ? metadata.validationFieldsStatus : metadata.requiredFieldStatus;

                              return (
                                <div key={type} className="my-2 w-full">
                                  <div className="flex justify-between cursor-pointer" onClick={() => toggleSection(`${type}-${index}`)}>
                                    <div className="flex items-center font-semibold text-sm">
                                      {fieldStatus?.toLowerCase() === 'pass' ? <CheckCircle sx={{ fontSize: 16, color: 'green' }} /> : <Cancel sx={{ fontSize: 16, color: 'red' }} />}
                                      <span className="ml-1">{fieldStatus?.toLowerCase() === 'pass' ? `${capitalizeFirstLetter(type)} Fields Test Passed` : `${capitalizeFirstLetter(type)} Fields Test Failed`}</span>
                                    </div>
                                    <button className="p-1">{expandedSections[`${type}-${index}`] ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</button>
                                  </div>
                                  {expandedSections[`${type}-${index}`] && (
                                    <div className="pl-5">
                                      {fields.map((field, idx) => (
                                        <div key={idx}>
                                          <div className="flex items-center space-x-2 w-full">
                                            {field.status?.toLowerCase() === 'pass' ? <Check sx={{ fontSize: 16, color: 'green' }} /> : <Close sx={{ fontSize: 16, color: 'red' }} />}
                                            <span className="text-sm break-words whitespace-normal">
                                              {field.dataAttribute}: {formatFieldValue(field.value)}
                                            </span>
                                          </div>
                                          {field.status?.toLowerCase() !== 'pass' && <p className="pl-6 text-sm text-red-400">Note: {field.validationResult}</p>}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            {metadata.extractedFields && (
                              <div className="my-2 w-full">
                                <div className="flex justify-between cursor-pointer" onClick={() => toggleSection(`extracted-${index}`)}>
                                  <div className="flex items-center font-semibold text-sm">
                                    <div className="h-4 w-4 flex items-center justify-center bg-blue-600 rounded-full">
                                      <ErrorIcon sx={{ fontSize: 14, color: 'white' }} />
                                    </div>
                                    <span className="ml-1">Extracted Fields</span>
                                  </div>
                                  <button className="p-1">{expandedSections[`extracted-${index}`] ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</button>
                                </div>
                                {expandedSections[`extracted-${index}`] && (
                                  <div className="pl-5">
                                    {metadata.extractedFields.length > 0 ? (
                                      metadata.extractedFields.map((field: any, idx: number) => (
                                        <div key={idx} className="flex items-center space-x-2">
                                          <ErrorIcon sx={{ fontSize: 16, color: 'blue' }} />
                                          <span className="text-sm break-words whitespace-normal">
                                            {field.dataAttribute}: {formatFieldValue(field.value)}
                                          </span>
                                        </div>
                                      ))
                                    ) : (
                                      <div className="text-sm text-gray-500 italic">No fields were extracted from this page.</div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {metadata.txnExtractedFields && metadata.txnExtractedFields.length > 0 && (
                              <div className="my-2 w-full">
                                <div className="flex justify-between cursor-pointer" onClick={() => toggleSection(`txn-extracted-${index}`)}>
                                  <div className="flex items-center font-semibold text-sm">
                                    <div className="h-4 w-4 flex items-center justify-center rounded-full" style={{ backgroundColor: 'var(--orange-main)' }}>
                                      <ErrorIcon sx={{ fontSize: 14, color: 'white' }} />
                                    </div>
                                    <span className="ml-1">Extracted Transaction Fields</span>
                                  </div>
                                  <button className="p-1">{expandedSections[`txn-extracted-${index}`] ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</button>
                                </div>
                                {expandedSections[`txn-extracted-${index}`] && (
                                  <div className="pl-5">
                                    {metadata.txnExtractedFields.map((field: any, idx: number) => (
                                      <div key={idx} className="flex items-center space-x-2">
                                        <ErrorIcon sx={{ fontSize: 16, color: 'var(--orange-main)' }} />
                                        <span className="text-sm break-words whitespace-normal">
                                          {field.dataAttribute}: {formatFieldValue(field.value)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Extracted Fields Tab */}
                {activeTab === 1 && (
                  <div>
                    {getAllTRXFields().length > 0 ? (
                      getAllTRXFields().map((field, index) => {
                        // If value is null/undefined/empty string, try to show validation result or expected value
                        let displayText: string;
                        if (field.value === null || field.value === undefined || field.value === '') {
                          if (field.validationResult && field.validationResult.includes('expected:')) {
                            // Extract expected value from validation result
                            const expectedMatch = field.validationResult.match(/expected:'([^']+)'/);
                            displayText = expectedMatch ? expectedMatch[1] : field.validationResult;
                          } else {
                            displayText = field.validationResult || 'N/A';
                          }
                        } else {
                          displayText = formatFieldValue(field.value);
                        }

                        return (
                          <Box key={index} sx={{ mb: 1, p: 1, backgroundColor: 'rgba(0,0,0,0.02)', borderRadius: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Typography variant="body2" style={{ fontSize: '13px', fontWeight: '700' }}>
                                {field.fieldName}:
                              </Typography>
                              <Typography variant="body2" style={{ fontSize: '13px', color: '#666' }}>
                                {displayText}
                              </Typography>
                            </Box>
                          </Box>
                        );
                      })
                    ) : (
                      <Box sx={{ p: 2, textAlign: 'center' }}>
                        <Typography variant="body2" style={{ fontSize: '14px', color: '#666' }}>
                          No extracted fields found.
                        </Typography>
                      </Box>
                    )}
                  </div>
                )}
              </Box>
            ) : (
              <div>
                {metadataList.map((metadata: any, index: number) => (
                  <div
                    key={index}
                    ref={(el) => {
                      metadataRefs.current[index] = el;
                    }}
                    className={`mb-4 p-2 border border-gray-300 rounded-md transition-colors duration-200 ${currentPage === index + 1 ? 'bg-blue-100' : ''}`}
                  >
                    <div className="flex justify-between items-center cursor-pointer mb-2" onClick={() => togglePage(index)}>
                      <h6 className="text-lg font-semibold">Page {index + 1}</h6>

                      <div className="p-1">{expandedPages[index] ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</div>
                    </div>

                    {expandedPages[index] && (
                      <>
                        {['validation', 'required'].map((type: string) => {
                          const fields = type === 'validation' ? sortFields(metadata.validationFields) : sortFields(metadata.requiredFields);
                          const fieldStatus = type === 'validation' ? metadata.validationFieldsStatus : metadata.requiredFieldStatus;

                          return (
                            <div key={type} className="my-2 w-full">
                              <div className="flex justify-between cursor-pointer" onClick={() => toggleSection(`${type}-${index}`)}>
                                <div className="flex items-center font-semibold text-sm">
                                  {fieldStatus?.toLowerCase() === 'pass' ? <CheckCircle sx={{ fontSize: 16, color: 'green' }} /> : <Cancel sx={{ fontSize: 16, color: 'red' }} />}
                                  <span className="ml-1">{fieldStatus?.toLowerCase() === 'pass' ? `${capitalizeFirstLetter(type)} Fields Test Passed` : `${capitalizeFirstLetter(type)} Fields Test Failed`}</span>
                                </div>
                                <button className="p-1">{expandedSections[`${type}-${index}`] ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</button>
                              </div>
                              {expandedSections[`${type}-${index}`] && (
                                <div className="pl-5">
                                  {fields.map((field, idx) => (
                                    <div key={idx}>
                                      <div className="flex items-center space-x-2 w-full">
                                        {field.status?.toLowerCase() === 'pass' ? <Check sx={{ fontSize: 16, color: 'green' }} /> : <Close sx={{ fontSize: 16, color: 'red' }} />}
                                        <span className="text-sm break-words whitespace-normal">
                                          {field.dataAttribute}: {formatFieldValue(field.value)}
                                        </span>
                                      </div>
                                      {field.status?.toLowerCase() !== 'pass' && <p className="pl-6 text-sm text-red-400">Note: {field.validationResult}</p>}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {metadata.extractedFields && (
                          <div className="my-2 w-full">
                            <div className="flex justify-between cursor-pointer" onClick={() => toggleSection(`extracted-${index}`)}>
                              <div className="flex items-center font-semibold text-sm">
                                <div className="h-4 w-4 flex items-center justify-center bg-blue-600 rounded-full">
                                  <ErrorIcon sx={{ fontSize: 14, color: 'white' }} />
                                </div>
                                <span className="ml-1">Extracted Fields</span>
                              </div>
                              <button className="p-1">{expandedSections[`extracted-${index}`] ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</button>
                            </div>
                            {expandedSections[`extracted-${index}`] && (
                              <div className="pl-5">
                                {metadata.extractedFields.length > 0 ? (
                                  metadata.extractedFields.map((field: any, idx: number) => (
                                    <div key={idx} className="flex items-center space-x-2">
                                      <ErrorIcon sx={{ fontSize: 16, color: 'blue' }} />
                                      <span className="text-sm break-words whitespace-normal">
                                        {field.dataAttribute}: {formatFieldValue(field.value)}
                                      </span>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-sm text-gray-500 italic">No fields were extracted from this page.</div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {metadata.txnExtractedFields && metadata.txnExtractedFields.length > 0 && (
                          <div className="my-2 w-full">
                            <div className="flex justify-between cursor-pointer" onClick={() => toggleSection(`txn-extracted-${index}`)}>
                              <div className="flex items-center font-semibold text-sm">
                                <div className="h-4 w-4 flex items-center justify-center rounded-full" style={{ backgroundColor: 'var(--orange-main)' }}>
                                  <ErrorIcon sx={{ fontSize: 14, color: 'white' }} />
                                </div>
                                <span className="ml-1">Extracted Transaction Fields</span>
                              </div>
                              <button className="p-1">{expandedSections[`txn-extracted-${index}`] ? <ExpandLess sx={{ fontSize: 16 }} /> : <ExpandMore sx={{ fontSize: 16 }} />}</button>
                            </div>
                            {expandedSections[`txn-extracted-${index}`] && (
                              <div className="pl-5">
                                {metadata.txnExtractedFields.map((field: any, idx: number) => (
                                  <div key={idx} className="flex items-center space-x-2">
                                    <ErrorIcon sx={{ fontSize: 16, color: 'var(--orange-main)' }} />
                                    <span className="text-sm break-words whitespace-normal">
                                      {field.dataAttribute}: {formatFieldValue(field.value)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : (
            <div>
              {!shouldShowProcessingCard && isMetadataFailed && (
                <Typography variant="body1" style={{ fontSize: '14px', fontWeight: '600', color: '#000000' }}>
                  No document metadata available for this document.
                </Typography>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default JsonContainer;
