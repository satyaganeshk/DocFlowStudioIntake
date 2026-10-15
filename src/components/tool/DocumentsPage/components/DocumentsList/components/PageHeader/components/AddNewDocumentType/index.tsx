import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Autocomplete, Box, Button, Checkbox, Dialog, DialogContent, DialogTitle, FormControlLabel, Paper, TextField, Tooltip, Typography } from '@mui/material';
import { Add, Assignment } from '@mui/icons-material';
import { styles } from './styles';
import { useSnackbar } from '../../../../../../../../ui/SnackbarProvider';
import { usePermissions } from '../../../../../../../../../hooks/usePermissions';
import { addDocumentType } from '../../../../../../../../../functions/documentFunctions/addDocumentType';
import { DocumentPriority } from '../../../../../../../../../models/DocumentTypesModel';
// import CriticalPrioritySelector from './CriticalPrioritySelector'; // SDAI-2290 — commented out, see Task Center Priority block below

type TaskCenterRoleOption = {
  value: string;
  label: string;
};

interface Props {
  taskCenterRoles: TaskCenterRoleOption[];
  onAdded: () => void;
  onDuplicateNameSearch: (documentName: string) => void;
}

const AddNewDocumentType: React.FC<Props> = ({ taskCenterRoles, onAdded, onDuplicateNameSearch }) => {
  const { stateId } = useParams<{ stateId: string }>();
  const { showSnackbar } = useSnackbar();
  const { hasPermission } = usePermissions();
  const [open, setOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [documentName, setDocumentName] = useState<string>('');
  const [isTransactionDocument, setIsTransactionDocument] = useState<boolean>(false);
  const [isComplianceDocument, setIsComplianceDocument] = useState<boolean>(false);
  const [isUnformattedDocument, setIsUnformattedDocument] = useState<boolean>(false);
  const [role, setRole] = useState<string>('');
  const [complianceTaskAssigneeRole, setComplianceTaskAssigneeRole] = useState<string>('');
  const [transactionTaskAssigneeRole, setTransactionTaskAssigneeRole] = useState<string>('');
  const [critical, setCritical] = useState<boolean>(false);
  const [priority, setPriority] = useState<DocumentPriority>('');
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      setDocumentName('');
      setIsTransactionDocument(false);
      setIsComplianceDocument(false);
      setIsUnformattedDocument(false);
      setRole('');
      setComplianceTaskAssigneeRole('');
      setTransactionTaskAssigneeRole('');
      setCritical(false);
      setPriority('');
      setHasSubmitted(false);
    }
  }, [open]);

  const errors = useMemo(() => {
    const nextErrors: Record<string, string> = {};
    if (!documentName.trim()) nextErrors.documentName = 'Document name is required';
    if (!isTransactionDocument && !isComplianceDocument) nextErrors.documentType = 'Select at least one document type';
    if (isComplianceDocument && !complianceTaskAssigneeRole.trim()) nextErrors.complianceTaskAssigneeRole = 'Compliance task assignee role is required';
    if (isTransactionDocument && !transactionTaskAssigneeRole.trim()) nextErrors.transactionTaskAssigneeRole = 'Transaction task assignee role is required';
    return nextErrors;
  }, [documentName, isTransactionDocument, isComplianceDocument, complianceTaskAssigneeRole, transactionTaskAssigneeRole]);

  const isSubmitDisabled = loading || Object.keys(errors).length > 0;

  const handleSubmit = async () => {
    setHasSubmitted(true);
    if (Object.keys(errors).length > 0) {
      showSnackbar('Please fix the validation errors before submitting', 'error');
      return;
    }
    if (!stateId) {
      showSnackbar('State ID is missing', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await addDocumentType({
        stateUId: stateId,
        documentName: documentName.trim(),
        role: role.trim(),
        isComplianceDocument,
        isTransactionDocument,
        isUnformattedDocument,
        sla: 4,
        complianceTaskAssigneeRole: isComplianceDocument ? complianceTaskAssigneeRole.trim() : undefined,
        transactionTaskAssigneeRole: isTransactionDocument ? transactionTaskAssigneeRole.trim() : undefined,
        critical,
        priority: critical ? '' : priority,
      });

      if (response) {
        showSnackbar('Form is submitted successfully', 'success');
        setOpen(false);
        onAdded();
      }
    } catch (error) {
      console.error('Error uploading document:', error);
      const message = error instanceof Error && error.message ? error.message : "Couldn't save changes. Please try again";
      showSnackbar(`${message}. If you want to check the document`, 'error', {
        label: 'click here',
        onClick: () => {
          setOpen(false);
          onDuplicateNameSearch(documentName.trim());
        },
      });
      // Keep the dialog open so the user can correct the input (e.g. duplicate document name) and resubmit.
    } finally {
      setLoading(false);
    }
  };

  if (!hasPermission('addNewDocumentType')) return null;

  return (
    <>
      <Tooltip title="Add New Document Type">
        <Button variant="contained" size="small" onClick={() => setOpen(true)} startIcon={<Add />} sx={styles.trigger}>
          Add
        </Button>
      </Tooltip>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md" PaperProps={{ sx: styles.dialogPaper }}>
        <DialogTitle sx={styles.titleBar}>
          <Box display="flex" alignItems="center" gap={1}>
            <Assignment />
            Add New Document Type
          </Box>
        </DialogTitle>
        <DialogContent sx={styles.content}>
          <Box sx={styles.sectionsStack}>
            <Box>
              <Typography variant="body2" sx={styles.sectionLabel}>
                Document Name *
              </Typography>
              <TextField fullWidth size="medium" value={documentName} onChange={(e) => setDocumentName(e.target.value)} error={hasSubmitted && !!errors.documentName} helperText={hasSubmitted ? errors.documentName : ''} placeholder="Enter document name" sx={styles.textField} />
            </Box>
            <Box>
              <Typography variant="body2" sx={styles.sectionLabelNoMt}>
                Document Type Selection *
              </Typography>
              <Box sx={styles.cardsRow}>
                <Paper onClick={() => setIsTransactionDocument(!isTransactionDocument)} elevation={1} sx={styles.card(isTransactionDocument)}>
                  <FormControlLabel control={<Checkbox checked={!!isTransactionDocument} disabled sx={styles.cardCheckbox} size="small" />} label={<Typography sx={styles.cardLabel}>Transaction Document</Typography>} sx={styles.cardLabelRow} />
                  <Typography variant="body2" sx={styles.cardDescription}>
                    Documents reviewed by the Transaction Team.
                  </Typography>
                </Paper>
                <Paper onClick={() => setIsComplianceDocument(!isComplianceDocument)} elevation={1} sx={styles.card(isComplianceDocument)}>
                  <FormControlLabel control={<Checkbox checked={!!isComplianceDocument} disabled sx={styles.cardCheckbox} size="small" />} label={<Typography sx={styles.cardLabel}>Compliance Document</Typography>} sx={styles.cardLabelRow} />
                  <Typography variant="body2" sx={styles.cardDescription}>
                    Documents reviewed by the State Broker or BTA.
                  </Typography>
                </Paper>
              </Box>
              {hasSubmitted && errors.documentType && (
                <Typography variant="body2" sx={styles.errorText}>
                  {errors.documentType}
                </Typography>
              )}
            </Box>

            {/* SDAI-2290: TASK CENTER PRIORITY FIELDS — commented out until TC has fully implemented this feature on their end.
                The critical and priority values still default to false/'', are tracked in state, and are included
                in the submit payload — their defaults are harmless so there is no need to strip them from the API call.
                Once TC support is live and this becomes a priority for our agents, uncomment this block to surface
                the fields to users. */}
            {/* <Box>
              <Typography variant="body2" sx={styles.sectionLabelNoMt}>
                Task Center Priority
              </Typography>
              <Box sx={{ pl: 1 }}>
                <CriticalPrioritySelector
                  critical={critical}
                  priority={priority}
                  onChange={(c, p) => { setCritical(c); setPriority(p); }}
                  orientation="row"
                />
              </Box>
            </Box> */}
            <Box>
              {(isComplianceDocument || isTransactionDocument) && (
                <Typography variant="body2" sx={styles.sectionLabelNoMt}>
                  Assignment Roles *
                </Typography>
              )}

              {(isComplianceDocument || isTransactionDocument) && (
                <Box sx={styles.assigneeGrid}>
                  {isComplianceDocument && <Autocomplete options={taskCenterRoles} getOptionLabel={(option) => option.label} value={taskCenterRoles.find((option) => option.value === complianceTaskAssigneeRole) || null} onChange={(_, newValue) => setComplianceTaskAssigneeRole(newValue?.value || '')} renderInput={(params) => <TextField {...params} label="Compliance Task Assignee Role" placeholder="Select assignee" size="medium" required error={hasSubmitted && !!errors.complianceTaskAssigneeRole} helperText={hasSubmitted ? errors.complianceTaskAssigneeRole : ''} sx={styles.textField} />} />}
                  {isTransactionDocument && <Autocomplete options={taskCenterRoles} getOptionLabel={(option) => option.label} value={taskCenterRoles.find((option) => option.value === transactionTaskAssigneeRole) || null} onChange={(_, newValue) => setTransactionTaskAssigneeRole(newValue?.value || '')} renderInput={(params) => <TextField {...params} label="Transaction Task Assignee Role" placeholder="Select assignee" size="medium" required error={hasSubmitted && !!errors.transactionTaskAssigneeRole} helperText={hasSubmitted ? errors.transactionTaskAssigneeRole : ''} sx={styles.textField} />} />}
                </Box>
              )}
            </Box>
          </Box>
        </DialogContent>
        <Box sx={styles.footer}>
          <Button variant="outlined" onClick={() => setOpen(false)} disabled={loading} sx={styles.cancelButton}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSubmit} disabled={isSubmitDisabled} sx={styles.submitButton}>
            {loading ? 'Saving...' : 'Save Document'}
          </Button>
        </Box>
      </Dialog>
    </>
  );
};

export default AddNewDocumentType;
