import React, { useEffect, useRef, useState } from 'react';
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, Chip, Tooltip, IconButton, TextField, Select, MenuItem, Checkbox, ListItemText, Autocomplete, Button, useMediaQuery, useTheme } from '@mui/material';
import RestoreIcon from '@mui/icons-material/SettingsBackupRestore';
import UnarchiveIcon from '@mui/icons-material/Unarchive';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AddIcon from '@mui/icons-material/Add';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import SubdirectoryArrowRightIcon from '@mui/icons-material/SubdirectoryArrowRight';
import { styles } from './styles';
import {
  deriveFieldData,
  normalizeDataType,
  REQUIREMENT_COLOR_VALUE,
  REQUIREMENT_OPTIONS,
  REQUIREMENT_TOOLTIP,
  requirementColor,
  WorkingField,
} from '../../constants';
import { describeRule, DIFF_TAG_COLOR, DIFF_TAG_LABEL, DiffKind } from '../../../ReviewModal/constants';
import { FieldChangeModel } from '../../../../../../../../../models/VersionUpgradeProposalModel';
import { HideCondition } from '../../../../../../../../../models/VersionPageModel';
import { TransactionField } from '../../../../../../../../../models/TransactionFieldModel';
import { DATA_TYPE_OPTIONS, HIDE_CONDITION_TYPE_OPTIONS, MULTI_DATA_CONDITION, multiDataFieldOptions } from './constants';
import { useGlobalStore } from '../../../../../../../../../store/useStore';
import { usePermissions } from '../../../../../../../../../hooks/usePermissions';
import { getAllTrxMappings } from '../../../../../../../../../functions/trxMappingFunctions/getAllTrxMappings';
import DebouncedFieldNameInput from './components/DebouncedFieldNameInput';

interface Props {
  fields: WorkingField[];
  isEditable: boolean;
  submitting: boolean;
  scrollResetKey: number;
  showTrxColumn: boolean;
  groupColorMap: Record<string, string>;
  selectionMode: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (localId: string) => void;
  onUpdateField: (localId: string, patch: Partial<FieldChangeModel>) => void;
  onCoerceParentToBoolean: (localId: string) => void;
  onRequirementChange: (localId: string, color: string) => void;
  onDeleteField: (localId: string) => void;
  onRestoreField: (localId: string) => void;
  onAddBackField: (localId: string) => void;
  onRevertToMissing: (localId: string) => void;
  onDuplicateField: (localId: string) => void;
  onAddRuleToSharedList: (rule: string) => void;
}

const RulesTable: React.FC<Props> = ({
  fields,
  isEditable,
  submitting,
  scrollResetKey,
  showTrxColumn,
  groupColorMap,
  selectionMode,
  selectedIds,
  onToggleSelect,
  onUpdateField,
  onCoerceParentToBoolean,
  onRequirementChange,
  onDeleteField,
  onRestoreField,
  onAddBackField,
  onRevertToMissing,
  onDuplicateField,
  onAddRuleToSharedList,
}) => {
  const theme = useTheme();
  const { validation_Rules: validationRules } = useGlobalStore();
  const { hasPermission } = usePermissions();
  const canDeleteRule = hasPermission('deleteValidationRule');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [transactionFields, setTransactionFields] = useState<TransactionField[]>([]);
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const mobileInputSx = isMobile ? { fontSize: '0.75rem' } : undefined;
  const mobileIconSx = isMobile ? { p: 0.25 } : undefined;
  const colSpan = 6 + (isEditable ? 1 : 0) + (showTrxColumn ? 1 : 0) + (selectionMode ? 1 : 0);
  // A missing field never persists as real page content, so it can't stand as a dependency's boolean parent.
  const allCheckboxFieldCandidates = fields.filter((f) => f.fieldName?.trim() && f.kind !== 'missing');
  const checkboxFieldByLocalId = new Map(allCheckboxFieldCandidates.map((f) => [f.localId, f]));

  useEffect(() => {
    if (!showTrxColumn) return;
    getAllTrxMappings().then((response) => {
      if (response?.success) setTransactionFields(response.data.filter((field) => field.isArchive !== true));
    });
  }, [showTrxColumn]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [scrollResetKey]);

  const toggleExpanded = (localId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(localId)) next.delete(localId);
      else next.add(localId);
      return next;
    });
  };

  const updateHideConditionAt = (field: WorkingField, index: number, patch: Partial<HideCondition>) => {
    const next = [...(field.hideCondition || [])];
    next[index] = { ...next[index], ...patch };
    onUpdateField(field.localId, { hideCondition: next });
  };

  const removeHideConditionAt = (field: WorkingField, index: number) => {
    onUpdateField(field.localId, { hideCondition: (field.hideCondition || []).filter((_, i) => i !== index) });
  };

  const addHideCondition = (field: WorkingField) => {
    onUpdateField(field.localId, { hideCondition: [...(field.hideCondition || []), { condition: MULTI_DATA_CONDITION, fieldName: '' }] });
  };

  return (
    <TableContainer ref={scrollRef} sx={styles.tableScroll}>
      <Table stickyHeader sx={styles.table}>
        <TableHead>
          <TableRow>
            {selectionMode && <TableCell sx={{ ...styles.headerCell, ...styles.colCheckbox }} />}
            <TableCell sx={{ ...styles.headerCell, ...styles.colKind }}>Change</TableCell>
            <TableCell sx={{ ...styles.headerCell, ...styles.colName }}>{isMobile ? 'Field' : 'Field Name'}</TableCell>
            <TableCell sx={{ ...styles.headerCell, ...styles.colDataType }}>Data Type</TableCell>
            <TableCell sx={{ ...styles.headerCell, ...styles.colType }}>Type</TableCell>
            <TableCell sx={{ ...styles.headerCell, ...styles.colRule }}>{isMobile ? 'Rule' : 'Validation Rule'}</TableCell>
            <TableCell sx={{ ...styles.headerCell, ...styles.colFieldData }}>{isMobile ? 'Data' : 'Field Data'}</TableCell>
            {showTrxColumn && <TableCell sx={{ ...styles.headerCell, ...styles.colTrx }}>{isMobile ? 'Trx Field' : 'Mapped Transaction Field'}</TableCell>}
            {isEditable && (
              <TableCell sx={{ ...styles.headerCell, ...styles.colActions }} align="center">
                Actions
              </TableCell>
            )}
          </TableRow>
        </TableHead>
        <TableBody>
          {fields.length === 0 ? (
            <TableRow>
              <TableCell colSpan={colSpan} sx={styles.emptyState}>
                <Typography color="text.secondary">No validation rules on this page.</Typography>
              </TableCell>
            </TableRow>
          ) : (
            fields.map((field) => {
              const isRemoved = field.kind === 'removed';
              const isMissing = field.kind === 'missing';
              // Reinstated from missing — "undo" for this row means going back to missing, not a
              // generic delete, so it gets a distinct action instead of Duplicate + Remove.
              const isReinstatedFromMissing = field.kind === 'added' && !!field.wasMissing;
              const isEditableRow = isEditable && !isRemoved && !isMissing;
              const requirement = requirementColor(field);
              const tagColor = field.kind === 'existing' ? undefined : DIFF_TAG_COLOR[field.kind as DiffKind];
              const canDeleteThisRow = canDeleteRule;
              const isExpanded = expandedIds.has(field.localId);
              const hasHideConditions = (field.hideCondition || []).length > 0;
              // No special background for missing rows — a colored row reads as a group highlight
              // in this table, so status here is communicated by the chip alone.
              const rowSx = field.groupId && groupColorMap[field.groupId] ? { bgcolor: groupColorMap[field.groupId] } : undefined;
              const checkboxFieldCandidates = allCheckboxFieldCandidates.filter((f) => f.localId !== field.localId);

              return (
                <React.Fragment key={field.localId}>
                  <TableRow sx={rowSx}>
                    {selectionMode && (
                      <TableCell>
                        <Checkbox size="small" checked={selectedIds.has(field.localId)} onChange={() => onToggleSelect(field.localId)} disabled={isRemoved || isMissing || submitting} />
                      </TableCell>
                    )}
                    <TableCell>
                      {isMissing ? (
                        <Tooltip title="The AI was able to extract this field from the document, but it was deliberately left out of the validation rules in a previous version. Use the reinstate button to add it back.">
                          <Chip label={DIFF_TAG_LABEL[field.kind as DiffKind]} size="small" sx={{ ...styles.diffTag, bgcolor: tagColor!.bg, color: tagColor!.color }} />
                        </Tooltip>
                      ) : tagColor ? (
                        <Chip label={DIFF_TAG_LABEL[field.kind as DiffKind]} size="small" sx={{ ...styles.diffTag, bgcolor: tagColor.bg, color: tagColor.color }} />
                      ) : (
                        <Chip label="PRE-EXISTING" size="small" sx={{ ...styles.diffTag, ...styles.existingTag }} />
                      )}
                    </TableCell>
                    <TableCell>
                      <Box sx={styles.nameCell}>
                        {isEditable && !isRemoved && !isMissing && (
                          <Tooltip title={hasHideConditions ? 'Edit dependencies' : 'Add a dependency'}>
                            <IconButton size="small" onClick={() => toggleExpanded(field.localId)} sx={{ ...styles.expandButton, ...mobileIconSx }}>
                              {isExpanded ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
                              {hasHideConditions && <Box sx={styles.expandButtonDot} />}
                            </IconButton>
                          </Tooltip>
                        )}
                        {isEditableRow ? (
                          <DebouncedFieldNameInput
                            value={field.fieldName}
                            onCommit={(fieldName) => onUpdateField(field.localId, { fieldName })}
                            placeholder={isMobile ? 'Field' : 'Field name'}
                            disabled={submitting}
                            sx={{ ...styles.nameTextField, '& .MuiInputBase-input': { ...styles.nameTextField['& .MuiInputBase-input'], ...mobileInputSx } }}
                          />
                        ) : (
                          <Tooltip title={field.fieldName} disableInteractive>
                            <Typography color={isRemoved ? 'text.secondary' : undefined} noWrap sx={isRemoved ? { textDecoration: 'line-through' } : undefined}>
                              {field.fieldName}
                            </Typography>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {isEditableRow ? (
                        <Select value={normalizeDataType(field.dataType)} onChange={(e) => onUpdateField(field.localId, { dataType: e.target.value as string })} size="small" disabled={submitting} sx={{ ...styles.dataTypeSelect, ...mobileInputSx }}>
                          {DATA_TYPE_OPTIONS.map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                              {option.label}
                            </MenuItem>
                          ))}
                        </Select>
                      ) : (
                        <Tooltip title={field.dataType} disableInteractive>
                          <Typography color={isRemoved ? 'text.secondary' : undefined} noWrap>
                            {field.dataType}
                          </Typography>
                        </Tooltip>
                      )}
                    </TableCell>
                    <TableCell>
                      {isEditableRow ? (
                        <Select value={requirement} onChange={(e) => onRequirementChange(field.localId, e.target.value as string)} fullWidth size="small" disabled={submitting} sx={styles.colorSelect}>
                          {REQUIREMENT_OPTIONS.map((color) => (
                            <MenuItem key={color} value={color}>
                              <Tooltip title={REQUIREMENT_TOOLTIP[color]} placement="right-start" arrow>
                                <Box sx={{ ...styles.colorBar, ...(isMobile && { height: 12 }), bgcolor: REQUIREMENT_COLOR_VALUE[color] }} />
                              </Tooltip>
                            </MenuItem>
                          ))}
                        </Select>
                      ) : (
                        <Tooltip title={REQUIREMENT_TOOLTIP[requirement]} placement="right-start" arrow>
                          <Box sx={{ ...styles.colorBar, ...(isMobile && { height: 12 }), bgcolor: REQUIREMENT_COLOR_VALUE[requirement] }} />
                        </Tooltip>
                      )}
                    </TableCell>
                    <TableCell>
                      {isRemoved ? (
                        <Tooltip title="No longer present in the new version." disableInteractive>
                          <Typography color="text.secondary" variant="body2" noWrap>
                            No longer present in the new version.
                          </Typography>
                        </Tooltip>
                      ) : isEditableRow ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Autocomplete
                            freeSolo
                            fullWidth
                            options={validationRules}
                            value={field.validationRule || describeRule(field)}
                            onChange={(_e, newValue) => onUpdateField(field.localId, { validationRule: newValue || '' })}
                            onInputChange={(_e, newInputValue, reason) => reason !== 'reset' && onUpdateField(field.localId, { validationRule: newInputValue })}
                            size="small"
                            disabled={submitting}
                            renderInput={(params) => (
                              <TextField {...params} size="small" fullWidth sx={{ ...styles.ruleTextField, '& .MuiInputBase-input': { ...styles.ruleTextField['& .MuiInputBase-input'], ...mobileInputSx } }} />
                            )}
                          />
                          {field.validationRule?.trim() && !validationRules.includes(field.validationRule) && (
                            <Tooltip title="Add this rule to the shared list">
                              <IconButton size="small" sx={mobileIconSx} onClick={() => onAddRuleToSharedList(field.validationRule as string)}>
                                <AddIcon fontSize="small" color="primary" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      ) : (
                        <Tooltip title={field.validationRule || describeRule(field)} disableInteractive>
                          <Typography noWrap sx={{ ...styles.ruleTextField['& .MuiInputBase-input'], color: 'var(--primary-main)' }}>
                            {field.validationRule || describeRule(field)}
                          </Typography>
                        </Tooltip>
                      )}
                    </TableCell>
                    <TableCell>
                      <Tooltip title="Auto-derived from the field name" disableInteractive>
                        <Typography noWrap sx={styles.fieldDataText} color="text.secondary">
                          {field.fieldData || deriveFieldData(field.fieldName)}
                        </Typography>
                      </Tooltip>
                    </TableCell>
                    {showTrxColumn && (
                      <TableCell>
                        {isEditableRow ? (
                          <Autocomplete
                            options={transactionFields}
                            getOptionLabel={(option) => option.fieldName}
                            value={transactionFields.find((option) => option.fieldName === field.trxFieldName) ?? null}
                            onChange={(_e, selected) => onUpdateField(field.localId, { trxFieldName: selected ? selected.fieldName : null, trxFieldCode: selected ? selected.fieldCode || selected.uId || '' : '' })}
                            size="small"
                            disabled={submitting}
                            renderInput={(params) => <TextField {...params} size="small" fullWidth placeholder="None" sx={{ '& .MuiInputBase-input': { ...mobileInputSx } }} />}
                          />
                        ) : (
                          <Typography noWrap color="text.secondary">
                            {field.trxFieldName || '—'}
                          </Typography>
                        )}
                      </TableCell>
                    )}
                    {isEditable && (
                      <TableCell align="center">
                        <Box sx={{ ...styles.actionsCell, ...(isMobile && { gap: 0 }) }}>
                          {isRemoved ? (
                            <Tooltip title="Undo removal — keep this field, or amend it further after restoring">
                              <span>
                                <IconButton size="small" onClick={() => onRestoreField(field.localId)} disabled={submitting} sx={{ ...styles.restoreButton, ...mobileIconSx }}>
                                  <RestoreIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          ) : isMissing ? (
                            <Tooltip title="Add this field back as a real added field on this page">
                              <span>
                                <IconButton size="small" onClick={() => onAddBackField(field.localId)} disabled={submitting} sx={{ ...styles.restoreButton, ...mobileIconSx }}>
                                  <UnarchiveIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          ) : isReinstatedFromMissing ? (
                            <>
                              <Tooltip title="Duplicate this rule">
                                <span>
                                  <IconButton size="small" onClick={() => onDuplicateField(field.localId)} disabled={submitting} sx={mobileIconSx}>
                                    <ContentCopyIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                              <Tooltip title="Send this field back to missing instead of adding it — it won't apply unless reinstated again">
                                <span>
                                  <IconButton size="small" onClick={() => onRevertToMissing(field.localId)} disabled={submitting} sx={{ color: DIFF_TAG_COLOR.missing.color, ...mobileIconSx }}>
                                    <RemoveCircleOutlineIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                            </>
                          ) : (
                            <>
                              <Tooltip title="Duplicate this rule">
                                <span>
                                  <IconButton size="small" onClick={() => onDuplicateField(field.localId)} disabled={submitting} sx={mobileIconSx}>
                                    <ContentCopyIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                              {canDeleteThisRow && (
                                <Tooltip title="Remove validation rule">
                                  <span>
                                    <IconButton size="small" onClick={() => onDeleteField(field.localId)} disabled={submitting} sx={{ ...styles.deleteButton, ...mobileIconSx }}>
                                      <CloseIcon fontSize="small" />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              )}
                            </>
                          )}
                        </Box>
                      </TableCell>
                    )}
                  </TableRow>
                  {isEditable && !isRemoved && !isMissing && isExpanded && (
                    <TableRow sx={styles.expansionRow}>
                      <TableCell colSpan={colSpan} sx={styles.expansionCell}>
                        <Box sx={{ ...styles.expansionInner, p: isMobile ? 1 : 2 }}>
                          <Box sx={styles.expansionHeader}>
                            <SubdirectoryArrowRightIcon fontSize="small" sx={styles.expansionHeaderIcon} />
                            <Typography variant="body2" fontWeight={700} noWrap>
                              Dependencies for "{field.fieldName || '(unnamed field)'}"
                            </Typography>
                          </Box>
                          {(field.hideCondition || []).length === 0 ? (
                            <Box sx={styles.hideConditionEmpty}>
                              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                No dependencies on this field — it always shows.
                              </Typography>
                              <Button variant="outlined" size="small" startIcon={<AddCircleOutlineIcon />} onClick={() => addHideCondition(field)} disabled={submitting}>
                                Add Dependency
                              </Button>
                            </Box>
                          ) : (
                            (field.hideCondition || []).map((condition, index) => {
                              const isMultiData = condition.condition === MULTI_DATA_CONDITION || !condition.condition;
                              const selectedValues = typeof condition.fieldName === 'string' ? condition.fieldName.split('::').filter(Boolean) : [];
                              return (
                                <Box key={index} sx={{ ...styles.hideConditionCard, ...(isMobile && { flexDirection: 'column', alignItems: 'stretch' }) }}>
                                  <Box sx={{ minWidth: isMobile ? 0 : 200 }}>
                                    <Select
                                      value={condition.condition || MULTI_DATA_CONDITION}
                                      onChange={(e) => updateHideConditionAt(field, index, { condition: e.target.value, fieldName: '', fieldId: undefined, restrictToSourcePage: undefined, sourcePageNumber: undefined })}
                                      size="small"
                                      fullWidth
                                      disabled={submitting}
                                    >
                                      {HIDE_CONDITION_TYPE_OPTIONS.map((option) => (
                                        <MenuItem key={option.value} value={option.value}>
                                          {option.label}
                                        </MenuItem>
                                      ))}
                                    </Select>
                                  </Box>
                                  <Box sx={{ minWidth: isMobile ? 0 : 240, flexGrow: 1 }}>
                                    {isMultiData ? (
                                      <Select
                                        multiple
                                        value={selectedValues}
                                        onChange={(e) => updateHideConditionAt(field, index, { fieldName: (Array.isArray(e.target.value) ? e.target.value : []).filter(Boolean).join('::') })}
                                        size="small"
                                        fullWidth
                                        displayEmpty
                                        disabled={submitting}
                                        renderValue={(selected) => (Array.isArray(selected) && selected.length > 0 ? selected.join(' :: ') : <em>Select fields</em>)}
                                        MenuProps={{ PaperProps: { sx: { maxHeight: 480, maxWidth: 'min(480px, 90vw)', overflowY: 'auto', overflowX: 'hidden' } } }}
                                      >
                                        {multiDataFieldOptions().map((option) => (
                                          <MenuItem key={option} value={option}>
                                            <Checkbox checked={selectedValues.includes(option)} size="small" />
                                            <ListItemText primary={option} primaryTypographyProps={{ noWrap: true }} />
                                          </MenuItem>
                                        ))}
                                      </Select>
                                    ) : (
                                      <Select
                                        value={(condition.fieldId ? checkboxFieldCandidates.find((f) => f.localId === condition.fieldId) : checkboxFieldCandidates.find((f) => f.fieldName === condition.fieldName))?.localId || ''}
                                        onChange={(e) => {
                                          const selected = checkboxFieldByLocalId.get(e.target.value);
                                          if (!selected) return;
                                          updateHideConditionAt(field, index, { fieldName: selected.fieldName, fieldId: selected.localId, restrictToSourcePage: true, sourcePageNumber: selected.pageNumber });
                                          if (selected.dataType !== 'boolean') onCoerceParentToBoolean(selected.localId);
                                        }}
                                        size="small"
                                        fullWidth
                                        displayEmpty
                                        disabled={submitting}
                                        renderValue={() => condition.fieldName || <em>Select a checkbox field</em>}
                                        MenuProps={{ PaperProps: { sx: { maxHeight: 480, maxWidth: 'min(480px, 90vw)', overflowY: 'auto', overflowX: 'hidden' } } }}
                                      >
                                        {checkboxFieldCandidates.map((f) => (
                                          <MenuItem key={f.localId} value={f.localId} sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                                            {f.fieldName}
                                          </MenuItem>
                                        ))}
                                      </Select>
                                    )}
                                  </Box>
                                  <Tooltip title="Remove this dependency">
                                    <IconButton size="small" onClick={() => removeHideConditionAt(field, index)} disabled={submitting} sx={styles.deleteButton}>
                                      <RemoveCircleOutlineIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                              );
                            })
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default RulesTable;
