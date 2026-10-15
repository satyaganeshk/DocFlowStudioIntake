import React, { useEffect, useState, useRef } from 'react';
import { Dialog, DialogTitle, DialogActions, Button, TextField, Typography, Box, Chip, Autocomplete, RadioGroup, FormControlLabel, Radio, FormLabel, InputAdornment, MenuItem, Checkbox, Tooltip, IconButton } from '@mui/material';
import { CheckCircle, Delete, Download, DriveFolderUpload, Info } from '@mui/icons-material';
import { FieldConfig, Options } from '../../models/FieldConfig';
import { useSnackbar } from './SnackbarProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import { Editor } from '@monaco-editor/react';

interface FormDialogProps {
  open: boolean;
  title: string;
  fields: FieldConfig[];
  onClose: () => void;
  onSubmit: (formData: Record<string, any>) => void;
  loading?: boolean;
  formData?: Record<string, any>;
  onFieldChange?: (fieldName: string, value: any) => void;
  isJson?: boolean;
  submitButtonDisabled?: boolean;
}

const FormDialog: React.FC<FormDialogProps> = ({ open, title, fields, onClose, onSubmit, loading = false, formData = {}, isJson, onFieldChange = () => {}, submitButtonDisabled = false }) => {
  const { showSnackbar } = useSnackbar();
  const [formState, setFormState] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (open) {
      setFormState(formData || {});
      setFiles({});
      setErrors({});
    }
  }, [open]);

  const handleChange = (name: string, value: any) => {
    const field = fields.find((f) => f.name === name);

    // Check if the field has typeOfInput set to "uppercase"
    if (field?.typeOfInput === 'uppercase') {
      value = value.toUpperCase(); // Convert to uppercase
    }

    // Update the form state
    setFormState((prev) => ({ ...prev, [name]: value }));
    if (onFieldChange) {
      onFieldChange(name, value);
    }

    // Validate the field
    if (field) {
      const error = validateField(field, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  // Function to handle file input change (from clicking the file input)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Find the file field config
      const fileField = fields.find((f) => f.name === fieldName);
      // Get allowed types from config or default to .pdf
      const allowedTypes = fileField?.validation?.fileType ? fileField.validation.fileType.split(',').map((t) => t.trim().toLowerCase()) : ['.pdf'];
      const fileName = selectedFile.name.toLowerCase();
      const isAllowed = allowedTypes.some((type) => fileName.endsWith(type));
      if (!isAllowed) {
        showSnackbar(`Only ${allowedTypes.join(', ')} files are allowed`, 'error');
        return;
      }
      setFiles((prev) => ({ ...prev, [fieldName]: selectedFile }));
      setFormState((prev) => ({ ...prev, [fieldName]: selectedFile }));
      showSnackbar('File added successfully', 'success');
    }
  };

  // Function to handle dropped files (both from drag-and-drop and file input)
  const handleFileDrop = (file: File, fieldName: string) => {
    if (file) {
      const fileField = fields.find((f) => f.name === fieldName);
      const allowedTypes = fileField?.validation?.fileType ? fileField.validation.fileType.split(',').map((t) => t.trim().toLowerCase()) : ['.pdf'];
      const fileName = file.name.toLowerCase();
      const isAllowed = allowedTypes.some((type) => fileName.endsWith(type));

      if (!isAllowed) {
        showSnackbar(`Only ${allowedTypes.join(', ')} files are allowed`, 'error');
        return;
      }

      setFiles((prev) => ({ ...prev, [fieldName]: file }));
      setFormState((prev) => ({ ...prev, [fieldName]: file }));
      showSnackbar('File added successfully', 'success');
    }
  };

  const validateField = (field: FieldConfig, value: any): string | null => {
    if (field.required && (value === undefined || value === '' || value === null)) {
      return 'This field is required';
    }

    if (field.validation) {
      const { type, minLength, maxLength, pattern, dateIsNext } = field.validation;

      if (type === 'email' && value) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) return 'Invalid email address';
      }

      if (type === 'url' && value) {
        try {
          new URL(value);
        } catch {
          return 'Invalid URL';
        }
      }

      if (minLength && value.length < minLength) {
        return `Minimum ${minLength} characters required`;
      }

      if (maxLength && value.length > maxLength) {
        return `Maximum ${maxLength} characters allowed`;
      }

      if (pattern && !pattern.test(value)) {
        return 'Invalid format';
      }

      if (dateIsNext?.isNext) {
        const fromDate = formState[dateIsNext?.fieldToValidate ?? ''];
        if (fromDate && value) {
          const from = dayjs(fromDate);
          const till = dayjs(value);
          if (!till.isAfter(from)) {
            return 'Date must be later than the start date.';
          }
        }
      }
    }

    return null;
  };

  const handleSubmit = () => {
    setHasSubmitted(true);
    const newErrors: Record<string, string | null> = {};
    let hasJsonError = false;

    fields.forEach((field) => {
      let value = formState[field.name];

      if (field.type === 'json' && typeof value === 'string') {
        try {
          value = JSON.parse(value);
          setFormState((prev) => ({ ...prev, [field.name]: value }));
        } catch (err) {
          // For JSON fields, if parsing fails, submit the string as-is
          // and show a warning but don't block submission
          hasJsonError = true;
          console.warn('JSON parsing failed, submitting as string:', err);
        }
      }

      if (field.typeOfInput === 'uppercase') {
        value = value.toUpperCase();
        setFormState((prev) => ({ ...prev, [field.name]: value }));
      } else if (field.typeOfInput === 'lowercase') {
        value = value.toLowerCase();
        setFormState((prev) => ({ ...prev, [field.name]: value }));
      }

      // Only add validation errors for non-JSON fields
      const fieldError = validateField(field, value);
      if (fieldError && field.type !== 'json') {
        newErrors[field.name] = fieldError;
      }
    });

    setErrors(newErrors);

    const hasErrors = Object.values(newErrors).some((e) => e !== null);

    if (hasErrors) {
      showSnackbar('Please fix the validation errors before submitting', 'error');
      return;
    }

    // Show warning for JSON but still submit
    if (hasJsonError) {
      showSnackbar('JSON format warning - submitting anyway', 'warning');
    }
    // Proceed with submission
    onSubmit(formState);
  };

  const handleRemoveFile = (fieldName: string) => {
    setFiles((prev) => ({ ...prev, [fieldName]: null }));
    if (fileInputRefs.current[fieldName]) {
      fileInputRefs.current[fieldName].value = ''; // Reset file input
      fileInputRefs.current[fieldName].files = null;
    }
    setFormState((prev) => ({ ...prev, [fieldName]: null }));
    showSnackbar('File removed successfully', 'success');
  };

  const renderFields = () => {
    // Group fields by layout for checkboxes
    const regularFields: FieldConfig[] = [];
    const inlineCheckboxes: FieldConfig[] = [];
    const blockCheckboxes: FieldConfig[] = [];

    fields?.forEach((field) => {
      if (field.type === 'checkbox') {
        if (field.layout === 'inline') {
          inlineCheckboxes.push(field);
        } else {
          blockCheckboxes.push(field);
        }
      } else {
        regularFields.push(field);
      }
    });

    const allFields = [...regularFields, ...(inlineCheckboxes.length > 0 ? [{ type: 'inline-checkbox-group', fields: inlineCheckboxes }] : []), ...blockCheckboxes];

    return allFields.map((fieldOrGroup, index) => {
      if (fieldOrGroup.type === 'inline-checkbox-group') {
        return (
          <Box key={`inline-checkbox-group-${index}`} display="flex" gap={3} flexWrap="wrap">
            {fieldOrGroup.fields.map((field) => {
              const error = errors[field.name] ?? null;
              const value = formState[field.name] ?? false;

              return (
                <Box key={field.name} flex="1" minWidth="200px">
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!value}
                        onChange={(e) => {
                          handleChange(field.name, e.target.checked);
                        }}
                        name={field.name}
                        size="medium"
                        color="primary"
                      />
                    }
                    label={field.label}
                  />
                  {hasSubmitted && error && (
                    <Typography variant="caption" color="error" sx={{ ml: 4 }}>
                      {error}
                    </Typography>
                  )}
                </Box>
              );
            })}
          </Box>
        );
      }

      const field = fieldOrGroup as FieldConfig;
      const error = errors[field.name] ?? null;
      let value: any;

      if (field.type === 'json' && typeof field.value === 'string') {
        try {
          const parsedJson = JSON.parse(field.value);
          value = JSON.stringify(parsedJson, null, 2);
        } catch (e) {
          console.error(e);
          value = formState[field.name] ?? '';
        }
      } else {
        value = formState[field.name] ?? '';
      }

      switch (field.type) {
        case 'text':
        case 'number':
          return (
            <TextField
              key={field.name}
              fullWidth
              label={field.label}
              name={field.name}
              type={field.type}
              required={field.required}
              value={value}
              error={hasSubmitted && !!error}
              helperText={hasSubmitted ? error : ' '}
              onChange={(e) => {
                const value = e.target.value;
                handleChange(field.name, value);
              }}
              InputProps={
                field.validation?.precedingAnnotation
                  ? {
                      startAdornment: <InputAdornment position="start">{field.validation?.precedingAnnotation}</InputAdornment>,
                    }
                  : undefined
              }
            />
          );

        case 'dropdown':
          return (
            <TextField key={field.name} fullWidth select label={field.label} name={field.name} required={field.required} value={value} error={!!error} helperText={error || ' '} onChange={(e) => handleChange(field.name, e.target.value)}>
              {field.options?.map((option) => (
                <MenuItem key={option.label} value={String(option.value ?? option.label)}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          );

        case 'file':
          const currentFile = files[field.name];
          return (
            <div key={field.name}>
              <Typography sx={{ gap: 2 }}>
                {field.label}
                {field.tooltip && (
                  <Tooltip title={field.tooltip}>
                    <Info fontSize="small" sx={{ ml: 1, color: 'var(--secondary-dark)' }} />
                  </Tooltip>
                )}
              </Typography>
              <Box
                sx={{
                  mt: 2,
                  border: '2px dashed',
                  borderColor: currentFile ? 'var(--success-main)' : field.required ? 'var(--error-dark)' : 'var(--grey-200)',
                  borderRadius: 2,
                  p: 3,
                  textAlign: 'center',
                  cursor: 'pointer',
                  backgroundColor: 'var(--grey-200)',
                  transition: '0.3s',
                  '&:hover': { backgroundColor: 'var(--grey-100)' },
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedFile = e.dataTransfer.files[0];
                  handleFileDrop(droppedFile, field.name);
                }}
                onClick={() => document.getElementById(`fileInput-${field.name}`)?.click()}
              >
                <Box display="flex" flexDirection="row" alignItems="center" gap={2}>
                  <DriveFolderUpload
                    sx={{
                      color: 'var(--secondary-light)',
                      marginRight: 3,
                    }}
                  />
                  <Typography variant="body1" color="var(--secondary-light)" sx={{ flex: 1 }}>
                    Drag and drop an {field.validation?.fileType} file here, or click to select one
                  </Typography>
                  {currentFile && (
                    <IconButton
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFile(field.name);
                      }}
                      sx={{ marginBottom: 2, color: 'var(--error-dark)' }}
                    >
                      <Delete color="error" fontSize="small" />
                    </IconButton>
                  )}
                </Box>
                {currentFile && (
                  <Typography variant="body2" sx={{ mt: 1, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    File Selected: {currentFile.name}
                  </Typography>
                )}
                {currentFile ? <CheckCircle color="success" sx={{ position: 'absolute', top: 8, right: 8 }} /> : field.required && hasSubmitted ? '' : null}
                <input
                  type="file"
                  id={`fileInput-${field.name}`}
                  hidden
                  accept={field.validation?.fileType ? field.validation?.fileType : '.pdf'}
                  onChange={(e) => handleFileChange(e, field.name)}
                  ref={(el) => {
                    fileInputRefs.current[field.name] = el;
                  }}
                />
              </Box>
              {field.validation?.fileType !== '.pdf' && (
                <Button color="primary" size="small" variant="outlined" sx={{ mt: 2 }} href="Document Template.xlsx" download startIcon={<Download />}>
                  Sample Template
                </Button>
              )}
            </div>
          );

        case 'radio':
          return (
            <Box key={field.name} my={2}>
              <FormLabel>{field.label}</FormLabel>
              <RadioGroup value={value} onChange={(e) => handleChange(field.name, e.target.value)}>
                {field.options?.map((option) => (
                  <FormControlLabel key={option.label} value={option.label.toLowerCase()} control={<Radio />} label={option.label} />
                ))}
              </RadioGroup>
            </Box>
          );

        case 'chips':
          return (
            <Box key={field.name} my={2}>
              <FormLabel>{field.label}</FormLabel>
              <Autocomplete
                multiple
                freeSolo
                options={field.options || []}
                value={value || []}
                onChange={(_, newValue) => {
                  // Handle "Select All" functionality
                  const selectedValues = newValue || [];
                  const hasSelectAll = selectedValues.some((item: any) => item.uId === 'select-all');

                  if (hasSelectAll) {
                    // If "Select All" is selected, select all states except "Select All" itself
                    const allStates = field.options?.filter((option: any) => option.uId !== 'select-all') || [];
                    handleChange(field.name, allStates);
                  } else {
                    // Normal selection behavior
                    handleChange(field.name, selectedValues);
                  }
                }}
                renderTags={(tagValue: Options[], getTagProps) => tagValue.map((option, index) => <Chip label={option.label} {...getTagProps({ index })} />)}
                renderInput={(params) => <TextField {...params} variant="outlined" placeholder="Add..." />}
              />
            </Box>
          );

        case 'autocomplete':
          return (
            <Box key={field.name} my={2}>
              <Autocomplete
                multiple={field.multiple}
                freeSolo
                options={field.options || []}
                value={value || (field.multiple ? [] : '')}
                getOptionLabel={(option) => {
                  if (typeof option === 'string') return option;
                  return option?.label || option?.value || '';
                }}
                filterOptions={(options, { inputValue }) => {
                  const filtered = options.filter((option) => {
                    const searchText = option?.searchText || option?.label || option?.value || '';
                    return searchText.toLowerCase().includes(inputValue.toLowerCase());
                  });
                  return filtered;
                }}
                onChange={(_, newValue) => {
                  // For multiple selection
                  if (field.multiple) {
                    // Ensure it's always an array of strings
                    const updatedValue = Array.isArray(newValue) ? newValue.map((val) => (typeof val === 'string' ? val : val?.value || val?.inputValue || val)) : [];
                    handleChange(field.name, updatedValue);
                  } else {
                    // For single selection
                    const selectedValue = typeof newValue === 'string' ? newValue : newValue?.value || newValue?.inputValue || newValue || '';
                    handleChange(field.name, selectedValue);
                  }
                }}
                renderInput={(params) => <TextField {...params} label={field.label} variant="outlined" required={field.required} />}
              />
            </Box>
          );

        case 'date':
          return (
            <DatePicker
              key={field.name}
              label={field.label}
              value={value ? dayjs(value) : null}
              onChange={(newValue) => {
                handleChange(field.name, newValue?.toISOString());
              }}
              slotProps={{
                textField: {
                  fullWidth: true,
                  required: field.required,
                  name: field.name,
                  error: !!error,
                  helperText: error || ' ',
                },
              }}
            />
          );

        case 'textarea':
          return (
            <TextField
              key={field.name}
              fullWidth
              label={field.label}
              name={field.name}
              type="text"
              multiline
              minRows={4}
              maxRows={10}
              required={field.required}
              value={value}
              error={hasSubmitted && !!error}
              helperText={hasSubmitted ? error : ' '}
              onChange={(e) => {
                const value = e.target.value;
                handleChange(field.name, value);
              }}
            />
          );

        case 'checkbox':
          // Only render block layout checkboxes here (inline ones are handled above)
          if (field.layout === 'inline') {
            return null; // Skip inline checkboxes as they're handled in the group
          }
          return (
            <Box key={field.name}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={!!value} // Convert to boolean
                    onChange={(e) => {
                      handleChange(field.name, e.target.checked);
                    }}
                    name={field.name}
                    size="medium"
                    color="primary"
                  />
                }
                label={field.label}
              />
              {hasSubmitted && error && (
                <Typography variant="caption" color="error" sx={{ ml: 4 }}>
                  {error}
                </Typography>
              )}
            </Box>
          );

        case 'json':
          return (
            <Box key={field.name}>
              <Typography mb={2}>{field.label}:</Typography>
              <Box
                sx={{
                  height: 350,
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <Editor
                  height="100%"
                  defaultLanguage="json"
                  value={value}
                  onChange={(val) => {
                    if (val !== undefined && !field.readOnly) {
                      handleChange(field.name, val);
                    }
                  }}
                  options={{
                    minimap: { enabled: false },
                    readOnly: field.readOnly || false,
                  }}
                />
              </Box>
            </Box>
          );

        default:
          return null;
      }
    });
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
        <DialogTitle
          sx={{
            fontWeight: 600,
            fontSize: '1.2rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: `linear-gradient(135deg, var(--primary-dark) 0%, var(--info-light) 100%)`,
            color: 'white',
            marginBottom: 2,
          }}
        >
          {title}
        </DialogTitle>
        <Box paddingX={3} gap={2} display="flex" flexDirection="column">
          {renderFields()}
        </Box>
        <DialogActions>
          <Button onClick={onClose}>{isJson ? 'Close' : 'Cancel'}</Button>
          {!isJson && (
            <Button onClick={handleSubmit} disabled={submitButtonDisabled || loading}>
              {loading || submitButtonDisabled ? 'Saving...' : 'Submit'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
};

export default FormDialog;
