import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogActions, Button, TextField, Typography, Box, Checkbox, FormControlLabel, Autocomplete, IconButton, Paper, DialogContent } from '@mui/material';
import { CheckCircle, Delete } from '@mui/icons-material';
import { useSnackbar } from './SnackbarProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import { getAllDocumentVersionsByTypeUId } from '../../functions/versionFunctions/getAllDocumentVersions';
import { DocumentVersionModel } from '../../models/DocumentVersionModel';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import FileCopyIcon from '@mui/icons-material/FileCopy';
import { AppConstants } from '../../constants/appConstants';

interface DocumentCreationDialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit: (formData: Record<string, any>) => void;
  loading?: boolean;
  formData?: Record<string, any>;
  onFieldChange?: (fieldName: string, value: any) => void;
  submitButtonDisabled?: boolean;
  isDocumentList?: boolean;
  users?: Array<{ uId: string; name: string; role: string }>;
  taskCenterRoles?: Array<{ value: string; label: string }>;
  pdfDocumentTypeUId?: string;
  stateUId?: string;
}

const DocumentCreationDialog: React.FC<DocumentCreationDialogProps> = ({ open, title, onClose, onSubmit, loading = false, formData = {}, onFieldChange = () => {}, submitButtonDisabled = false, isDocumentList = true, users = [], taskCenterRoles = [], pdfDocumentTypeUId, stateUId }) => {
  const { showSnackbar } = useSnackbar();
  const [formState, setFormState] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [copyFromExistingVersionDialogOpen, setCopyFromExistingVersionDialogOpen] = useState(false);
  const [existingVersions, setExistingVersions] = useState<DocumentVersionModel[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersionModel | null>(null);
  // Modern theme colors matching the design
  const colors = {
    primary: '#1e3a5f',
    primaryDark: '#15294a',
    secondary: '#6b46c1',
    success: '#059669',
    error: '#dc2626',
    warning: '#d97706',
    background: '#ffffff',
    surface: '#f8fafc',
    border: '#e2e8f0',
    borderHover: '#cbd5e0',
    text: {
      primary: '#1e3a5f',
      secondary: '#4a5568',
      muted: '#718096',
    },
    gradient: 'linear-gradient(135deg, #3b5998 0%, #a8c0e8 50%, #d9e8f5 100%)',
    gradientHover: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    dialogBackground: 'linear-gradient(180deg, #e8f0f8 0%, #f0f4f8 50%, #f8fafc 100%)',
  };

  useEffect(() => {
    if (open) {
      setFormState(formData || {});
      setFiles({});
      setErrors({});
    }
  }, [open, formData]);

  const handleChange = (name: string, value: any) => {
    setFormState((prev) => ({ ...prev, [name]: value }));
    if (onFieldChange) {
      onFieldChange(name, value);
    }

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }

    // Clear documentType error when either checkbox is selected
    if ((name === 'isTransactionDocument' || name === 'isComplianceDocument') && value) {
      setErrors((prev) => ({ ...prev, documentType: null }));
    }
  };

  // Fixed handleFileChange function
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const selectedFile = e.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    // Get allowed types from config or default to .pdf
    const allowedTypes = ['.pdf'];
    const fileName = selectedFile.name.toLowerCase();
    const fileExtension = fileName.substring(fileName.lastIndexOf('.'));

    const isAllowed = allowedTypes.includes(fileExtension);

    if (!isAllowed) {
      showSnackbar(`Only ${allowedTypes.join(', ')} files are allowed`, 'error');
      // File validation failed, no need to reset input as it's created dynamically
      return;
    }

    if (selectedFile.size > AppConstants.maxUploadFileSizeBytes) {
      showSnackbar(`File size must be less than ${AppConstants.Upload.maxFileSizeMb}MB`, 'error');
      // File validation failed, no need to reset input as it's created dynamically
      return;
    }

    // Check if file is empty
    if (selectedFile.size === 0) {
      showSnackbar('File cannot be empty', 'error');
      return;
    }

    // Update files state
    setFiles((prev) => {
      const newFiles = { ...prev, [fieldName]: selectedFile };
      return newFiles;
    });

    // Update form state
    setFormState((prev) => {
      const newFormState = { ...prev, [fieldName]: selectedFile };
      return newFormState;
    });

    // Call external field change handler
    if (onFieldChange) {
      onFieldChange(fieldName, selectedFile);
    }

    // Clear validation error for this field when file is successfully added
    if (errors[fieldName]) {
      setErrors((prev) => ({ ...prev, [fieldName]: null }));
    }

    showSnackbar('File added successfully', 'success');
  };

  // Fixed handleFileDrop function
  const handleFileDrop = (file: File, fieldName: string) => {
    if (!file) {
      return;
    }

    // Get allowed types from config or default to .pdf
    const allowedTypes = ['.pdf'];
    const fileName = file.name.toLowerCase();
    const fileExtension = fileName.substring(fileName.lastIndexOf('.'));

    const isAllowed = allowedTypes.includes(fileExtension);

    if (!isAllowed) {
      showSnackbar(`Only ${allowedTypes.join(', ')} files are allowed`, 'error');
      return;
    }

    if (file.size > AppConstants.maxUploadFileSizeBytes) {
      showSnackbar(`File size must be less than ${AppConstants.Upload.maxFileSizeMb}MB`, 'error');
      return;
    }

    // Check if file is empty
    if (file.size === 0) {
      showSnackbar('File cannot be empty', 'error');
      return;
    }

    // Update files state
    setFiles((prev) => {
      const newFiles = { ...prev, [fieldName]: file };
      return newFiles;
    });

    // Update form state
    setFormState((prev) => {
      const newFormState = { ...prev, [fieldName]: file };
      return newFormState;
    });

    // Call external field change handler
    if (onFieldChange) {
      onFieldChange(fieldName, file);
    }

    // Clear validation error for this field when file is successfully added
    if (errors[fieldName]) {
      setErrors((prev) => ({ ...prev, [fieldName]: null }));
    }

    showSnackbar('File added successfully', 'success');
  };

  // Fixed handleRemoveFile function
  const handleRemoveFile = (fieldName: string) => {
    // Update files state
    setFiles((prev) => {
      const newFiles = { ...prev, [fieldName]: null };
      return newFiles;
    });

    // Update form state
    setFormState((prev) => {
      const newFormState = { ...prev, [fieldName]: null };
      return newFormState;
    });

    // Call external field change handler
    if (onFieldChange) {
      onFieldChange(fieldName, null);
    }

    showSnackbar('File removed successfully', 'success');
  };

  const validateField = (fieldName: string, value: any): string | null => {
    if (fieldName === 'name' && (!value || value.trim() === '')) {
      return 'Document name is required';
    }
    if (fieldName === 'version' && (!value || value.trim() === '')) {
      return 'Version is required';
    }
    if (fieldName === 'validFrom' && !value) {
      return 'Valid from date is required';
    }
    // Valid till is optional, no required validation needed
    if (fieldName === 'assignedTo' && (!value || value.trim() === '')) {
      return 'Assigned to is required';
    }
    if (fieldName === 'role' && (!value || value.trim() === '')) {
      return 'Task center assignee role is required';
    }
    if (fieldName === 'file') {
      if (!value) {
        return 'Blank template is required';
      }

      // Validate file type
      if (value instanceof File) {
        const fileName = value.name.toLowerCase();
        if (!fileName.endsWith('.pdf')) {
          return 'Only PDF files are allowed for blank template';
        }

        if (value.size > AppConstants.maxUploadFileSizeBytes) {
          return `File size must be less than ${AppConstants.Upload.maxFileSizeMb}MB`;
        }

        // Validate file is not empty
        if (value.size === 0) {
          return 'File cannot be empty';
        }
      }
    }

    // Validate actual document if provided
    if (fieldName === 'actualDocument' && value) {
      if (value instanceof File) {
        const fileName = value.name.toLowerCase();
        if (!fileName.endsWith('.pdf')) {
          return 'Only PDF files are allowed for actual document';
        }
        if (value.size > AppConstants.maxUploadFileSizeBytes) {
          return `File size must be less than ${AppConstants.Upload.maxFileSizeMb}MB`;
        }
        if (value.size === 0) {
          return 'File cannot be empty';
        }
      }
    }

    // Date validation: Valid Till must be greater than Valid From (only when both dates are provided)
    if (fieldName === 'validTill' && value && formState.validFrom) {
      const validFromDate = dayjs(formState.validFrom);
      const validTillDate = dayjs(value);
      if (validTillDate.isSame(validFromDate) || validTillDate.isBefore(validFromDate)) {
        return 'Valid till date must be greater than valid from date';
      }
    }

    if (fieldName === 'validFrom' && value && formState.validTill) {
      const validFromDate = dayjs(value);
      const validTillDate = dayjs(formState.validTill);
      if (validTillDate.isSame(validFromDate) || validTillDate.isBefore(validFromDate)) {
        return 'Valid till date must be greater than valid from date';
      }
    }

    return null;
  };

  const handleSubmit = () => {
    setHasSubmitted(true);
    const newErrors: Record<string, string | null> = {};

    // Base required fields that are always present
    const requiredFields = ['version', 'validFrom', 'assignedTo', 'file'];

    // Add fields that are only present in document list dialog
    if (isDocumentList) {
      requiredFields.push('name', 'role');
    }

    requiredFields.forEach((field) => {
      const error = validateField(field, formState[field]);
      if (error) {
        newErrors[field] = error;
      }
    });

    // Validate date comparison if both dates are provided
    if (formState.validFrom && formState.validTill) {
      const validFromDate = dayjs(formState.validFrom);
      const validTillDate = dayjs(formState.validTill);
      if (validTillDate.isSame(validFromDate) || validTillDate.isBefore(validFromDate)) {
        newErrors.validTill = 'Valid till date must be greater than valid from date';
      }
    }

    // Validate that at least one document type is selected (only for document list)
    if (isDocumentList) {
      const isTransaction = formState.isTransactionDocument;
      const isCompliance = formState.isComplianceDocument;

      if (!isTransaction && !isCompliance) {
        newErrors.documentType = 'Please select at least one document type (Transaction or Compliance)';
      }
    }

    setErrors(newErrors);

    const hasErrors = Object.values(newErrors).some((e) => e !== null);

    if (hasErrors) {
      showSnackbar('Please fix the validation errors before submitting', 'error');
      return;
    }

    onSubmit(formState);
  };

  const getApprovalRoleOptions = () => {
    // If taskCenterRoles are provided, use them and add Compliance Trainer if not already present
    if (taskCenterRoles.length > 0) {
      const hasComplianceTrainer = taskCenterRoles.some((role) => role.value === 'Compliance Trainer' || role.label === 'Compliance Trainer');

      if (hasComplianceTrainer) {
        return taskCenterRoles;
      } else {
        const rolesWithCompliance = [...taskCenterRoles];
        return rolesWithCompliance;
      }
    }

    // Fallback to default roles if no taskCenterRoles provided
    return [];
  };

  useEffect(() => {
    const isTransaction = formState.isTransactionDocument;
    const isCompliance = formState.isComplianceDocument;

    // Find the read-only name for the default roles
    if (isTransaction && !isCompliance) {
      const transactionRole = taskCenterRoles.find((role) => role.label === 'Transaction Trainer' || role.value === 'transaction_trainer');
      if (transactionRole) {
        setFormState((prev) => ({ ...prev, role: transactionRole.value }));
      }
    } else if (isCompliance && !isTransaction) {
      const complianceRole = taskCenterRoles.find((role) => role.label === 'Compliance Trainer' || role.value === 'compliance_trainer');
      if (complianceRole) {
        setFormState((prev) => ({ ...prev, role: complianceRole.value }));
      }
    }
  }, [formState.isTransactionDocument, formState.isComplianceDocument, taskCenterRoles]);

  const SectionTitle = ({ children, required = false, showCopyLink = false }: { children: React.ReactNode; required?: boolean; showCopyLink?: boolean }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
      <Typography
        variant="h6"
        sx={{
          fontWeight: 700,
          color: colors.text.primary,
          fontSize: '16px',
        }}
      >
        {children}
      </Typography>
      {required && (
        <Typography
          component="span"
          sx={{
            color: colors.error,
            fontSize: '24px',
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          *
        </Typography>
      )}
      {showCopyLink && !isDocumentList && pdfDocumentTypeUId && stateUId && (
        <Box
          component="span"
          onClick={() => handleCopyFromExistingVersion()}
          sx={{
            border: `1px solid ${colors.border}`,
            borderRadius: '10px',
            padding: '6px 8px',
            marginLeft: 'auto',
            color: 'white',
            background: '#496daf',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            transition: 'color 0.2s',
            '&:hover': {
              color: 'white',
              background: '#3b5998',
            },
          }}
        >
          <span>
            <FileCopyIcon fontSize="small" />
          </span>
          Copy from existing version
        </Box>
      )}
    </Box>
  );
  // Updated FileUploadBox component with better file state handling
  const FileUploadBox = ({ fieldName, title, required = false, file }: { fieldName: string; title: string; required?: boolean; file?: File | null }) => {
    // Get the actual file from files state, fallback to prop
    const currentFile = files[fieldName] || file;

    return (
      <Box sx={{ flex: 1 }}>
        <Paper
          elevation={0}
          sx={{
            border: `2px dashed ${hasSubmitted && errors[fieldName] ? colors.error : currentFile ? colors.success : colors.borderHover}`,
            borderRadius: '12px',
            p: '30px 20px',
            textAlign: 'center',
            cursor: 'pointer',
            backgroundColor: hasSubmitted && errors[fieldName] ? `${colors.error}08` : currentFile ? `${colors.success}08` : colors.surface,
            minHeight: 180,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            transition: 'all 0.3s ease-in-out',
            '&:hover': {
              backgroundColor: hasSubmitted && errors[fieldName] ? `${colors.error}12` : currentFile ? `${colors.success}12` : '#eef2ff',
              borderColor: hasSubmitted && errors[fieldName] ? colors.error : currentFile ? colors.success : colors.primary,
            },
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const droppedFile = e.dataTransfer.files[0];
            if (droppedFile) {
              handleFileDrop(droppedFile, fieldName);
            }
          }}
          onClick={() => {
            // Create a new file input element dynamically
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.pdf,application/pdf';
            input.style.display = 'none';

            input.onchange = (e) => {
              const target = e.target as HTMLInputElement;
              const file = target.files?.[0];
              if (file) {
                handleFileChange({ target } as React.ChangeEvent<HTMLInputElement>, fieldName);
              }
            };
            // Add to DOM temporarily and trigger click
            document.body.appendChild(input);
            input.click();
            document.body.removeChild(input);
          }}
        >
          <Box
            sx={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: '#3b5998',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '28px',
              mb: 2,
            }}
          >
            {currentFile ? '✓' : <CloudUploadIcon />}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, mb: 1 }}>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
                color: colors.text.primary,
                fontSize: '15px',
              }}
            >
              {title}
            </Typography>
            {required && (
              <Typography
                component="span"
                sx={{
                  color: colors.error,
                  fontSize: '24x',
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                *
              </Typography>
            )}
          </Box>
          {currentFile ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
              <CheckCircle sx={{ color: colors.success, fontSize: 20 }} />
              <Typography
                variant="body2"
                sx={{
                  color: colors.success,
                  fontWeight: 600,
                  wordBreak: 'break-all',
                  maxWidth: '200px',
                  fontSize: '14px',
                }}
              >
                {currentFile.name}
              </Typography>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveFile(fieldName);
                }}
                sx={{
                  color: colors.error,
                  '&:hover': {
                    backgroundColor: `${colors.error}12`,
                  },
                }}
              >
                <Delete fontSize="small" />
              </IconButton>
            </Box>
          ) : (
            <Typography
              variant="body2"
              sx={{
                color: hasSubmitted && errors[fieldName] ? colors.error : colors.text.muted,
                fontSize: '13px',
              }}
            >
              {`Click to upload or drag and drop (PDF, max ${AppConstants.Upload.maxFileSizeMb}MB)`}
            </Typography>
          )}
        </Paper>
        {/* Validation Error Display */}
        {hasSubmitted && errors[fieldName] && (
          <Box
            sx={{
              mt: 1,
              p: 2,
              backgroundColor: `${colors.error}08`,
              borderRadius: 1,
              border: `1px solid ${colors.error}40`,
            }}
          >
            <Typography
              variant="body2"
              sx={{
                color: colors.error,
                fontSize: '0.875rem',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <Box
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  backgroundColor: colors.error,
                  flexShrink: 0,
                }}
              />
              {errors[fieldName]}
            </Typography>
          </Box>
        )}
      </Box>
    );
  };

  const handleCopyFromExistingVersion = async () => {
    if (!pdfDocumentTypeUId || !stateUId) {
      showSnackbar('Document type and state information is required to load versions', 'error');
      return;
    }

    setCopyFromExistingVersionDialogOpen(true);
    setLoadingVersions(true);

    try {
      const versions = await getAllDocumentVersionsByTypeUId(pdfDocumentTypeUId, stateUId);
      if (versions && Array.isArray(versions)) {
        setExistingVersions(versions);
      } else {
        setExistingVersions([]);
        showSnackbar('No existing versions found', 'info');
      }
    } catch (error) {
      console.error('Error fetching versions:', error);
      showSnackbar('Failed to load existing versions', 'error');
      setExistingVersions([]);
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleVersionSelect = (version: DocumentVersionModel | null) => {
    setSelectedVersion(version);
    if (version) {
      if (version.validFrom) {
        handleChange('validFrom', version.validFrom);
      }
      if (version.validTo) {
        handleChange('validTill', version.validTo);
      }
      if (version.isDocumentVersionStretched !== undefined) {
        handleChange('isDocumentVersionStretched', version.isDocumentVersionStretched);
      }
      if (version.assignedToName) {
        handleChange('assignedTo', version.assignedToName);
        handleChange('assignedToName', version.assignedToName);
      }
      handleChange('existingPdfDocumentVersionUId', version.uId);
      handleChange('isCopy', true);
      handleChange('isActualDocumentversionPresent', version.isActualDocumentversionPresent || false);

      setCopyFromExistingVersionDialogOpen(false);
      showSnackbar('Version details copied successfully', 'success');
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Dialog
        open={open}
        onClose={onClose}
        fullWidth
        maxWidth="md"
        PaperProps={{
          sx: {
            borderRadius: '20px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            overflow: 'hidden',
          },
        }}
      >
        <DialogTitle
          sx={{
            background: 'linear-gradient(135deg,rgb(40, 88, 150) 0%,rgb(170, 199, 228) 100%)',
            color: 'white',
            padding: '24px 32px',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            m: 0,
          }}
        >
          <Box
            sx={{
              width: 44,
              height: 44,
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(10px)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            }}
          >
            <FileCopyIcon sx={{ fontSize: 24, color: 'white' }} />
          </Box>
          <Typography
            sx={{
              fontSize: '22px',
              fontWeight: 600,
              letterSpacing: '0.3px',
              color: 'white',
            }}
          >
            {title}
          </Typography>
        </DialogTitle>

        <Box sx={{ p: '40px' }} overflow="auto">
          {/* Document Details Section */}
          <Box sx={{ mb: 5 }}>
            <SectionTitle required showCopyLink={true}>
              Document Details
            </SectionTitle>

            <Box sx={{ display: 'flex', gap: 3, mb: 3 }}>
              {isDocumentList && (
                <Box sx={{ flex: 1 }}>
                  <TextField
                    fullWidth
                    label="Document Name"
                    placeholder="Enter document name"
                    value={formState.name || ''}
                    onChange={(e) => handleChange('name', e.target.value)}
                    error={hasSubmitted && !!errors.name}
                    helperText={hasSubmitted ? errors.name : ''}
                    required
                    size="small"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        backgroundColor: colors.background,
                        borderRadius: '10px',
                        '& fieldset': {
                          borderWidth: '2px',
                          borderColor: colors.border,
                        },
                        '&:hover fieldset': {
                          borderColor: colors.borderHover,
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: colors.primary,
                          boxShadow: `0 0 0 3px ${colors.primary}1a`,
                        },
                      },
                      '& .MuiInputLabel-root': {
                        fontSize: '14px',
                        fontWeight: 600,
                        color: colors.text.secondary,
                        '&.Mui-focused': {
                          color: colors.primary,
                        },
                      },
                      '& .MuiOutlinedInput-input': {
                        padding: '12px 16px',
                        fontSize: '15px',
                      },
                    }}
                  />
                </Box>
              )}

              {/*if typed version name is same as version name from which we are copying from, then show error */}
              <Box sx={{ flex: 1 }}>
                <TextField
                  fullWidth
                  label="Version"
                  placeholder="e.g., 1.0"
                  value={formState.version || ''}
                  onChange={(e) => handleChange('version', e.target.value)}
                  error={(hasSubmitted && !!errors.version) || (formState.isCopy && formState.version === selectedVersion?.versionName)}
                  helperText={formState.isCopy && formState.version === selectedVersion?.versionName ? 'Version name cannot be the same as the version you are copying from' : hasSubmitted ? errors.version : ''}
                  required
                  size="small"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      backgroundColor: colors.background,
                      borderRadius: '10px',
                      '& fieldset': {
                        borderWidth: '2px',
                        borderColor: colors.border,
                      },
                      '&:hover fieldset': {
                        borderColor: colors.borderHover,
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: colors.primary,
                        boxShadow: `0 0 0 3px ${colors.primary}1a`,
                      },
                    },
                    '& .MuiInputLabel-root': {
                      fontSize: '14px',
                      fontWeight: 600,
                      color: colors.text.secondary,
                      '&.Mui-focused': {
                        color: colors.primary,
                      },
                    },
                    '& .MuiOutlinedInput-input': {
                      padding: '12px 16px',
                      fontSize: '15px',
                    },
                  }}
                />
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 3 }}>
              <Box sx={{ flex: 1 }}>
                <DatePicker
                  label="Valid From"
                  value={formState.validFrom ? dayjs(formState.validFrom) : null}
                  onChange={(newValue) => {
                    handleChange('validFrom', newValue?.toISOString());
                  }}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: 'small',
                      required: true,
                      error: hasSubmitted && !!errors.validFrom,
                      helperText: hasSubmitted ? errors.validFrom : '',
                      sx: {
                        '& .MuiOutlinedInput-root': {
                          backgroundColor: colors.background,
                          borderRadius: '10px',
                          '& fieldset': {
                            borderWidth: '2px',
                            borderColor: colors.border,
                          },
                          '&:hover fieldset': {
                            borderColor: colors.borderHover,
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: colors.primary,
                            boxShadow: `0 0 0 3px ${colors.primary}1a`,
                          },
                        },
                        '& .MuiInputLabel-root': {
                          fontSize: '14px',
                          fontWeight: 600,
                          color: colors.text.secondary,
                          '&.Mui-focused': {
                            color: colors.primary,
                          },
                        },
                        '& .MuiOutlinedInput-input': {
                          padding: '12px 16px',
                          fontSize: '15px',
                        },
                      },
                    },
                  }}
                />
              </Box>

              <Box sx={{ flex: 1 }}>
                <DatePicker
                  label="Valid Till"
                  value={formState.validTill ? dayjs(formState.validTill) : null}
                  onChange={(newValue) => {
                    handleChange('validTill', newValue?.toISOString());
                  }}
                  minDate={formState.validFrom ? dayjs(formState.validFrom).add(1, 'day') : undefined}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: 'small',
                      placeholder: 'dd-mm-yyyy',
                      error: hasSubmitted && !!errors.validTill,
                      helperText: hasSubmitted ? errors.validTill : '',
                      sx: {
                        '& .MuiOutlinedInput-root': {
                          backgroundColor: colors.background,
                          borderRadius: '10px',
                          '& fieldset': {
                            borderWidth: '2px',
                            borderColor: colors.border,
                          },
                          '&:hover fieldset': {
                            borderColor: colors.borderHover,
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: colors.primary,
                            boxShadow: `0 0 0 3px ${colors.primary}1a`,
                          },
                        },
                        '& .MuiInputLabel-root': {
                          fontSize: '14px',
                          fontWeight: 600,
                          color: colors.text.secondary,
                          '&.Mui-focused': {
                            color: colors.primary,
                          },
                        },
                        '& .MuiOutlinedInput-input': {
                          padding: '12px 16px',
                          fontSize: '15px',
                        },
                      },
                    },
                  }}
                />
              </Box>
            </Box>
          </Box>

          {/* Document Type Selection Section - Only show for document list */}
          {isDocumentList && (
            <Box sx={{ mb: 5 }}>
              <SectionTitle required>Document Type Selection</SectionTitle>

              <Box sx={{ display: 'flex', gap: 3, mb: 3 }}>
                <Paper
                  className="hover:scale-106 hover:shadow-lg relative h-full hover:bg-[var(--info-light)"
                  onClick={() => handleChange('isTransactionDocument', !formState.isTransactionDocument)}
                  elevation={1}
                  sx={{
                    flex: 1,
                    p: 3,
                    borderRadius: 2,
                    backgroundColor: colors.background,
                    border: formState.isTransactionDocument ? `2px solid ${colors.secondary}` : `1px solid ${colors.border}`,
                    transition: 'all 0.2s ease-in-out',
                  }}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!formState.isTransactionDocument}
                        disabled={true}
                        sx={{
                          color: colors.secondary,
                          '&.Mui-checked': {
                            color: colors.secondary,
                          },
                        }}
                        size="small"
                      />
                    }
                    label={<Typography sx={{ fontWeight: 600, color: colors.text.primary }}>Transaction Document</Typography>}
                    sx={{ mb: 1 }}
                  />
                  <Typography
                    variant="body2"
                    sx={{
                      color: colors.text.secondary,
                      ml: 4,
                      lineHeight: 1.5,
                    }}
                  >
                    Documents reviewed by the Transaction Team.
                  </Typography>
                </Paper>

                <Paper
                  className="hover:scale-106 hover:shadow-lg relative h-full hover:bg-[var(--info-light)"
                  onClick={() => handleChange('isComplianceDocument', !formState.isComplianceDocument)}
                  elevation={1}
                  sx={{
                    flex: 1,
                    p: 3,
                    borderRadius: 2,
                    backgroundColor: colors.background,
                    border: formState.isComplianceDocument ? `2px solid ${colors.secondary}` : `1px solid ${colors.border}`,
                    transition: 'all 0.2s ease-in-out',
                  }}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!formState.isComplianceDocument}
                        disabled={true}
                        sx={{
                          color: colors.secondary,
                          '&.Mui-checked': {
                            color: colors.secondary,
                          },
                        }}
                        size="small"
                      />
                    }
                    label={<Typography sx={{ fontWeight: 600, color: colors.text.primary }}>Compliance Document</Typography>}
                    sx={{ mb: 1 }}
                  />
                  <Typography
                    variant="body2"
                    sx={{
                      color: colors.text.secondary,
                      ml: 4,
                      lineHeight: 1.5,
                    }}
                  >
                    Documents reviewed by the State Broker or BTA.
                  </Typography>
                </Paper>
              </Box>

              {/* Document Type Error Message */}
              {errors.documentType && (
                <Typography
                  variant="body2"
                  sx={{
                    color: colors.error,
                    mt: 1,
                    ml: 1,
                    fontSize: '0.875rem',
                  }}
                >
                  {errors.documentType}
                </Typography>
              )}
            </Box>
          )}

          {/* Document Version Stretched Section - Show for both document list and version creation */}
          <Box sx={{ mb: 5 }}>
            <SectionTitle>Document Version Settings</SectionTitle>

            <Box
              onClick={() => handleChange('isDocumentVersionStretched', !formState.isDocumentVersionStretched)}
              sx={{
                border: `2px solid ${formState.isDocumentVersionStretched ? colors.primary : colors.border}`,
                borderRadius: '12px',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                cursor: 'pointer',
                transition: 'all 0.3s',
                '&:hover': {
                  background: '#edf2f7',
                  borderColor: colors.borderHover,
                },
              }}
            >
              <Checkbox
                checked={!!formState.isDocumentVersionStretched}
                sx={{
                  width: 20,
                  height: 20,
                  color: colors.primary,
                  '&.Mui-checked': {
                    color: colors.primary,
                  },
                }}
                size="small"
              />
              <Typography sx={{ fontSize: '15px', fontWeight: 500, color: colors.text.primary, cursor: 'pointer' }}>Document Version Stretched</Typography>
            </Box>
          </Box>

          {/* Assignment Roles Section */}
          <Box sx={{ mb: 5 }}>
            <SectionTitle required>Assignment Roles</SectionTitle>

            <Box sx={{ display: 'flex', gap: 3 }}>
              <Box sx={{ flex: 1 }}>
                <Autocomplete
                  options={users}
                  getOptionLabel={(option) => option.name}
                  value={users.find((user) => user.name === formState.assignedTo) || null}
                  onChange={(_, newValue) => {
                    handleChange('assignedTo', newValue?.name || '');
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Intake Tool Training Assigned To"
                      placeholder="Select assignee"
                      size="small"
                      required
                      error={hasSubmitted && !!errors.assignedTo}
                      helperText={hasSubmitted ? errors.assignedTo : ''}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          backgroundColor: colors.background,
                          borderRadius: '10px',
                          '& fieldset': {
                            borderWidth: '2px',
                            borderColor: colors.border,
                          },
                          '&:hover fieldset': {
                            borderColor: colors.borderHover,
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: colors.primary,
                            boxShadow: `0 0 0 3px ${colors.primary}1a`,
                          },
                        },
                        '& .MuiInputLabel-root': {
                          fontSize: '14px',
                          fontWeight: 600,
                          color: colors.text.secondary,
                          '&.Mui-focused': {
                            color: colors.primary,
                          },
                        },
                        '& .MuiOutlinedInput-input': {
                          padding: '12px 16px',
                          fontSize: '15px',
                        },
                      }}
                    />
                  )}
                  ListboxProps={{
                    style: {
                      maxHeight: '200px',
                    },
                  }}
                  slotProps={{
                    popper: {
                      placement: 'bottom-start',
                      modifiers: [
                        {
                          name: 'preventOverflow',
                          enabled: true,
                          options: {
                            boundary: 'viewport',
                          },
                        },
                      ],
                    },
                  }}
                />
              </Box>
              {isDocumentList && (
                <Box sx={{ flex: 1 }}>
                  <Autocomplete
                    options={getApprovalRoleOptions()}
                    getOptionLabel={(option) => option.label}
                    value={getApprovalRoleOptions().find((option) => option.value === formState.role) || null}
                    onChange={(_, newValue) => {
                      handleChange('role', newValue?.value || '');
                    }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Task Center Assignee Role"
                        placeholder="Select role"
                        size="small"
                        required
                        error={hasSubmitted && !!errors.role}
                        helperText={hasSubmitted ? errors.role : ''}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            backgroundColor: colors.background,
                            borderRadius: '10px',
                            '& fieldset': {
                              borderWidth: '2px',
                              borderColor: colors.border,
                            },
                            '&:hover fieldset': {
                              borderColor: colors.borderHover,
                            },
                            '&.Mui-focused fieldset': {
                              borderColor: colors.primary,
                              boxShadow: `0 0 0 3px ${colors.primary}1a`,
                            },
                          },
                          '& .MuiInputLabel-root': {
                            fontSize: '14px',
                            fontWeight: 600,
                            color: colors.text.secondary,
                            '&.Mui-focused': {
                              color: colors.primary,
                            },
                          },
                          '& .MuiOutlinedInput-input': {
                            padding: '12px 16px',
                            fontSize: '15px',
                          },
                        }}
                      />
                    )}
                    ListboxProps={{
                      style: {
                        maxHeight: '200px',
                      },
                    }}
                    slotProps={{
                      popper: {
                        placement: 'bottom-start',
                        modifiers: [
                          {
                            name: 'preventOverflow',
                            enabled: true,
                            options: {
                              boundary: 'viewport',
                            },
                          },
                        ],
                      },
                    }}
                  />
                </Box>
              )}
            </Box>
          </Box>

          {/* File Uploads Section */}
          <Box sx={{ mb: 5 }}>
            <SectionTitle>File Uploads</SectionTitle>

            <Box sx={{ display: 'flex', gap: 3 }}>
              <FileUploadBox fieldName="file" title="Blank Template" required={true} file={files.file} />

              <FileUploadBox fieldName="actualDocument" title="Signed/Completed Document" required={false} file={files.actualDocument} />
            </Box>
          </Box>
        </Box>

        <Box
          sx={{
            display: 'flex',
            gap: 1.5,
            justifyContent: 'flex-end',
            paddingTop: '20px',
            borderTop: `2px solid ${colors.border}`,
            px: '40px',
            pb: '20px',
          }}
        >
          <Button
            onClick={onClose}
            variant="outlined"
            size="large"
            sx={{
              padding: '12px 28px',
              borderRadius: '10px',
              fontSize: '15px',
              fontWeight: 600,
              textTransform: 'none',
              background: '#edf2f7',
              borderColor: 'transparent',
              color: colors.text.secondary,
              '&:hover': {
                background: '#e2e8f0',
                borderColor: 'transparent',
                color: 'black',
              },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitButtonDisabled || loading || (formState.isCopy && formState.version === selectedVersion?.versionName)}
            variant="contained"
            size="large"
            sx={{
              padding: '12px 28px',
              borderRadius: '10px',
              fontSize: '15px',
              fontWeight: 600,
              textTransform: 'none',
              background: '#1a365d',
              boxShadow: 'none',
              '&:hover': {
                background: '#2563eb',
                transform: 'translateY(-2px)',
              },
              '&:disabled': {
                background: colors.text.muted,
              },
            }}
          >
            {loading || submitButtonDisabled ? 'Saving...' : 'Save Document'}
          </Button>
        </Box>
      </Dialog>

      {/* Copy from Existing Version Dialog */}
      <Dialog
        open={copyFromExistingVersionDialogOpen}
        onClose={() => {
          setCopyFromExistingVersionDialogOpen(false);
          setSelectedVersion(null);
        }}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 3,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          },
        }}
      >
        <DialogTitle
          sx={{
            fontWeight: 700,
            fontSize: '1.2rem',
            color: colors.primary,
            borderBottom: `2px solid ${colors.border}`,
            py: 2,
            px: 3,
          }}
        >
          Copy from Existing Version
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <Box sx={{ mb: 2 }}>
            <Typography
              variant="body2"
              sx={{
                color: colors.text.secondary,
                mt: 2,
                mb: 2,
              }}
            >
              Select an existing version to copy version number, valid from, and valid to dates.
            </Typography>
            <Autocomplete
              options={existingVersions}
              getOptionLabel={(option) => `${option.versionName || 'N/A'} - ${option.validFrom ? dayjs(option.validFrom).format('MM/DD/YYYY') : 'N/A'} to ${option.validTo ? dayjs(option.validTo).format('MM/DD/YYYY') : 'N/A'}`}
              value={selectedVersion}
              onChange={(_, newValue) => handleVersionSelect(newValue)}
              loading={loadingVersions}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Select Version"
                  placeholder="Choose a version..."
                  size="small"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      backgroundColor: colors.background,
                      borderRadius: '10px',
                      '& fieldset': {
                        borderWidth: '2px',
                        borderColor: colors.border,
                      },
                      '&:hover fieldset': {
                        borderColor: colors.borderHover,
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: colors.primary,
                        boxShadow: `0 0 0 3px ${colors.primary}1a`,
                      },
                    },
                    '& .MuiInputLabel-root': {
                      fontSize: '14px',
                      fontWeight: 600,
                      color: colors.text.secondary,
                      '&.Mui-focused': {
                        color: colors.primary,
                      },
                    },
                    '& .MuiOutlinedInput-input': {
                      padding: '12px 16px',
                      fontSize: '15px',
                    },
                  }}
                />
              )}
              ListboxProps={{
                style: {
                  maxHeight: '300px',
                },
              }}
              slotProps={{
                popper: {
                  placement: 'bottom-start',
                  modifiers: [
                    {
                      name: 'preventOverflow',
                      enabled: true,
                      options: {
                        boundary: 'viewport',
                      },
                    },
                  ],
                },
              }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 2, borderTop: `1px solid ${colors.border}` }}>
          <Button
            onClick={() => {
              setCopyFromExistingVersionDialogOpen(false);
              setSelectedVersion(null);
            }}
            variant="outlined"
            size="medium"
            sx={{
              minWidth: 100,
              textTransform: 'none',
              borderRadius: 2,
              fontWeight: 600,
              borderColor: colors.border,
              color: colors.text.secondary,
              '&:hover': {
                borderColor: colors.text.secondary,
                backgroundColor: 'transparent',
                color: 'black',
              },
            }}
          >
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
};

export default DocumentCreationDialog;
