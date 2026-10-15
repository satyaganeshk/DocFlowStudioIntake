import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogActions, Box, Typography, Chip, Button, LinearProgress, CircularProgress, Collapse, Tabs, Tab, Divider, Tooltip } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { styles } from './styles';
import { DocumentMetadata, ExtractedField, RequiredField, ValidationField } from '../../../../../../../../../models/DocumentMetadataModel';
import { extractExpected, formatFieldValue, scoreColor, sortFailedFirst } from './constants';

interface Props {
  documentName: string;
  loading: boolean;
  metadata: DocumentMetadata | null;
  isTransactionDocument: boolean;
  onClose: () => void;
}

const TestValidationModal: React.FC<Props> = ({ documentName, loading, metadata, isTransactionDocument, onClose }) => {
  const [tab, setTab] = useState<'pages' | 'dealDesk'>('pages');
  const [aiInfoExpanded, setAiInfoExpanded] = useState<boolean | null>(null);
  const [expandedPages, setExpandedPages] = useState<Set<number>>(() => new Set((metadata?.metadata || []).map((_, index) => index)));
  const [expandedSections, setExpandedSections] = useState<Set<string>>(() => {
    const sections = new Set<string>();
    (metadata?.metadata || []).forEach((_, index) => {
      sections.add(`validation-${index}`);
      sections.add(`required-${index}`);
      sections.add(`extracted-${index}`);
      sections.add(`txnExtracted-${index}`);
    });
    return sections;
  });

  const checks = metadata?.ActualVersionDetails?.checks || [];
  const infoChecks = checks.filter((check) => check.result === 'none');
  const resultChecks = checks.filter((check) => check.result !== 'none');
  const anyCheckFailed = checks.some((check) => check.result === 'fail');
  const aiInfoOpen = aiInfoExpanded === null ? anyCheckFailed : aiInfoExpanded;

  useEffect(() => {
    const pages = metadata?.metadata || [];
    setExpandedPages((prev) => {
      const next = new Set(prev);
      pages.forEach((_, index) => next.add(index));
      return next;
    });
    setExpandedSections((prev) => {
      const next = new Set(prev);
      pages.forEach((_, index) => {
        next.add(`validation-${index}`);
        next.add(`required-${index}`);
        next.add(`extracted-${index}`);
        next.add(`txnExtracted-${index}`);
      });
      return next;
    });
  }, [metadata]);

  const togglePage = (index: number) => {
    setExpandedPages((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const dealDeskFields = (metadata?.metadata || []).flatMap((page, pageIndex) =>
    [...(page.validationFields || []), ...(page.requiredFields || []), ...(page.extractedFields || [])].filter((field) => field.isTRXField).map((field) => ({ ...field, pageNumber: pageIndex + 1 }))
  );

  const renderFieldGroup = (label: string, fields: (ValidationField | RequiredField)[], groupKey: string, passed: boolean) => {
    if (fields.length === 0) return null;
    const passCount = fields.filter((field) => field.status?.toLowerCase() === 'pass').length;
    return (
      <Box key={groupKey} sx={styles.fieldGroup}>
        <Box sx={styles.fieldGroupHeader} onClick={() => toggleSection(groupKey)}>
          {passed ? <CheckCircleIcon sx={styles.passIcon} /> : <CancelIcon sx={styles.failIcon} />}
          <Typography variant="body2" fontWeight={700} sx={styles.fieldGroupLabel}>
            {label}
          </Typography>
          <Chip label={`${passCount}/${fields.length} passed`} size="small" color={passed ? 'success' : 'error'} variant="outlined" sx={styles.fieldGroupCountChip} />
          <Box sx={{ flexGrow: 1 }} />
          {expandedSections.has(groupKey) ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
        </Box>
        <Collapse in={expandedSections.has(groupKey)}>
          <Box sx={styles.fieldGroupBody}>
            {sortFailedFirst(fields).map((field, idx, sorted) => {
              const isPass = field.status?.toLowerCase() === 'pass';
              const expected = !isPass ? extractExpected(field.validationResult) : null;
              return (
                <React.Fragment key={idx}>
                  <Box sx={isPass ? styles.fieldRow : styles.fieldRowFailed}>
                    {isPass ? <CheckIcon sx={styles.passIcon} fontSize="small" /> : <CloseIcon sx={styles.failIcon} fontSize="small" />}
                    <Typography variant="body2" fontWeight={600} sx={styles.fieldName}>
                      {field.dataAttribute}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={styles.fieldValue}>
                      {formatFieldValue(field.value)}
                      {!isPass && (
                        <Box component="span" sx={styles.inlineExpected}>
                          {' '}
                          ({expected ? `expected: ${expected}` : field.validationResult})
                        </Box>
                      )}
                    </Typography>
                  </Box>
                  {idx < sorted.length - 1 && <Divider sx={styles.fieldDivider} />}
                </React.Fragment>
              );
            })}
          </Box>
        </Collapse>
      </Box>
    );
  };

  const renderExtractedFields = (label: string, fields: ExtractedField[] | undefined, groupKey: string) => {
    if (!fields?.length) return null;
    return (
      <Box key={groupKey} sx={styles.fieldGroup}>
        <Box sx={styles.fieldGroupHeader} onClick={() => toggleSection(groupKey)}>
          <InfoOutlinedIcon sx={styles.infoIcon} />
          <Typography variant="body2" fontWeight={700} color="text.secondary" sx={styles.fieldGroupLabel}>
            {label}
          </Typography>
          <Chip label={fields.length} size="small" sx={styles.fieldGroupCountChip} />
          <Box sx={{ flexGrow: 1 }} />
          {expandedSections.has(groupKey) ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
        </Box>
        <Collapse in={expandedSections.has(groupKey)}>
          <Box sx={styles.fieldGroupBody}>
            {fields.map((field, idx) => (
              <React.Fragment key={idx}>
                <Box sx={styles.fieldRow}>
                  <Typography variant="body2" fontWeight={600} sx={styles.fieldName}>
                    {field.dataAttribute}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={styles.fieldValue}>
                    {formatFieldValue(field.value)}
                  </Typography>
                </Box>
                {idx < fields.length - 1 && <Divider sx={styles.fieldDivider} />}
              </React.Fragment>
            ))}
          </Box>
        </Collapse>
      </Box>
    );
  };

  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth slotProps={{ paper: { sx: styles.paper } }}>
      <Box sx={styles.header}>
        <Box sx={styles.headerTop}>
          <Box sx={styles.headerTitleGroup}>
            <Chip label="TEST VALIDATION" size="small" sx={styles.eyebrowChip} />
            <Tooltip title={documentName} disableInteractive>
              <Typography variant="h6" fontWeight={700} noWrap sx={styles.headerTitleText}>
                {documentName}
              </Typography>
            </Tooltip>
          </Box>
          {!loading && metadata && (
            <Box sx={{ ...styles.scoreCard, ...styles[`scoreCard_${scoreColor(metadata.documentScore)}`] }}>
              <Box sx={styles.scoreCardTop}>
                <Typography variant="overline" sx={styles.scoreCardLabel}>
                  Overall Score
                </Typography>
                <Box sx={styles.scoreCardBarWrap}>
                  <LinearProgress variant="determinate" value={metadata.documentScore} color={scoreColor(metadata.documentScore)} sx={styles.scoreCardBar} />
                  <Typography variant="h6" fontWeight={700} sx={styles.scoreCardValue}>
                    {metadata.documentScore}%
                  </Typography>
                </Box>
              </Box>
              {metadata.actualSampleTestedOn && (
                <Typography variant="caption" color="text.secondary" sx={styles.lastTested}>
                  Last tested on{' '}
                  {new Date(metadata.actualSampleTestedOn).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </Typography>
              )}
            </Box>
          )}
        </Box>
      </Box>
      <DialogContent sx={styles.content}>
        {loading ? (
          <Box sx={styles.centered}>
            <CircularProgress size={32} />
            <Typography color="text.secondary">Running test validation against your current edits...</Typography>
          </Box>
        ) : !metadata ? (
          <Box sx={styles.centered}>
            <Typography color="text.secondary">No test results yet — click Re-run Test Validation to score your current edits.</Typography>
          </Box>
        ) : (
          <>
            {checks.length > 0 && (
              <Box sx={styles.aiInfoCard}>
                <Box sx={styles.aiInfoHeader} onClick={() => setAiInfoExpanded(!aiInfoOpen)}>
                  {anyCheckFailed ? <CancelIcon sx={styles.failIcon} /> : <CheckCircleIcon sx={styles.passIcon} />}
                  <Typography variant="body2" fontWeight={700}>
                    AI Processing Info
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ({checks.length} fields)
                  </Typography>
                  <Box sx={{ flexGrow: 1 }} />
                  {aiInfoOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                </Box>
                <Collapse in={aiInfoOpen}>
                  <Box sx={styles.aiInfoBody}>
                    {infoChecks.length > 0 && (
                      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={styles.aiInfoSubLabel}>
                        Info
                      </Typography>
                    )}
                    {infoChecks.map((check, idx) => (
                      <React.Fragment key={`info-${idx}`}>
                        <Box sx={styles.aiInfoRow}>
                          <InfoOutlinedIcon sx={styles.infoIcon} fontSize="small" />
                          <Typography variant="body2" fontWeight={600}>
                            {check.fieldName}:{' '}
                            <Box component="span" fontWeight={400} color="text.secondary">
                              {formatFieldValue(check.value)}
                            </Box>
                          </Typography>
                        </Box>
                        {idx < infoChecks.length - 1 && <Divider sx={styles.fieldDivider} />}
                      </React.Fragment>
                    ))}
                    {resultChecks.length > 0 && (
                      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={styles.aiInfoSubLabel}>
                        Result
                      </Typography>
                    )}
                    {resultChecks.map((check, idx) => (
                      <React.Fragment key={`result-${idx}`}>
                        <Box sx={styles.aiInfoRow}>
                          {check.result === 'fail' ? <CancelIcon sx={styles.failIcon} fontSize="small" /> : <CheckCircleIcon sx={styles.passIcon} fontSize="small" />}
                          <Typography variant="body2" fontWeight={600}>
                            {check.fieldName}:{' '}
                            <Box component="span" fontWeight={400} color="text.secondary">
                              {formatFieldValue(check.value)}
                            </Box>
                            {check.result === 'fail' && (
                              <Box component="span" sx={styles.inlineExpected}>
                                {' '}
                                (expected: {check.expectedValue || 'N/A'})
                              </Box>
                            )}
                          </Typography>
                        </Box>
                        {idx < resultChecks.length - 1 && <Divider sx={styles.fieldDivider} />}
                      </React.Fragment>
                    ))}
                  </Box>
                </Collapse>
              </Box>
            )}

            {isTransactionDocument && (
              <Tabs value={tab} onChange={(_e, value) => setTab(value)} sx={styles.tabs}>
                <Tab value="pages" label="Per Page" sx={styles.tab} />
                <Tab value="dealDesk" label={`Deal Desk Fields (${dealDeskFields.length})`} sx={styles.tab} />
              </Tabs>
            )}

            {tab === 'dealDesk' ? (
              dealDeskFields.length === 0 ? (
                <Box sx={styles.emptyState}>
                  <InfoOutlinedIcon sx={styles.emptyStateIcon} />
                  <Typography color="text.secondary">No transaction-linked fields found on this document.</Typography>
                </Box>
              ) : (
                <Box sx={styles.dealDeskCard}>
                  <Box sx={styles.dealDeskBody}>
                    {dealDeskFields.map((field, idx) => {
                      let displayText: string;
                      if (field.value === null || field.value === undefined || field.value === '') {
                        const expectedMatch = extractExpected(field.validationResult);
                        displayText = expectedMatch ?? field.validationResult ?? 'N/A';
                      } else {
                        displayText = formatFieldValue(field.value);
                      }
                      return (
                        <React.Fragment key={idx}>
                          <Box sx={styles.fieldRow}>
                            <Typography variant="body2" fontWeight={600} sx={styles.fieldName}>
                              {field.fieldName}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={styles.fieldValue}>
                              {displayText}
                            </Typography>
                          </Box>
                          {idx < dealDeskFields.length - 1 && <Divider sx={styles.fieldDivider} />}
                        </React.Fragment>
                      );
                    })}
                  </Box>
                </Box>
              )
            ) : (
              (metadata.metadata || []).map((page, pageIndex) => {
                const pagePassed = page.validationFieldsStatus?.toLowerCase() === 'pass' && page.requiredFieldStatus?.toLowerCase() === 'pass';
                return (
                  <Box key={pageIndex} sx={{ ...styles.pageSection, ...(pagePassed ? styles.pageSectionPass : styles.pageSectionFail) }}>
                    <Box sx={styles.pageSectionHeader} onClick={() => togglePage(pageIndex)}>
                      <Typography variant="body2" fontWeight={700}>
                        Page {pageIndex + 1}
                      </Typography>
                      <Chip label={pagePassed ? 'Passed' : 'Needs attention'} size="small" color={pagePassed ? 'success' : 'error'} variant="outlined" sx={styles.pageStatusChip} />
                      <Box sx={{ flexGrow: 1 }} />
                      {expandedPages.has(pageIndex) ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                    </Box>
                    <Collapse in={expandedPages.has(pageIndex)}>
                      <Box sx={styles.pageSectionBody}>
                        {renderFieldGroup('Validation Fields', page.validationFields || [], `validation-${pageIndex}`, page.validationFieldsStatus?.toLowerCase() === 'pass')}
                        {renderFieldGroup('Required Fields', page.requiredFields || [], `required-${pageIndex}`, page.requiredFieldStatus?.toLowerCase() === 'pass')}
                        {renderExtractedFields('Extracted Fields', page.extractedFields, `extracted-${pageIndex}`)}
                        {renderExtractedFields('Transaction Extracted Fields', page.txnExtractedFields, `txnExtracted-${pageIndex}`)}
                      </Box>
                    </Collapse>
                  </Box>
                );
              })
            )}
          </>
        )}
      </DialogContent>
      <DialogActions sx={styles.actionBar}>
        <Button variant="contained" onClick={onClose} sx={{ boxShadow: 'none' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default TestValidationModal;
