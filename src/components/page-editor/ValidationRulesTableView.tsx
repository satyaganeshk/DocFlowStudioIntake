import React, { useState, useRef, useCallback } from 'react';
import { Box, IconButton, Paper, Select, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography, Checkbox, MenuItem, Button, Autocomplete, ListItemText, Badge, useTheme, useMediaQuery } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useGlobalStore } from '../../store/useStore';
import { DragIndicator, CloseRounded, ContentCopy } from '@mui/icons-material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { ValidationRule } from '../../models/VersionPageModel';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { updateUniversalJSON } from '../../functions/jsonFunctions/updateUniversalJSON';
import ChecklistIcon from '@mui/icons-material/Checklist';
import { TransactionField } from '../../models/TransactionFieldModel';

interface TableViewProps {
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
    fieldData?: boolean; // Optional field for future use
    field_mapping?: boolean;
    trxFieldMapping?: boolean; // New column for transaction field mapping
  };
  expandedRows: number[];
  selectedRules: number[];
  groupMode: boolean;
  draggedIndex: number | null;
  groupColorMap: Record<string, string>;
  containerHeight: string;
  validation_Rules: string[];
  fieldTypeDisplayColors: Record<string, string>;
  onValidationRuleChange: (index: number, field: keyof ValidationRule, value: string) => void;
  onRemoveValidationRule: (index: number) => void;
  onDuplicateValidationRule: (index: number) => void;
  onToggleExpand: (index: number) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent<HTMLElement>, index: number) => void;
  onDrop: () => void;
  onSelectedRulesChange: (selectedRules: number[]) => void;
  handlefieldTypeChange: (index: number, value: string) => void;
  getfieldTypeText: (fieldType: string) => string;
  getfieldTypeTooltip: (fieldType: string) => string;
  getVisibleColumnsCount: () => number;
  getMappedHideConditions: (hideConditions: any) => any[];
  transactionFields: TransactionField[];
  loadingTrxFields: boolean;
  onTransactionFieldChange: (index: number, selectedField: TransactionField | null) => void;
  isTransactionDocument: boolean;
  getValidationRuleFieldNameIssue: (fieldName: string) => 'required' | 'digitsOnly' | null;
  validationRuleFieldNameHelperText: (issue: 'required' | 'digitsOnly' | null, isMobile?: boolean) => string;
}

const TableView: React.FC<TableViewProps> = ({ validationRules, canEdit, isRowEditable = () => canEdit, canDeleteValidationRule, canDeleteRule = () => canDeleteValidationRule, columnVisibility, expandedRows, selectedRules, groupMode, draggedIndex, groupColorMap, containerHeight, validation_Rules, fieldTypeDisplayColors, onValidationRuleChange, onRemoveValidationRule, onDuplicateValidationRule, onToggleExpand, onDragStart, onDragOver, onDrop, onSelectedRulesChange, handlefieldTypeChange, getfieldTypeText, getfieldTypeTooltip, getVisibleColumnsCount, getMappedHideConditions, transactionFields, loadingTrxFields, onTransactionFieldChange, isTransactionDocument, getValidationRuleFieldNameIssue, validationRuleFieldNameHelperText }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('lg'));

  // Add local state to manage individual select open states
  const [openSelectIds, setOpenSelectIds] = React.useState<Set<string>>(new Set());
  const { fetchValidationRules, userFromApi } = useGlobalStore();

  // Multi-selection state
  const [lastSelectedIndex, setLastSelectedIndex] = useState<number | null>(null);
  const [isDragSelecting, setIsDragSelecting] = useState(false);
  const [dragStartIndex, setDragStartIndex] = useState<number | null>(null);
  const [dragEndIndex, setDragEndIndex] = useState<number | null>(null);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [isManualSelection, setIsManualSelection] = useState(false); // Add flag to track manual selection
  const tableRef = useRef<HTMLDivElement>(null);
  // if this is a transaction document, then the user can see the actions column even if they have the don't have the delete validation rule permission or if only Complaince document they can see the actions only if they have the delete validation rule permission
  const canSeeActions = (isTransactionDocument && (!canDeleteValidationRule || canDeleteValidationRule)) || (!isTransactionDocument && canDeleteValidationRule);

  const handleSelectOpen = (selectId: string) => {
    setOpenSelectIds((prev) => new Set(prev).add(selectId));
  };

  const handleSelectClose = (selectId: string) => {
    setOpenSelectIds((prev) => {
      const newSet = new Set(prev);
      newSet.delete(selectId);
      return newSet;
    });

    // Extract the index from selectId format: "select-${index}-${condIdx}"
    const parts = selectId.split('-');
    if (parts.length >= 2) {
      const index = parseInt(parts[1]);
      if (!isNaN(index)) {
        onToggleExpand(index);
      }
    }
  };

  // Enhanced multi-selection handlers
  const handleSelectedRulesToggle = useCallback(
    (index: number, checked: boolean, event?: React.MouseEvent) => {
      // Set manual selection flag to prevent interference from drag logic
      setIsManualSelection(true);

      let newSelectedRules: number[];

      if (event?.ctrlKey || event?.metaKey) {
        // Ctrl/Cmd + Click: Toggle individual item
        newSelectedRules = checked ? [...selectedRules, index] : selectedRules.filter((i) => i !== index);
        setLastSelectedIndex(index);
      } else if (event?.shiftKey && lastSelectedIndex !== null) {
        // Shift + Click: Range selection
        const start = Math.min(lastSelectedIndex, index);
        const end = Math.max(lastSelectedIndex, index);
        const range = Array.from({ length: end - start + 1 }, (_, i) => start + i);

        if (checked) {
          // Add range to existing selection
          const existing = new Set(selectedRules);
          range.forEach((i) => existing.add(i));
          newSelectedRules = Array.from(existing);
        } else {
          // Remove range from existing selection
          newSelectedRules = selectedRules.filter((i) => !range.includes(i));
        }
        setLastSelectedIndex(index);
      } else {
        // Regular click: Toggle individual item only (preserve existing selection)
        if (checked) {
          // Add to selection if not already selected
          newSelectedRules = selectedRules.includes(index) ? selectedRules : [...selectedRules, index];
        } else {
          // Remove only this specific item from selection
          newSelectedRules = selectedRules.filter((i) => i !== index);
        }
        setLastSelectedIndex(index);
      }

      onSelectedRulesChange(newSelectedRules);

      // Reset manual selection flag after a short delay
      setTimeout(() => setIsManualSelection(false), 100);
    },
    [selectedRules, lastSelectedIndex, onSelectedRulesChange]
  );

  // Drag selection handlers - only activate in group mode
  const handleMouseDown = useCallback(
    (index: number, event: React.MouseEvent) => {
      if (!groupMode) return; // Only allow drag selection in group mode
      if (event.button !== 0) return; // Only left mouse button
      if (isManualSelection) return; // Don't start drag selection if manual selection is happening

      // Check if the click is on a checkbox or its container
      const target = event.target as HTMLElement;
      const isCheckboxClick = target.closest('[type="checkbox"]') || target.closest('.MuiCheckbox-root') || target.closest('[role="checkbox"]');

      if (isCheckboxClick) {
        return; // Don't start drag selection on checkbox clicks
      }

      setIsMouseDown(true);
      setDragStartIndex(index);
      setDragEndIndex(index);

      // Always preserve existing selection when starting a new drag
      // Only add the current index if it's not already selected
      if (!selectedRules.includes(index)) {
        onSelectedRulesChange([...selectedRules, index]);
      }
      setLastSelectedIndex(index);
    },
    [selectedRules, onSelectedRulesChange, isManualSelection, groupMode]
  );

  const handleMouseEnter = useCallback(
    (index: number) => {
      if (!groupMode) return; // Only allow drag selection in group mode
      if (isMouseDown && !isManualSelection && dragStartIndex !== null && index !== dragStartIndex) {
        if (!isDragSelecting) setIsDragSelecting(true);

        setDragEndIndex(index);

        // Calculate range and add to existing selection during drag
        const start = Math.min(dragStartIndex, index);
        const end = Math.max(dragStartIndex, index);
        const range = Array.from({ length: end - start + 1 }, (_, i) => start + i);

        // Merge with existing selection instead of replacing
        const existingSelection = new Set(selectedRules);
        range.forEach((i) => existingSelection.add(i));
        onSelectedRulesChange(Array.from(existingSelection));
      }
    },
    [isMouseDown, isDragSelecting, dragStartIndex, onSelectedRulesChange, isManualSelection, groupMode, selectedRules]
  );

  const handleMouseUp = useCallback(() => {
    if (!groupMode) return; // Only allow drag selection in group mode
    if (isManualSelection) return; // Don't process mouse up if it's a manual selection

    // Ensure final selection is properly applied when drag ends
    if (isDragSelecting && dragStartIndex !== null && dragEndIndex !== null) {
      const start = Math.min(dragStartIndex, dragEndIndex);
      const end = Math.max(dragStartIndex, dragEndIndex);
      const range = Array.from({ length: end - start + 1 }, (_, i) => start + i);

      // Merge with existing selection instead of replacing
      const existingSelection = new Set(selectedRules);
      range.forEach((i) => existingSelection.add(i));
      onSelectedRulesChange(Array.from(existingSelection));
      setLastSelectedIndex(end);
    }

    setIsDragSelecting(false);
    setIsMouseDown(false);
    setDragStartIndex(null);
    setDragEndIndex(null);
  }, [isDragSelecting, dragStartIndex, dragEndIndex, onSelectedRulesChange, isManualSelection, groupMode, selectedRules]);

  // Global event handlers
  React.useEffect(() => {
    const resetDragState = () => {
      if (!isManualSelection) {
        setIsDragSelecting(false);
        setIsMouseDown(false);
        setDragStartIndex(null);
        setDragEndIndex(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetDragState();
        onSelectedRulesChange([]);
      }
    };

    document.addEventListener('mouseup', resetDragState);
    document.addEventListener('mouseleave', resetDragState);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mouseup', resetDragState);
      document.removeEventListener('mouseleave', resetDragState);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onSelectedRulesChange, isManualSelection]);

  const HIDE_CONDITION_OPTIONS: any = {
    None: [],
    isMultipleDataPresent: ['seller', 'buyer'],
  };

  const MAX_COUNT_LIMIT = 4;

  const getFieldOptions = (condition: string) => {
    const baseOptions = HIDE_CONDITION_OPTIONS[condition] || [];

    if (condition === 'isMultipleDataPresent') {
      const options: string[] = [];

      for (let i = 1; i <= MAX_COUNT_LIMIT; i++) {
        baseOptions.forEach((role: string) => {
          options.push(`${role}_${i}`);
        });
      }

      return options;
    }

    return baseOptions;
  };

  // Responsive column widths - using fixed pixel widths to prevent overlap
  const getColumnWidth = (column: string) => {
    if (isMobile) {
      switch (column) {
        case 'dragHandle':
          return '60px';
        case 'fieldName':
          return '180px';
        case 'dataType':
          return '100px';
        case 'validationType':
          return '80px';
        case 'validationRule':
          return '200px';
        case 'fieldData':
          return '150px';
        case 'trxFieldMapping':
          return '200px';
        case 'actions':
          return '100px';
        default:
          return 'auto';
      }
    } else if (isSmallScreen) {
      switch (column) {
        case 'dragHandle':
          return '50px';
        case 'fieldName':
          return '200px';
        case 'dataType':
          return '120px';
        case 'validationType':
          return '100px';
        case 'validationRule':
          return '250px';
        case 'fieldData':
          return '180px';
        case 'trxFieldMapping':
          return '220px';
        case 'actions':
          return '80px';
        default:
          return 'auto';
      }
    } else {
      switch (column) {
        case 'dragHandle':
          return '50px';
        case 'fieldName':
          return '220px';
        case 'dataType':
          return '120px';
        case 'validationType':
          return '100px';
        case 'validationRule':
          return '300px';
        case 'fieldData':
          return '200px';
        case 'trxFieldMapping':
          return '250px';
        case 'actions':
          return '100px';
        default:
          return 'auto';
      }
    }
  };
  const [inputValues, setInputValues] = useState<{ [key: number]: string }>({});
  const [validationRuleInput, setValidationRuleInput] = React.useState('');

  // Function to handle adding new rule to the list
  const handleAddNewRule = async (rowIndex: number) => {
    const inputValue = inputValues[rowIndex];
    if (inputValue && !validation_Rules.includes(inputValue)) {
      try {
        await updateUniversalJSON('validationRules', [...validation_Rules, inputValue]);
        fetchValidationRules();
        // Clear input for this specific row
        setInputValues((prev) => ({ ...prev, [rowIndex]: '' }));
      } catch (error) {
        console.error('Error adding new validation rule:', error);
      }
    }
  };

  return (
    <>
      <style>
        {`
          .force-scrollbar {
            overflow-x: scroll !important;
            overflow-y: auto !important;
          }
          .force-scrollbar::-webkit-scrollbar {
            width: 16px !important;
            height: 16px !important;
            display: block !important;
          }
          .force-scrollbar::-webkit-scrollbar-track {
            background: #e0e0e0 !important;
            border-radius: 8px !important;
          }
          .force-scrollbar::-webkit-scrollbar-thumb {
            background: #666 !important;
            border-radius: 8px !important;
            border: 2px solid #e0e0e0 !important;
          }
          .force-scrollbar::-webkit-scrollbar-thumb:hover {
            background: #333 !important;
          }
        `}
      </style>
      <Box
        sx={{
          width: '100%',
          overflow: 'hidden',
          position: 'relative',
          maxWidth: '100%',
          height: containerHeight,
        }}
      >
        <TableContainer
          ref={tableRef}
          component={Paper}
          className="force-scrollbar"
          sx={{
            height: containerHeight,
            maxHeight: containerHeight,
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            overflow: 'auto',
            width: '100%',
            overflowY: 'auto',
            overflowX: 'scroll', // Force horizontal scrollbar
            flexGrow: 1,
            border: '1px solid #e0e0e0',
            // Force scrollbars to always be visible
            '&::-webkit-scrollbar': {
              width: '16px',
              height: '16px',
              display: 'block !important',
            },
            '&::-webkit-scrollbar-track': {
              background: '#e0e0e0',
              borderRadius: '8px',
              display: 'block !important',
            },
            '&::-webkit-scrollbar-thumb': {
              background: '#666',
              borderRadius: '8px',
              border: '2px solid #e0e0e0',
              display: 'block !important',
              '&:hover': {
                background: '#333',
              },
            },
            '&::-webkit-scrollbar-corner': {
              background: '#e0e0e0',
              display: 'block !important',
            },
            // Firefox scrollbar styling
            scrollbarWidth: 'thick',
            scrollbarColor: '#666 #e0e0e0',
            position: 'relative',
            // Force horizontal scrollbar to always show
            '&::-webkit-scrollbar:horizontal': {
              height: '16px !important',
              display: 'block !important',
            },
            '&::-webkit-scrollbar:vertical': {
              width: '16px !important',
              display: 'block !important',
            },
          }}
        >
          {/* Drag selection overlay and status indicator */}
          {isDragSelecting && (
            <>
              {dragStartIndex !== null && dragEndIndex !== null && (
                <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none', zIndex: 1 }}>
                  <Box
                    sx={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      height: `${Math.abs(dragEndIndex - dragStartIndex + 1) * 40}px`,
                      backgroundColor: 'rgba(25, 118, 210, 0.15)',
                      border: '2px solid rgba(25, 118, 210, 0.3)',
                      borderRadius: '4px',
                      transform: `translateY(${Math.min(dragStartIndex, dragEndIndex) * 40}px)`,
                      transition: 'all 0.1s ease',
                    }}
                  />
                </Box>
              )}
              <Box
                sx={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  backgroundColor: 'rgba(25, 118, 210, 0.9)',
                  color: 'white',
                  px: 2,
                  py: 1,
                  borderRadius: '16px',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  zIndex: 2,
                  pointerEvents: 'none',
                  animation: 'pulse 1.5s infinite',
                  '@keyframes pulse': { '0%': { opacity: 1 }, '50%': { opacity: 0.7 }, '100%': { opacity: 1 } },
                }}
              >
                Drag Selecting...
              </Box>
            </>
          )}
          <Table
            stickyHeader
            size={isMobile ? 'small' : 'small'}
            sx={{
              minWidth: '1200px',
              tableLayout: 'fixed',
              borderCollapse: 'separate',
              borderSpacing: 0,
            }}
          >
            <TableHead>
              <TableRow sx={{ borderBottom: 'none' }}>
                {true && (
                  <TableCell width={getColumnWidth('dragHandle')} sx={{ width: getColumnWidth('dragHandle'), minWidth: getColumnWidth('dragHandle') }}>
                    {!groupMode ? (
                      <DragIndicator color="disabled" fontSize="medium" />
                    ) : (
                      <>
                        <Checkbox
                          size="medium"
                          checked={selectedRules.length === validationRules.length}
                          indeterminate={selectedRules.length > 0 && selectedRules.length < validationRules.length}
                          onChange={(e) => {
                            setIsManualSelection(true); // Set manual selection flag
                            if (e.target.checked) {
                              // Select all rules
                              onSelectedRulesChange([...Array(validationRules.length).keys()]);
                            } else {
                              // Deselect all rules
                              onSelectedRulesChange([]);
                            }
                            setTimeout(() => setIsManualSelection(false), 100); // Reset flag
                          }}
                          sx={{
                            padding: isMobile ? '1px' : '2px',
                          }}
                        />
                        <Tooltip title="Select All The Rules" arrow>
                          <ChecklistIcon fontSize="small" />
                        </Tooltip>
                      </>
                    )}
                  </TableCell>
                )}
                {columnVisibility.fieldName && (
                  <TableCell width={getColumnWidth('fieldName')} sx={{ width: getColumnWidth('fieldName'), minWidth: getColumnWidth('fieldName') }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="body2">{isMobile ? 'Field' : 'Field Name'}</Typography>
                      {groupMode && (
                        <Tooltip title="Multi-selection: Click + Shift for range, Ctrl+Click for individual, or drag to select multiple" arrow>
                          <Typography variant="caption" color="textSecondary" sx={{ cursor: 'help' }}>
                            (Multi-select enabled)
                          </Typography>
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                )}
                {columnVisibility.dataType && (
                  <TableCell width={getColumnWidth('dataType')} sx={{ width: getColumnWidth('dataType'), minWidth: getColumnWidth('dataType') }}>
                    {isMobile ? 'Type' : 'Data Type'}
                  </TableCell>
                )}
                {columnVisibility.validationType && (
                  <TableCell width={getColumnWidth('validationType')} sx={{ width: getColumnWidth('validationType'), minWidth: getColumnWidth('validationType') }}>
                    {isMobile ? 'Val Type' : 'Validation Type'}
                  </TableCell>
                )}
                {columnVisibility.validationRule && (
                  <TableCell width={getColumnWidth('validationRule')} sx={{ width: getColumnWidth('validationRule'), minWidth: getColumnWidth('validationRule') }}>
                    {isMobile ? 'Rule' : 'Validation Rule'}
                  </TableCell>
                )}
                {columnVisibility.fieldData && (
                  <TableCell width={getColumnWidth('fieldData')} sx={{ width: getColumnWidth('fieldData'), minWidth: getColumnWidth('fieldData') }}>
                    {isMobile ? 'Data' : 'Field Data'}
                  </TableCell>
                )}
                {columnVisibility.trxFieldMapping && isTransactionDocument && (
                  <TableCell width={getColumnWidth('trxFieldMapping')} sx={{ width: getColumnWidth('trxFieldMapping'), minWidth: getColumnWidth('trxFieldMapping') }}>
                    {isMobile ? 'Trx Field' : 'Mapped Transaction Fields'}
                  </TableCell>
                )}
                {true && canSeeActions && (
                  <TableCell width={getColumnWidth('actions')} sx={{ width: getColumnWidth('actions'), minWidth: getColumnWidth('actions') }}>
                    {isMobile ? 'Actions' : 'Actions'}
                  </TableCell>
                )}
              </TableRow>
            </TableHead>
            <TableBody sx={{ minHeight: '200px' }}>
              {validationRules.length > 0 ? (
                validationRules.map((rule, index) => (
                  <React.Fragment key={index.toString()}>
                    <TableRow
                      key={index.toString()}
                      onDragOver={(e) => onDragOver(e, index)}
                      onDrop={onDrop}
                      onMouseDown={(e) => handleMouseDown(index, e)}
                      onMouseEnter={() => handleMouseEnter(index)}
                      onMouseUp={handleMouseUp}
                      sx={{
                        ...(rule.groupId &&
                          groupColorMap[rule.groupId] && {
                            backgroundColor: groupColorMap[rule.groupId],
                          }),
                        ...(draggedIndex === index && {
                          backgroundColor: '#E3F2FD',
                          boxShadow: '0px 4px 12px rgba(0,0,0,0.2)',
                          transform: 'scale(1.01)',
                        }),
                        // Drag selection visual feedback - only show if not manual selection
                        ...(!isManualSelection &&
                          isDragSelecting &&
                          dragStartIndex !== null &&
                          dragEndIndex !== null &&
                          (() => {
                            const start = Math.min(dragStartIndex, dragEndIndex);
                            const end = Math.max(dragStartIndex, dragEndIndex);
                            if (index >= start && index <= end) {
                              return {
                                backgroundColor: 'rgba(25, 118, 210, 0.2)',
                                border: '2px solid rgba(25, 118, 210, 0.4)',
                              };
                            }
                            return {};
                          })()),
                        cursor: isDragSelecting && !isManualSelection ? 'crosshair' : 'default',
                        userSelect: 'none', // Prevent text selection during drag
                      }}
                    >
                      {true && (
                        <TableCell sx={{ width: getColumnWidth('dragHandle'), minWidth: getColumnWidth('dragHandle') }} onClick={(e) => e.stopPropagation()}>
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'row',
                              justifyContent: 'start',
                              alignItems: 'center',
                              gap: isMobile ? 0.5 : 1,
                            }}
                          >
                            {groupMode ? (
                              <Checkbox
                                checked={selectedRules.includes(index)}
                                size="medium"
                                sx={{
                                  padding: isMobile ? '1px' : '2px',
                                }}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  handleSelectedRulesToggle(index, e.target.checked, e.nativeEvent as any);
                                }}
                              />
                            ) : (
                              <span key={`drag-indicator-${index}`} draggable={canEdit} onDragStart={() => onDragStart(index)} onDragOver={(e) => onDragOver(e, index)} onDragEnd={() => onDrop()} onDrop={onDrop} style={{ cursor: 'grab', display: 'inline-block' }}>
                                <DragIndicator color="action" fontSize="small" />
                              </span>
                            )}

                            <IconButton
                              sx={{
                                padding: isMobile ? '1px' : '2px',
                                marginRight: isMobile ? '1px' : '3px',
                                minWidth: isMobile ? '24px' : '32px',
                                minHeight: isMobile ? '24px' : '32px',
                              }}
                              size="small"
                              onClick={() => onToggleExpand(index)}
                            >
                              <Badge
                                color="success"
                                variant="dot"
                                invisible={!(rule.hideCondition && getMappedHideConditions(rule.hideCondition).length > 0)}
                                overlap="circular"
                                anchorOrigin={{
                                  vertical: 'top',
                                  horizontal: 'right',
                                }}
                              >
                                {expandedRows.includes(index) ? <KeyboardArrowUpIcon fontSize={isMobile ? 'small' : 'small'} /> : <KeyboardArrowDownIcon fontSize={isMobile ? 'small' : 'small'} />}
                              </Badge>
                            </IconButton>
                          </Box>
                        </TableCell>
                      )}

                      {columnVisibility.fieldName && (
                        <TableCell
                          sx={{
                            borderBottom: '1px solid rgba(224, 224, 224, 1)',
                            width: getColumnWidth('fieldName'),
                            minWidth: getColumnWidth('fieldName'),
                          }}
                        >
                          <Tooltip title={rule.fieldName} placement="top" arrow>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <TextField
                                placeholder={isMobile ? 'Field name' : 'Add field name'}
                                value={rule.fieldName}
                                onChange={(e) => onValidationRuleChange(index, 'fieldName', e.target.value)}
                                sx={{
                                  '& .MuiInputBase-input': {
                                    color: !isRowEditable(rule) ? 'black' : 'inherit',
                                    fontSize: isMobile ? '0.75rem' : '0.875rem',
                                  },
                                }}
                                disabled={!isRowEditable(rule)}
                                fullWidth
                                size="small"
                                error={getValidationRuleFieldNameIssue(rule.fieldName) !== null}
                                helperText={validationRuleFieldNameHelperText(getValidationRuleFieldNameIssue(rule.fieldName), isMobile)}
                              />
                            </Box>
                          </Tooltip>
                        </TableCell>
                      )}

                      {columnVisibility.dataType && (
                        <TableCell
                          sx={{
                            borderBottom: '1px solid rgba(224, 224, 224, 1)',
                            width: getColumnWidth('dataType'),
                            minWidth: getColumnWidth('dataType'),
                          }}
                        >
                          {isRowEditable(rule) ? (
                            <Select
                              value={rule.dataType}
                              onChange={(e) => onValidationRuleChange(index, 'dataType', e.target.value as string)}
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
                              disabled={!isRowEditable(rule)}
                              fullWidth
                              size="small"
                              sx={{
                                fontSize: isMobile ? '0.75rem' : '0.875rem',
                              }}
                            >
                              <MenuItem value="string" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                String
                              </MenuItem>
                              <MenuItem value="boolean" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                Boolean
                              </MenuItem>
                            </Select>
                          ) : (
                            <TextField
                              value={rule.dataType}
                              disabled
                              fullWidth
                              sx={{
                                '& .MuiInputBase-input': {
                                  color: 'black',
                                  fontSize: isMobile ? '0.75rem' : '0.875rem',
                                },
                              }}
                              size="small"
                            />
                          )}
                        </TableCell>
                      )}

                      {columnVisibility.validationType && (
                        <TableCell
                          sx={{
                            borderBottom: '1px solid rgba(224, 224, 224, 1)',
                            width: getColumnWidth('validationType'),
                            minWidth: getColumnWidth('validationType'),
                          }}
                        >
                          {isRowEditable(rule) ? (
                            <Select
                              value={['red', 'blue', 'green', 'purple', 'orange'].includes(rule.fieldType) ? rule.fieldType : 'red'}
                              onChange={(e) => handlefieldTypeChange(index, e.target.value as string)}
                              fullWidth
                              size="small"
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
                              sx={{
                                width: '100%',
                                fontSize: isMobile ? '0.75rem' : '0.875rem',
                              }}
                            >
                              <MenuItem value="red" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                <Tooltip title="Must be present in the source document" placement="right-start" arrow>
                                  <Box
                                    sx={{
                                      width: '100%',
                                      height: isMobile ? 16 : 20,
                                      backgroundColor: 'var(--error-main)',
                                      borderRadius: 1,
                                    }}
                                  />
                                </Tooltip>
                              </MenuItem>
                              <MenuItem value="blue" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                <Tooltip title="Only Needs to be extracted" placement="right-start" arrow>
                                  <Box
                                    sx={{
                                      width: '100%',
                                      height: isMobile ? 16 : 20,
                                      backgroundColor: 'var(--primary-dark)',
                                      borderRadius: 1,
                                    }}
                                  />
                                </Tooltip>
                              </MenuItem>

                              <MenuItem value="green" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                <Tooltip title="Requires validation" placement="right-start" arrow>
                                  <Box
                                    sx={{
                                      width: '100%',
                                      height: isMobile ? 16 : 20,
                                      backgroundColor: 'var(--success-main)',
                                      borderRadius: 1,
                                    }}
                                  />
                                </Tooltip>
                              </MenuItem>
                              <MenuItem value="purple" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                <Tooltip title="Special/Custom requirement" placement="right-start" arrow>
                                  <Box
                                    sx={{
                                      width: '100%',
                                      height: isMobile ? 16 : 20,
                                      backgroundColor: 'purple',
                                      borderRadius: 1,
                                    }}
                                  />
                                </Tooltip>
                              </MenuItem>
                              <MenuItem value="orange" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                <Tooltip title="Compliance Extraction Flag" placement="right-start" arrow>
                                  <Box
                                    sx={{
                                      width: '100%',
                                      height: isMobile ? 16 : 20,
                                      backgroundColor: 'var(--orange-main)',
                                      borderRadius: 1,
                                    }}
                                  />
                                </Tooltip>
                              </MenuItem>
                            </Select>
                          ) : (
                            <Tooltip title={getfieldTypeTooltip(rule.fieldType)}>
                              <Box
                                sx={{
                                  width: isMobile ? 70 : 90,
                                  height: isMobile ? 16 : 20,
                                  backgroundColor: fieldTypeDisplayColors[rule.fieldType] || (rule.fieldType === 'purple' ? 'purple' : undefined),
                                  borderRadius: 1,
                                  cursor: 'help',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: 'white',
                                    fontWeight: 'bold',
                                    fontSize: isMobile ? '8px' : '10px',
                                  }}
                                >
                                  {getfieldTypeText(rule.fieldType)}
                                </Typography>
                              </Box>
                            </Tooltip>
                          )}
                        </TableCell>
                      )}
                      {columnVisibility.validationRule && (
                        <TableCell sx={{ width: getColumnWidth('validationRule'), minWidth: getColumnWidth('validationRule') }}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <Autocomplete
                              options={validation_Rules.filter((rule) => rule.toLowerCase().includes(validationRuleInput.toLowerCase()))}
                              value={rule.validationRule || ''}
                              onChange={(_event, newValue) => {
                                onValidationRuleChange(index, 'validationRule', newValue || '');
                              }}
                              onInputChange={(_event, inputValue) => {
                                setValidationRuleInput(inputValue);
                              }}
                              disabled={!isRowEditable(rule)}
                              sx={{ flex: 1 }}
                              renderInput={(params) => (
                                <TextField
                                  {...params}
                                  placeholder={isMobile ? 'Rule' : 'Add validation rule'}
                                  fullWidth
                                  size="medium"
                                  error={!rule.validationRule}
                                  helperText={!rule.validationRule ? (isMobile ? 'Required' : 'Validation rule is required') : ''}
                                  InputProps={{
                                    ...params.InputProps,
                                    style: {
                                      color: !isRowEditable(rule) ? 'black' : undefined,
                                      fontSize: isMobile ? '0.75rem' : '0.875rem',
                                    },
                                  }}
                                />
                              )}
                            />

                            {/* Add button - only show when there's a new value */}
                            {userFromApi?.role !== 'cca' && userFromApi?.role !== 'tra' && inputValues[index] && !validation_Rules.includes(inputValues[index]) && inputValues[index].trim() !== '' && true && (
                              <Tooltip title="Add New validation rule to the list">
                                <IconButton onClick={() => handleAddNewRule(index)} size="small">
                                  <AddIcon fontSize="small" color="primary" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                        </TableCell>
                      )}
                      {columnVisibility.fieldData && (
                        <TableCell
                          sx={{
                            borderBottom: '1px solid rgba(224, 224, 224, 1)',
                            width: getColumnWidth('fieldData'),
                            minWidth: getColumnWidth('fieldData'),
                            padding: '8px',
                            position: 'relative',
                            '&::before': {
                              display: 'none',
                            },
                          }}
                        >
                          <TextField
                            placeholder={isMobile ? 'Data' : 'Add field data'}
                            value={rule.fieldData || ''}
                            onChange={(e) => onValidationRuleChange(index, 'fieldData', e.target.value as string)}
                            size="small"
                            fullWidth
                            disabled={true}
                            variant="outlined"
                            sx={{
                              '& .MuiInputBase-input': {
                                fontSize: isMobile ? '0.75rem' : '0.875rem',
                                color: 'text.primary !important',
                                backgroundColor: 'transparent !important',
                                opacity: 1,
                              },
                              '& .MuiInputBase-root': {
                                backgroundColor: 'transparent !important',
                                '&.Mui-disabled': {
                                  backgroundColor: 'transparent !important',
                                  color: 'text.primary !important',
                                  opacity: 1,
                                  '& .MuiInputBase-input': {
                                    color: 'text.primary !important',
                                    backgroundColor: 'transparent !important',
                                    opacity: 1,
                                  },
                                },
                              },
                              '& .MuiOutlinedInput-root': {
                                backgroundColor: 'transparent !important',
                                '&.Mui-disabled': {
                                  backgroundColor: 'transparent !important',
                                  opacity: 1,
                                },
                              },
                            }}
                          />
                        </TableCell>
                      )}
                      {columnVisibility.trxFieldMapping && isTransactionDocument && (
                        <TableCell
                          sx={{
                            borderBottom: '1px solid rgba(224, 224, 224, 1)',
                            width: getColumnWidth('trxFieldMapping'),
                            minWidth: getColumnWidth('trxFieldMapping'),
                            padding: isMobile ? '4px' : '8px',
                          }}
                        >
                          <Autocomplete
                            options={transactionFields}
                            getOptionLabel={(option) => option.fieldName}
                            getOptionKey={(option) => option.uId || option.fieldCode || option.fieldName}
                            value={transactionFields.find((field) => field.fieldName === rule.trxFieldName) || null}
                            onChange={(_, newValue) => onTransactionFieldChange(index, newValue)}
                            disabled={!canEdit || loadingTrxFields}
                            size="small"
                            fullWidth
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                placeholder={isMobile ? 'Trx Field' : 'Select Transaction Field'}
                                variant="outlined"
                                sx={{
                                  '& .MuiInputBase-input': {
                                    fontSize: isMobile ? '0.75rem' : '0.875rem',
                                  },
                                }}
                              />
                            )}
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
                            sx={{
                              '& .MuiAutocomplete-inputRoot': {
                                fontSize: isMobile ? '0.75rem' : '0.875rem',
                              },
                            }}
                          />
                        </TableCell>
                      )}
                      {canSeeActions && (
                        <TableCell
                          align="right"
                          sx={{
                            borderBottom: '1px solid rgba(224, 224, 224, 1)',
                            width: getColumnWidth('actions'),
                            minWidth: getColumnWidth('actions'),
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 0.25 : 0.5 }}>
                            <Box
                              sx={{
                                width: isMobile ? '24px' : '28px',
                                minWidth: isMobile ? '24px' : '28px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {(rule.fieldType === 'blue' || rule.fieldType === 'orange') && (
                                <Tooltip
                                  title={
                                    rule.fieldType === 'orange'
                                      ? "Click to revert the Validation Type color back to blue"
                                      : "Change the Validation Type color to orange to indicate that it is an 'Extracted Transaction Field.'"
                                  }
                                  arrow
                                >
                                  <Typography
                                    onClick={() => {
                                      if (!isRowEditable(rule)) return;
                                      handlefieldTypeChange(index, rule.fieldType === 'orange' ? 'blue' : 'orange');
                                    }}
                                    sx={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      fontWeight: 800,
                                      fontSize: '0.85rem',
                                      color: rule.fieldType === 'orange' ? 'var(--success-main)' : '#9e9e9e',
                                      cursor: isRowEditable(rule) ? 'pointer' : 'help',
                                      lineHeight: 1,
                                      whiteSpace: 'nowrap',
                                      userSelect: 'none',
                                    }}
                                  >
                                    TXN
                                  </Typography>
                                </Tooltip>
                              )}
                            </Box>
                            <Tooltip title="Duplicate this rule">
                              <IconButton
                                color="primary"
                                size="small"
                                onClick={() => onDuplicateValidationRule(index)}
                                sx={{
                                  minWidth: isMobile ? '28px' : '32px',
                                  minHeight: isMobile ? '28px' : '32px',
                                }}
                              >
                                <ContentCopy fontSize={isMobile ? 'small' : 'small'} />
                              </IconButton>
                            </Tooltip>
                            {canDeleteRule(rule) && (
                              <Tooltip title="Remove this rule">
                                <IconButton
                                  color="error"
                                  size="small"
                                  onClick={() => onRemoveValidationRule(index)}
                                  sx={{
                                    minWidth: isMobile ? '28px' : '32px',
                                    minHeight: isMobile ? '28px' : '32px',
                                  }}
                                >
                                  <CloseRounded fontSize={isMobile ? 'small' : 'small'} />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                        </TableCell>
                      )}
                    </TableRow>

                    {/* Expanded row for hideCondition */}
                    {expandedRows.includes(index) && (
                      <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                        <TableCell colSpan={getVisibleColumnsCount()}>
                          <Box sx={{ p: isMobile ? 1 : 2 }}>
                            {(() => {
                              const mappedConditions = getMappedHideConditions(rule.hideCondition);
                              return mappedConditions.length > 0 ? (
                                mappedConditions.map((cond, condIdx) => {
                                  // Create unique select ID for each condition
                                  const selectId = `select-${index}-${condIdx}`;

                                  return (
                                    <Box
                                      key={condIdx}
                                      sx={{
                                        display: 'flex',
                                        gap: isMobile ? 1 : 2,
                                        alignItems: 'flex-start',
                                        mb: isMobile ? 1 : 2,
                                        p: isMobile ? 1 : 2,
                                        backgroundColor: 'white',
                                        borderRadius: 1,
                                        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                                        border: '1px solid #e0e0e0',
                                        flexDirection: isMobile ? 'column' : 'row',
                                      }}
                                    >
                                      {/* Tree indicator */}
                                      <Box
                                        sx={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          fontSize: isMobile ? '1rem' : '1.2rem',
                                          color: '#666',
                                          minWidth: isMobile ? '20px' : '30px',
                                          mt: isMobile ? 0 : 2,
                                        }}
                                      >
                                        └──
                                      </Box>
                                      <Box sx={{ minWidth: isMobile ? 150 : 200, flex: isMobile ? 1 : 'none' }}>
                                        <Select
                                          value={cond.condition || 'isMultipleDataPresent'} // Default to isMultipleDataPresent
                                          onChange={(e) => {
                                            const newHideCondition = [...getMappedHideConditions(rule.hideCondition)];
                                            newHideCondition[condIdx] = {
                                              ...newHideCondition[condIdx],
                                              condition: e.target.value,
                                              fieldName: '', // Reset fieldName when condition changes
                                            };
                                            onValidationRuleChange(index, 'hideCondition', newHideCondition as any);
                                          }}
                                          size="small"
                                          fullWidth
                                          displayEmpty
                                          disabled={true} // Make it disabled/unchangeable
                                          sx={{
                                            '& .MuiInputBase-input': {
                                              color: '#666 !important', // Override disabled text color
                                              fontSize: isMobile ? '0.75rem' : '0.875rem',
                                            },
                                            '& .MuiSelect-select': {
                                              backgroundColor: '#f5f5f5', // Light background to show it's disabled
                                            },
                                          }}
                                        >
                                          <MenuItem value="isCheckBoxTicked" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                            Is Checkbox Ticked
                                          </MenuItem>
                                          <MenuItem value="isMultipleDataPresent" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                            Is Multiple Data Present
                                          </MenuItem>
                                          {/* Removed "None" option */}
                                        </Select>
                                      </Box>

                                      {/* Field Selection */}
                                      <Box sx={{ minWidth: isMobile ? 200 : 250, flexGrow: 1 }}>
                                        {cond.condition === 'isMultipleDataPresent' || !cond.condition ? (
                                          <Select
                                            multiple
                                            open={openSelectIds.has(selectId)}
                                            onOpen={() => handleSelectOpen(selectId)}
                                            onClose={() => handleSelectClose(selectId)}
                                            value={typeof cond.fieldName === 'string' ? cond.fieldName.split('::').filter(Boolean) : []}
                                            onChange={(e) => {
                                              const selectedValues = Array.isArray(e.target.value) ? e.target.value : [];

                                              const newHideCondition = [...getMappedHideConditions(rule.hideCondition)];
                                              newHideCondition[condIdx] = {
                                                ...newHideCondition[condIdx],
                                                fieldName: selectedValues.filter(Boolean).join('::'), // ✅ Filter empty
                                              };

                                              onValidationRuleChange(index, 'hideCondition', newHideCondition as any);
                                            }}
                                            size="small"
                                            fullWidth
                                            displayEmpty
                                            renderValue={(selected) => {
                                              const items = Array.isArray(selected) ? selected.filter(Boolean) : [];

                                              if (items.length === 0) {
                                                return (
                                                  <em
                                                    style={{
                                                      color: '#666',
                                                      fontStyle: 'italic',
                                                      fontSize: isMobile ? '0.75rem' : '0.875rem',
                                                    }}
                                                  >
                                                    Select fields
                                                  </em>
                                                );
                                              }

                                              return items.join(' :: ');
                                            }}
                                            MenuProps={{
                                              disablePortal: true,
                                              disableScrollLock: true,
                                              PaperProps: {
                                                sx: { maxHeight: 300, mt: 0.5 },
                                              },
                                              MenuListProps: {
                                                sx: { py: 0 },
                                                component: React.forwardRef(function CustomMenuList(props, ref) {
                                                  return (
                                                    <div ref={ref as React.Ref<HTMLDivElement>} style={{ outline: 'none' }}>
                                                      {/* Sticky Close Header */}
                                                      <div
                                                        style={{
                                                          position: 'sticky',
                                                          top: 0,
                                                          zIndex: 1000,
                                                          backgroundColor: 'white',
                                                          borderBottom: '1px solid #e0e0e0',
                                                        }}
                                                      >
                                                        <MenuItem
                                                          onClick={() => handleSelectClose(selectId)}
                                                          sx={{
                                                            justifyContent: 'center',
                                                            fontWeight: 600,
                                                            color: 'primary.main',
                                                            py: 1.5,
                                                            fontSize: isMobile ? '0.75rem' : '0.875rem',
                                                            '&:hover': {
                                                              backgroundColor: 'rgba(25, 118, 210, 0.04)',
                                                            },
                                                          }}
                                                        >
                                                          Close & Save
                                                        </MenuItem>
                                                      </div>

                                                      {/* Scrollable Options List */}
                                                      <div style={{ maxHeight: '250px', overflowY: 'auto' }}>{props.children}</div>
                                                    </div>
                                                  );
                                                }),
                                              },
                                            }}
                                          >
                                            <MenuItem value="" disabled sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                              <em>Select fields</em>
                                            </MenuItem>

                                            {getFieldOptions(cond.condition || 'isMultipleDataPresent').map((option: string) => {
                                              const currentValues = typeof cond.fieldName === 'string' ? cond.fieldName.split('::').filter(Boolean) : [];

                                              return (
                                                <MenuItem key={option} value={option} sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                                  <Checkbox checked={currentValues.includes(option)} size="small" />
                                                  <ListItemText primary={option} sx={{ '& .MuiListItemText-primary': { fontSize: isMobile ? '0.75rem' : '0.875rem' } }} />
                                                </MenuItem>
                                              );
                                            })}
                                          </Select>
                                        ) : (
                                          <TextField
                                            fullWidth
                                            size="small"
                                            value={typeof cond.fieldName === 'string' ? cond.fieldName : ''}
                                            onChange={(e) => {
                                              const newHideCondition = [...getMappedHideConditions(rule.hideCondition)];
                                              newHideCondition[condIdx] = {
                                                ...newHideCondition[condIdx],
                                                fieldName: e.target.value,
                                              };
                                              onValidationRuleChange(index, 'hideCondition', newHideCondition as any);
                                            }}
                                            placeholder="Enter field name"
                                            sx={{
                                              '& .MuiInputBase-input': {
                                                fontSize: isMobile ? '0.75rem' : '0.875rem',
                                              },
                                            }}
                                          />
                                        )}
                                      </Box>

                                      {/* Action Buttons */}
                                      <Box sx={{ display: 'flex', gap: isMobile ? 0.5 : 1, flexDirection: isMobile ? 'row' : 'row' }}>
                                        <Tooltip title="Remove this condition">
                                          <IconButton
                                            onClick={() => {
                                              const updatedHideCondition = getMappedHideConditions(rule.hideCondition).filter((_, idx) => idx !== condIdx);
                                              onValidationRuleChange(index, 'hideCondition', updatedHideCondition as any);
                                            }}
                                            sx={{
                                              color: '#d32f2f',
                                              backgroundColor: 'rgba(211, 47, 47, 0.1)',
                                              '&:hover': {
                                                backgroundColor: 'rgba(211, 47, 47, 0.2)',
                                              },
                                              minWidth: isMobile ? '28px' : '32px',
                                              minHeight: isMobile ? '28px' : '32px',
                                            }}
                                            size="small"
                                          >
                                            <RemoveCircleOutlineIcon color="error" fontSize={isMobile ? 'small' : 'small'} />
                                          </IconButton>
                                        </Tooltip>
                                      </Box>
                                    </Box>
                                  );
                                })
                              ) : (
                                <Box
                                  sx={{
                                    p: isMobile ? 2 : 3,
                                    textAlign: 'center',
                                    backgroundColor: 'white',
                                    borderRadius: 1,
                                    border: '2px dashed #e0e0e0',
                                  }}
                                >
                                  <Typography variant="body2" color="textSecondary" sx={{ mb: 2, fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                                    No hide conditions defined
                                  </Typography>
                                  <Button
                                    variant="outlined"
                                    size="small"
                                    startIcon={<AddCircleOutlineIcon />}
                                    onClick={() => {
                                      const newCondition = {
                                        condition: 'isMultipleDataPresent', // Default to isMultipleDataPresent instead of "None"
                                        fieldName: '',
                                      };
                                      const updatedHideCondition = [newCondition];
                                      onValidationRuleChange(index, 'hideCondition', updatedHideCondition as any);
                                    }}
                                    sx={{
                                      textTransform: 'none',
                                      fontSize: isMobile ? '0.75rem' : '0.875rem',
                                    }}
                                  >
                                    Add Hide Condition
                                  </Button>
                                </Box>
                              );
                            })()}
                          </Box>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={getVisibleColumnsCount()} align="center">
                    <Typography variant="body2" color="textSecondary" sx={{ fontSize: isMobile ? '0.75rem' : '0.875rem' }}>
                      No validation rules defined for this page.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </>
  );
};

export default TableView;
