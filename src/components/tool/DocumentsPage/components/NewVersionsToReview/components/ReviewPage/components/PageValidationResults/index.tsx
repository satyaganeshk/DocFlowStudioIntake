import React, { useState } from 'react';
import { Box, Button, Chip, CircularProgress, Collapse, Dialog, DialogActions, DialogContent, Divider, Tooltip, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { styles } from './styles';
import { getPageValidationResult } from './constants';
import { extractExpected, formatFieldValue, scoreColor, sortFailedFirst } from '../TestValidationModal/constants';
import { DocumentMetadata, ExtractedField, RequiredField, ValidationField } from '../../../../../../../../../models/DocumentMetadataModel';

interface Props {
  documentName: string;
  metadata: DocumentMetadata | null;
  pageNumber: number | undefined;
  loading: boolean;
}

const PageValidationResults: React.FC<Props> = ({ documentName, metadata, pageNumber, loading }) => {
  const [open, setOpen] = useState<boolean>(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['validation', 'required', 'extracted', 'txnExtracted']));
  const { pageMetadata, score, passed } = getPageValidationResult(metadata, pageNumber);
  const hasResult = pageMetadata !== null && score !== null;
  const statusKey = !loading && hasResult ? scoreColor(score as number) : 'default';

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const renderFieldGroup = (label: string, fields: (ValidationField | RequiredField)[], groupKey: string, groupPassed: boolean) => {
    if (fields.length === 0) return null;
    const passCount = fields.filter((field) => field.status?.toLowerCase() === 'pass').length;
    return (
      <Box key={groupKey} sx={styles.fieldGroup}>
        <Box sx={styles.fieldGroupHeader} onClick={() => toggleSection(groupKey)}>
          {groupPassed ? <CheckCircleIcon sx={styles.passIcon} /> : <CancelIcon sx={styles.failIcon} />}
          <Typography variant="body2" fontWeight={700} sx={styles.fieldGroupLabel}>
            {label}
          </Typography>
          <Chip label={`${passCount}/${fields.length} passed`} size="small" color={groupPassed ? 'success' : 'error'} variant="outlined" sx={styles.fieldGroupCountChip} />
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
    <>
      <Tooltip title={loading ? 'Test validation is re-running...' : hasResult ? 'View test validation results for this page' : 'No test validation results yet for this page'}>
        <span>
          <Chip
            icon={loading ? <CircularProgress size={12} /> : undefined}
            label={loading ? 'Scoring...' : hasResult ? `Test Score: ${score}%` : 'Page Score: N/A'}
            size="small"
            clickable={hasResult && !loading}
            onClick={hasResult && !loading ? () => setOpen(true) : undefined}
            sx={{ ...styles.chip, ...styles[`chip_${statusKey}`] }}
          />
        </span>
      </Tooltip>

      {open && pageMetadata && (
        <Dialog open onClose={() => setOpen(false)} maxWidth="md" fullWidth slotProps={{ paper: { sx: styles.paper } }}>
          <Box sx={styles.header}>
            <Box sx={styles.headerTop}>
              <Box sx={styles.headerTitleGroup}>
                <Chip label={`PAGE ${pageNumber} TEST VALIDATION`} size="small" sx={styles.eyebrowChip} />
                <Tooltip title={documentName} disableInteractive>
                  <Typography variant="h6" fontWeight={700} noWrap sx={styles.headerTitleText}>
                    {documentName}
                  </Typography>
                </Tooltip>
              </Box>
              <Box sx={{ ...styles.scoreCard, ...styles[`scoreCard_${scoreColor(score as number)}`] }}>
                <Box sx={styles.scoreCardTop}>
                  <Typography variant="overline" sx={styles.scoreCardLabel}>
                    Page Score
                  </Typography>
                  <Typography variant="h6" fontWeight={700} sx={styles.scoreCardValue}>
                    {score}%
                  </Typography>
                </Box>
                <Chip label={passed ? 'Passed' : 'Needs attention'} size="small" color={passed ? 'success' : 'error'} variant="outlined" />
              </Box>
            </Box>
          </Box>
          <Divider sx={styles.headerDivider} />
          <DialogContent sx={styles.content}>
            {renderFieldGroup('Validation Fields', pageMetadata.validationFields || [], 'validation', pageMetadata.validationFieldsStatus?.toLowerCase() === 'pass')}
            {renderFieldGroup('Required Fields', pageMetadata.requiredFields || [], 'required', pageMetadata.requiredFieldStatus?.toLowerCase() === 'pass')}
            {renderExtractedFields('Extracted Fields', pageMetadata.extractedFields, 'extracted')}
            {renderExtractedFields('Transaction Extracted Fields', pageMetadata.txnExtractedFields, 'txnExtracted')}
            {!pageMetadata.validationFields?.length && !pageMetadata.requiredFields?.length && !pageMetadata.extractedFields?.length && !pageMetadata.txnExtractedFields?.length && (
              <Box sx={styles.emptyState}>
                <InfoOutlinedIcon sx={styles.emptyStateIcon} />
                <Typography color="text.secondary">No test validation fields were found for this page.</Typography>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={styles.actionBar}>
            <Button variant="contained" onClick={() => setOpen(false)} sx={{ boxShadow: 'none' }}>
              Close
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
};

export default PageValidationResults;
