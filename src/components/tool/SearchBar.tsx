import React, { useEffect, useState } from 'react';
import { Box, TextField, IconButton, Select, MenuItem, Autocomplete, Button, Card, Tooltip, Typography, Chip, Badge, Fade, Zoom } from '@mui/material';
import { ModifiedJsonBodyModel, ValidationRule } from '../../models/VersionPageModel';
import { useSnackbar } from '../ui/SnackbarProvider';
import { CheckRounded, AddRounded, Close, WarningAmberRounded, TimerRounded } from '@mui/icons-material';
import { LocalStorageHelper } from '../../utils/localStorageHelper';
import { usePermissions } from '../../hooks/usePermissions';

interface SearchBarProps {
  jsonContent: ModifiedJsonBodyModel;
  onAddToValidationRules: (field: ValidationRule) => void;
}

const SearchBar: React.FC<SearchBarProps> = ({ jsonContent, onAddToValidationRules }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFields, setSelectedFields] = useState<ValidationRule[]>([]);
  const { showSnackbar } = useSnackbar();
  const fields: ModifiedJsonBodyModel = jsonContent || { fields: [] };
  const { hasPermission } = usePermissions();

  const filteredOptions = fields.fields.filter((field: ValidationRule) => field.fieldName.toLowerCase().includes(searchTerm.toLowerCase()) && !selectedFields.some((f) => f.fieldName === field.fieldName));

  const [tokenExpiresIn, setTokenExpiresIn] = useState<string>('');
  const [tokenExpiresInMs, setTokenExpiresInMs] = useState<number | null>(null);

  useEffect(() => {
    let intervalId: NodeJS.Timeout | undefined;

    const getTokenExpirationMs = (token: string): number | null => {
      if (!token) return null;
      try {
        const payload = token.split('.')[1];
        if (!payload) return null;
        const normalizedPayload = payload.replace(/-/g, '+').replace(/_/g, '/');
        const decoded = atob(normalizedPayload);
        const parsed = JSON.parse(decoded) as { exp?: number };
        return parsed?.exp ? parsed.exp * 1000 : null;
      } catch (error) {
        console.error('Failed to parse access token:', error);
        return null;
      }
    };

    const formatRemaining = (msRemaining: number) => {
      if (msRemaining <= 0) return 'Session expired';
      const totalSeconds = Math.floor(msRemaining / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const updateCountdown = () => {
      const token = LocalStorageHelper.getAccessToken();
      const expirationMs = getTokenExpirationMs(token);
      if (!expirationMs) {
        setTokenExpiresIn('');
        setTokenExpiresInMs(null);
        return;
      }
      const remainingMs = expirationMs - Date.now();
      setTokenExpiresIn(formatRemaining(remainingMs));
      setTokenExpiresInMs(remainingMs);
    };

    updateCountdown();
    intervalId = setInterval(updateCountdown, 1000);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  const handleFieldChange = (fieldName: string, key: keyof ValidationRule, value: any) => {
    const updatedFields = selectedFields.map((field) => (field.fieldName === fieldName ? { ...field, [key]: value } : field));
    setSelectedFields(updatedFields);
    setSearchTerm('');
  };

  const handleRemoveField = (fieldToRemove: ValidationRule) => {
    setSelectedFields((prevFields) => prevFields.filter((field) => field.fieldName !== fieldToRemove.fieldName));
    showSnackbar('Field removed from validation rules', 'success');
  };

  const handleSelect = (field: ValidationRule) => {
    setSelectedFields([...selectedFields, field]);
    setSearchTerm('');
  };

  const handleAddAllFields = async () => {
    const fieldsToAdd = [...selectedFields];
    await Promise.allSettled(fieldsToAdd.map((field) => onAddToValidationRules(field)));
    showSnackbar('All fields added to validation rules', 'success');
    setSelectedFields([]);
  };

  const handleAddField = async (field: ValidationRule) => {
    await onAddToValidationRules(field);
    setSelectedFields(selectedFields.filter((f) => f.fieldName !== field.fieldName));
    showSnackbar('Field added to validation rules', 'success');
  };

  const getFieldTypeConfig = (type: string) => {
    const configs = {
      red: {
        color: 'var(--error-main)',
        label: 'Critical',
        tooltip: 'Must be present in the source document and requires validation',
      },
      blue: {
        color: 'var(--primary-dark)',
        label: 'Extract',
        tooltip: 'Only needs to be extracted',
      },
      green: {
        color: 'var(--success-main)',
        label: 'Validate',
        tooltip: 'Requires validation',
      },
      purple: {
        color: '#9c27b0',
        label: 'Version',
        tooltip: 'Form Version',
      },
    };
    return configs[type as keyof typeof configs] || configs.blue;
  };

  const isSessionCritical = tokenExpiresInMs !== null && tokenExpiresInMs > 0 && tokenExpiresInMs <= 10 * 60 * 1000;

  return (
    <Card
      sx={{
        padding: 2.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        minHeight: '7vh',
        width: '100%',
        background: 'linear-gradient(to bottom, rgba(255,255,255,0.9), rgba(250,250,252,0.95))',
        backdropFilter: 'blur(10px)',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        transition: 'all 0.3s ease',
        '&:hover': {
          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
        },
      }}
    >
      {/* Header Section */}
      <Box display="flex" flexDirection="row" alignItems="center" justifyContent="space-between" gap={2}>
        <Box display="flex" alignItems="center" gap={2} flex={1}>
          <Autocomplete
            options={filteredOptions}
            getOptionLabel={(option) => option.fieldName}
            inputValue={searchTerm}
            onChange={(_event, values) => {
              if (values) handleSelect(values);
            }}
            onInputChange={(_event, newInputValue) => {
              setSearchTerm(newInputValue);
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Search validation rules"
                variant="outlined"
                size="small"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      backgroundColor: 'rgba(0,0,0,0.02)',
                    },
                    '&.Mui-focused': {
                      backgroundColor: 'white',
                    },
                  },
                }}
              />
            )}
            sx={{ flex: 1, maxWidth: 500 }}
          />

          <Fade in={selectedFields.length > 1}>
            <Badge
              badgeContent={selectedFields.length}
              color="primary"
              sx={{
                '& .MuiBadge-badge': {
                  animation: 'pulse 2s ease-in-out infinite',
                  '@keyframes pulse': {
                    '0%, 100%': { transform: 'scale(1)' },
                    '50%': { transform: 'scale(1.1)' },
                  },
                },
              }}
            >
              <Button
                variant="contained"
                color="primary"
                onClick={handleAddAllFields}
                startIcon={<AddRounded />}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  px: 3,
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
                  },
                }}
              >
                Add All
              </Button>
            </Badge>
          </Fade>
        </Box>

        {/* Session Timer */}
        {hasPermission('canSeeTimer') && tokenExpiresIn && (
          <Tooltip title={isSessionCritical ? `Session expires in ${Math.floor(tokenExpiresInMs / 60000)} minutes` : 'Session expires in ' + tokenExpiresIn} arrow>
            <Zoom in={true}>
              <Box
                display="flex"
                alignItems="center"
                gap={1}
                sx={{
                  px: 2,
                  py: 1,
                  borderRadius: 2,
                  backgroundColor: isSessionCritical ? 'error.light' : 'grey.100',
                  border: '1px solid',
                  borderColor: isSessionCritical ? 'error.main' : 'grey.300',
                  transition: 'all 0.3s ease',
                  animation: isSessionCritical ? 'blink 2s ease-in-out infinite' : 'none',
                  '@keyframes blink': {
                    '0%, 100%': { opacity: 1 },
                    '50%': { opacity: 0.7 },
                  },
                }}
              >
                <TimerRounded
                  sx={{
                    fontSize: 18,
                    color: isSessionCritical ? 'error.main' : 'text.secondary',
                  }}
                />
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: isSessionCritical ? 700 : 500,
                    color: isSessionCritical ? 'white' : 'text.secondary',
                    fontFamily: 'monospace',
                    letterSpacing: '0.5px',
                  }}
                >
                  {tokenExpiresIn}
                </Typography>
                {isSessionCritical && (
                  <Chip
                    icon={<WarningAmberRounded />}
                    label="Save now!"
                    size="small"
                    color="error"
                    sx={{
                      height: 24,
                      fontWeight: 600,
                      fontSize: '0.7rem',
                      color: 'white',
                    }}
                  />
                )}
              </Box>
            </Zoom>
          </Tooltip>
        )}
      </Box>

      {/* Selected Fields Section */}
      {selectedFields.length > 0 && (
        <Box
          display="flex"
          flexDirection="column"
          gap={1.5}
          sx={{
            maxHeight: 400,
            overflow: 'auto',
            pr: 1,
            '&::-webkit-scrollbar': {
              width: 8,
            },
            '&::-webkit-scrollbar-track': {
              backgroundColor: 'rgba(0,0,0,0.05)',
              borderRadius: 4,
            },
            '&::-webkit-scrollbar-thumb': {
              backgroundColor: 'rgba(0,0,0,0.2)',
              borderRadius: 4,
              '&:hover': {
                backgroundColor: 'rgba(0,0,0,0.3)',
              },
            },
          }}
        >
          {selectedFields.map((field, index) => {
            const fieldTypeConfig = getFieldTypeConfig(field.fieldType);

            return (
              <Zoom in={true} key={index} style={{ transitionDelay: `${index * 50}ms` }}>
                <Card
                  sx={{
                    p: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    backgroundColor: 'white',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1.5,
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      borderColor: fieldTypeConfig.color,
                    },
                  }}
                >
                  {/* Field Name */}
                  <TextField
                    value={field.fieldName}
                    size="small"
                    sx={{ flex: 2 }}
                    onChange={(e) => handleFieldChange(field.fieldName ?? '', 'fieldName', e.target.value)}
                    InputProps={{
                      sx: {
                        fontWeight: 600,
                        '&:hover': {
                          backgroundColor: 'rgba(0,0,0,0.02)',
                        },
                      },
                    }}
                  />

                  {/* Data Type */}
                  <Select
                    value={field.dataType}
                    size="small"
                    sx={{
                      minWidth: 120,
                      '& .MuiOutlinedInput-notchedOutline': {
                        transition: 'border-color 0.2s ease',
                      },
                    }}
                    onChange={(e) => handleFieldChange(field.fieldName ?? '', 'dataType', e.target.value)}
                  >
                    <MenuItem value="string">📝 String</MenuItem>
                    <MenuItem value="boolean">✓ Boolean</MenuItem>
                  </Select>

                  {/* Field Type */}
                  <Tooltip title={fieldTypeConfig.tooltip} placement="top" arrow>
                    <Select value={field.fieldType} size="small" sx={{ minWidth: 130 }} onChange={(e) => handleFieldChange(field.fieldName ?? '', 'fieldType', e.target.value)}>
                      {['red', 'blue', 'green', 'purple'].map((type) => {
                        const config = getFieldTypeConfig(type);
                        return (
                          <MenuItem key={type} value={type}>
                            <Box display="flex" alignItems="center" gap={1} width="100%">
                              <Box
                                sx={{
                                  width: 16,
                                  height: 16,
                                  backgroundColor: config.color,
                                  borderRadius: '50%',
                                  boxShadow: `0 0 8px ${config.color}40`,
                                }}
                              />
                              <Typography variant="body2" fontWeight={500}>
                                {config.label}
                              </Typography>
                            </Box>
                          </MenuItem>
                        );
                      })}
                    </Select>
                  </Tooltip>

                  {/* Validation Rule */}
                  <TextField
                    value={field.validationRule}
                    size="small"
                    placeholder="Enter validation rule..."
                    sx={{ flex: 3 }}
                    onChange={(e) => handleFieldChange(field.fieldName ?? '', 'validationRule', e.target.value)}
                    InputProps={{
                      sx: {
                        fontFamily: 'monospace',
                        fontSize: '0.875rem',
                      },
                    }}
                  />

                  {/* Action Buttons */}
                  <Box display="flex" gap={0.5}>
                    <Tooltip title="Add to validation rules" arrow>
                      <IconButton
                        onClick={() => handleAddField(field)}
                        sx={{
                          backgroundColor: 'success.light',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            backgroundColor: 'success.main',
                            transform: 'scale(1.1)',
                          },
                        }}
                        size="small"
                      >
                        <CheckRounded sx={{ color: 'white', fontSize: 18 }} />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Remove field" arrow>
                      <IconButton
                        onClick={() => handleRemoveField(field)}
                        sx={{
                          backgroundColor: 'error.light',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            backgroundColor: 'error.main',
                            transform: 'scale(1.1)',
                          },
                        }}
                        size="small"
                      >
                        <Close sx={{ color: 'white', fontSize: 18 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Card>
              </Zoom>
            );
          })}
        </Box>
      )}
    </Card>
  );
};

export default SearchBar;
