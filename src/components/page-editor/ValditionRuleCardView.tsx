import React from 'react';
import { Box, Card, CardContent, IconButton, Paper, Select, MenuItem, Stack, TextField, Tooltip, Typography, Autocomplete } from '@mui/material';
import { CloseRounded } from '@mui/icons-material';
import { ValidationRule } from '../../models/VersionPageModel';
import { TransactionField } from '../../models/TransactionFieldModel';

interface ValidationRulesCardViewProps {
  validationRules: ValidationRule[];
  canEdit: boolean;
  isRowEditable?: (rule: ValidationRule) => boolean;
  canDeleteValidationRule: boolean;
  canDeleteRule?: (rule: ValidationRule) => boolean;
  columnVisibility: {
    fieldName: boolean;
    dataType: boolean;
    validationType: boolean;
    validationRule: boolean;
    fieldData: boolean;
    trxFieldMapping?: boolean; // New column for transaction field mapping
  };
  groupColorMap: Record<string, string>;
  containerHeight: string;
  validation_Rules: string[];
  onValidationRuleChange: (index: number, field: keyof ValidationRule, value: string) => void;
  onRemoveValidationRule: (index: number) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent<HTMLElement>, index: number) => void;
  onDrop: () => void;
  handleRequirementChange: (index: number, value: string) => void;
  getRequirementColor: (requirement: string) => string;
  getRequirementTooltip: (requirement: string) => string;
  transactionFields: TransactionField[];
  loadingTrxFields: boolean;
  onTransactionFieldChange: (index: number, selectedField: TransactionField | null) => void;
  getValidationRuleFieldNameIssue: (fieldName: string) => 'required' | 'digitsOnly' | null;
  validationRuleFieldNameHelperText: (issue: 'required' | 'digitsOnly' | null, isMobile?: boolean) => string;
}

const ValidationRulesCardView: React.FC<ValidationRulesCardViewProps> = ({ validationRules, canEdit = true, isRowEditable = () => canEdit, canDeleteValidationRule, canDeleteRule = () => canDeleteValidationRule, columnVisibility, groupColorMap, containerHeight, validation_Rules, onValidationRuleChange, onRemoveValidationRule, onDragStart, onDragOver, onDrop, handleRequirementChange, getRequirementColor, getRequirementTooltip, transactionFields, loadingTrxFields, onTransactionFieldChange, getValidationRuleFieldNameIssue, validationRuleFieldNameHelperText }) => {
  function parseBoolean(value: string | null) {
    return String(value).toLowerCase() === 'true';
  }

  const isTransactionDocument = parseBoolean(sessionStorage.getItem('isTransactionDocument'));
  return (
    <Box
      sx={{
        height: containerHeight,
        overflow: 'auto',
        '&::-webkit-scrollbar': { display: 'none' },
        p: 1,
      }}
    >
      <div className="flex flex-wrap gap-3 justify-evenly self-center">
        {validationRules.length > 0 ? (
          validationRules.map((rule, index) => (
            <div key={index.toString()} className="h-full">
              <Card
                sx={{
                  height: '100%',
                  cursor: canEdit ? 'grab' : 'default',
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-around',
                  flexGrow: 'inherit',
                  ...(rule.id &&
                    groupColorMap[rule.id] && {
                      backgroundColor: groupColorMap[rule.id],
                    }),
                }}
                draggable={canEdit}
                onDragStart={() => onDragStart(index)}
                onDragOver={(e) => onDragOver(e, index)}
                onDrop={onDrop}
              >
                {canDeleteRule(rule) && (
                  <Box sx={{ position: 'absolute', right: 8, top: 8 }}>
                    <Tooltip title="Remove this Rule">
                      <IconButton color="error" size="small" onClick={() => onRemoveValidationRule(index)}>
                        <CloseRounded fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                )}
                <CardContent>
                  <Stack spacing={2}>
                    {columnVisibility.fieldName && (
                      <Box>
                        <Typography variant="caption" color="textSecondary" sx={{ WebkitLineClamp: 3, display: 'block' }}>
                          Field
                        </Typography>
                        <TextField
                          value={rule.fieldName || rule.fieldName}
                          onChange={(e) => onValidationRuleChange(index, 'fieldName', e.target.value)}
                          disabled={!isRowEditable(rule)}
                          fullWidth
                          size="medium"
                          error={getValidationRuleFieldNameIssue(rule.fieldName) !== null}
                          multiline
                          minRows={1}
                          maxRows={4}
                          helperText={validationRuleFieldNameHelperText(getValidationRuleFieldNameIssue(rule.fieldName))}
                          sx={{
                            '& .MuiInputBase-input': {
                              resize: 'none',
                              scrollbarWidth: 'none',
                              '&::-webkit-scrollbar': {
                                display: 'none',
                              },
                            },
                          }}
                        />
                      </Box>
                    )}

                    {(columnVisibility.validationType || columnVisibility.dataType || columnVisibility.fieldData) && (
                      <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
                        {/* Requirement (Color) */}
                        {columnVisibility.validationType && (
                          <Box sx={{ flex: columnVisibility.dataType ? 1 : 2 }}>
                            <Typography variant="caption" color="textSecondary">
                              Requirement
                            </Typography>
                            {isRowEditable(rule) ? (
                              <Select
                                value={['red', 'blue', 'green', 'purple', 'orange'].includes(rule.fieldType || '') ? rule.fieldType : 'red'}
                                onChange={(e) => handleRequirementChange(index, e.target.value as string)}
                                MenuProps={{
                                  disableScrollLock: true,
                                  slotProps: {
                                    paper: {
                                      sx: {
                                        maxHeight: '400px',
                                        minWidth: '200px',
                                        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                                      },
                                    },
                                  },
                                }}
                                fullWidth
                                size="small"
                                sx={{ width: '100%' }}
                              >
                                <MenuItem value="red">
                                  <Tooltip title="Must be present in the source document" placement="right-start" arrow>
                                    <Box
                                      sx={{
                                        width: '100%',
                                        height: 20,
                                        backgroundColor: 'var(--error-main)',
                                        borderRadius: 1,
                                      }}
                                    />
                                  </Tooltip>
                                </MenuItem>
                                <MenuItem value="blue">
                                  <Tooltip title="Only needs to be extracted" placement="right-start" arrow>
                                    <Box
                                      sx={{
                                        width: '100%',
                                        height: 20,
                                        backgroundColor: 'var(--primary-dark)',
                                        borderRadius: 1,
                                      }}
                                    />
                                  </Tooltip>
                                </MenuItem>
                                <MenuItem value="green">
                                  <Tooltip title="Requires validation" placement="right-start" arrow>
                                    <Box
                                      sx={{
                                        width: '100%',
                                        height: 20,
                                        backgroundColor: 'var(--success-main)',
                                        borderRadius: 1,
                                      }}
                                    />
                                  </Tooltip>
                                </MenuItem>
                                <MenuItem value="purple">
                                  <Tooltip title="Form Version Date" placement="right-start" arrow>
                                    <Box
                                      sx={{
                                        width: '100%',
                                        height: 20,
                                        backgroundColor: 'purple',
                                        borderRadius: 1,
                                      }}
                                    />
                                  </Tooltip>
                                </MenuItem>
                                <MenuItem value="orange">
                                  <Tooltip title="Compliance Extraction Flag" placement="right-start" arrow>
                                    <Box
                                      sx={{
                                        width: '100%',
                                        height: 20,
                                        backgroundColor: 'var(--orange-main)',
                                        borderRadius: 1,
                                      }}
                                    />
                                  </Tooltip>
                                </MenuItem>
                              </Select>
                            ) : (
                              <Tooltip title={getRequirementTooltip(rule.fieldType || '')}>
                                <Box
                                  sx={{
                                    width: '100%',
                                    height: 20,
                                    backgroundColor: getRequirementColor(rule.fieldType || ''),
                                    borderRadius: 1,
                                    cursor: 'help',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                />
                              </Tooltip>
                            )}
                          </Box>
                        )}

                        {/* Data Type */}
                        {columnVisibility.dataType && (
                          <Box
                            sx={{
                              flex: columnVisibility.validationType ? 1 : 2,
                            }}
                          >
                            <Typography variant="caption" color="textSecondary">
                              Data Type
                            </Typography>
                            {isRowEditable(rule) ? (
                              <Select
                                value={rule.dataType || ''}
                                onChange={(e) => onValidationRuleChange(index, 'dataType', e.target.value)}
                                fullWidth
                                size="small"
                                sx={{ width: '100%' }}
                                MenuProps={{
                                  disableScrollLock: true,
                                  slotProps: {
                                    paper: {
                                      sx: {
                                        maxHeight: '400px',
                                        minWidth: '200px',
                                        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                                      },
                                    },
                                  },
                                }}
                              >
                                <MenuItem value="string">String</MenuItem>
                                <MenuItem value="boolean">Boolean</MenuItem>
                              </Select>
                            ) : (
                              <Typography
                                variant="body2"
                                sx={{
                                  display: '-webkit-box',
                                  WebkitLineClamp: 1,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {rule.dataType}
                              </Typography>
                            )}
                          </Box>
                        )}

                        {/* Field Data */}
                      </Box>
                    )}

                    {columnVisibility.validationRule && (
                      <Box>
                        <Typography variant="caption" color="textSecondary">
                          Validation Rule
                        </Typography>
                        <Autocomplete
                          options={validation_Rules}
                          value={rule.validationRule || ''}
                          onChange={(_event, newValue) => {
                            onValidationRuleChange(index, 'validationRule', newValue || '');
                          }}
                          freeSolo
                          disabled={!isRowEditable(rule)}
                          sx={{
                            '& .MuiInputBase-input': {
                              resize: 'none',
                              scrollbarWidth: 'none',
                              '&::-webkit-scrollbar': {
                                display: 'none',
                              },
                            },
                          }}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder="Add validation rule"
                              fullWidth
                              size="medium"
                              error={!rule.validationRule}
                              helperText={!rule.validationRule ? 'Validation rule is required' : ''}
                              multiline
                              minRows={1}
                              maxRows={4}
                              InputProps={{
                                ...params.InputProps,
                                style: {
                                  color: !isRowEditable(rule) ? 'black' : undefined,
                                },
                              }}
                            />
                          )}
                        />
                      </Box>
                    )}
                    {columnVisibility.fieldData && (
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="caption" color="textSecondary">
                          Field Data
                        </Typography>
                        <TextField placeholder="Add field data" value={rule.fieldData || ''} onChange={(e) => onValidationRuleChange(index, 'fieldData', e.target.value as string)} size="small" fullWidth disabled={true} />
                      </Box>
                    )}
                    {columnVisibility.trxFieldMapping && isTransactionDocument && (
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="caption" color="textSecondary">
                          Mapped Transaction Fields
                        </Typography>
                        <Autocomplete
                          options={transactionFields}
                          getOptionLabel={(option) => option.fieldName}
                          getOptionKey={(option) => option.uId || option.fieldCode || option.fieldName}
                          value={transactionFields.find((field) => field.fieldName === rule.trxFieldName) || null}
                          onChange={(_, newValue) => onTransactionFieldChange(index, newValue)}
                          disabled={!canEdit || loadingTrxFields}
                          size="small"
                          fullWidth
                          renderInput={(params) => <TextField {...params} placeholder="Select Transaction Field" variant="outlined" size="small" />}
                          renderOption={(props, option) => (
                            <Box component="li" {...props} key={option.uId || option.fieldCode || option.fieldName}>
                              <Box>
                                <Typography variant="body2" fontWeight="medium">
                                  {option.fieldName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {option.description}
                                </Typography>
                              </Box>
                            </Box>
                          )}
                        />
                      </Box>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </div>
          ))
        ) : (
          <div className="col-span-full w-full">
            <Paper sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="textSecondary">
                No validation rules defined for this page.
              </Typography>
            </Paper>
          </div>
        )}
      </div>
    </Box>
  );
};

export default ValidationRulesCardView;
