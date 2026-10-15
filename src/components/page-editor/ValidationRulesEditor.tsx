import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Card, CardContent, CardHeader, Checkbox, Collapse, FormControlLabel, IconButton, Menu, MenuItem, Popover, Tooltip, Typography, CircularProgress, Backdrop, Dialog, DialogTitle, DialogContent, DialogActions, List, ListItem, ListItemButton, ListItemText, Divider } from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import { Add, GridView, TableRows, Visibility, ExpandMore, ExpandLess } from '@mui/icons-material';
import UndoIcon from '@mui/icons-material/Undo';
import { FieldZone, PageExtractionMode, ValidationRule } from '../../models/VersionPageModel';
import { useGlobalStore, useTabStore } from '../../store/useStore';
import { useSnackbar } from '../ui/SnackbarProvider';
import ValidationRulesTableView from './ValidationRulesTableView';
import IndeterminateCheckBoxOutlinedIcon from '@mui/icons-material/IndeterminateCheckBoxOutlined';
import ValidationRulesCardView from './ValditionRuleCardView';
import DeleteIcon from '@mui/icons-material/Delete';
import DeleteDialog from '../ui/DeleteDailog';
import { useNavigate } from 'react-router-dom';
import InfoIcon from '@mui/icons-material/Info';
import { copyPdfDocumentVersion } from '../../functions/versionFunctions/copyPdfDocumentVersion';
import { getAllTrxMappings } from '../../functions/trxMappingFunctions/getAllTrxMappings';
import { TransactionField } from '../../models/TransactionFieldModel';
import { SaveJsonAPi } from '../../functions/jsonFunctions/SaveJsonAPi';
import { usePermissions } from '../../hooks/usePermissions';
import { GROUP_COLORS } from '../../constants/groupColors';
import { LocalStorageHelper } from '../../utils/localStorageHelper';

type ValidationRuleFieldNameIssue = 'required' | 'digitsOnly';

function getValidationRuleFieldNameIssue(fieldName: string): ValidationRuleFieldNameIssue | null {
  const t = fieldName.trim();
  if (!t) return 'required';
  if (/^\d+$/.test(t)) return 'digitsOnly';
  return null;
}

function validationRuleFieldNameHelperText(issue: ValidationRuleFieldNameIssue | null, isMobile?: boolean): string {
  if (issue === 'required') return isMobile ? 'Required' : 'Field name is required';
  if (issue === 'digitsOnly') return isMobile ? 'Not numbers only' : 'Field name cannot be numbers only; include letters';
  return '';
}

function validationRuleRowLabel(rule: ValidationRule, index: number): string {
  const t = (rule.fieldName ?? '').trim();
  if (t) return t;
  return `Rule ${index + 1}`;
}

/** Blocking issues aligned with table/card inline validation (field name + validation rule text). */
function collectValidationRulesSaveIssues(rules: ValidationRule[]): string[] {
  const issues: string[] = [];
  rules.forEach((rule, i) => {
    const row = i + 1;
    const label = validationRuleRowLabel(rule, i);
    const nameIssue = getValidationRuleFieldNameIssue(rule.fieldName || '');
    if (nameIssue === 'required') {
      issues.push(`Row ${row} (${label}): field name is required`);
    } else if (nameIssue === 'digitsOnly') {
      issues.push(`Row ${row} (${label}): field name cannot be numbers only; include letters`);
    }
    if (!(rule.validationRule ?? '').trim()) {
      issues.push(`Row ${row} (${label}): validation rule text is required`);
    }
  });
  return issues;
}

const SNACKBAR_SAVE_ISSUES_MAX = 10;

interface ValidationRulesEditorProps {
  validationRules: ValidationRule[];
  setValidationRules: React.Dispatch<React.SetStateAction<ValidationRule[]>>;
  onValidationRuleChange: (index: number, field: keyof ValidationRule, value: string) => void;
  onAddValidationRule: (dataType?: 'string' | 'boolean' | '', fieldType?: string) => void;
  onRemoveValidationRule: (index: number) => void;
  onDuplicateValidationRule: (index: number) => void;
  onBulkUpdateValidationRules?: (rules: ValidationRule[]) => void;
  canEdit: boolean;
  saveRulesNoRefresh?: (successMessage?: string) => Promise<boolean>;
  pageNumber?: number;
  expanded: boolean;
  onReorderValidationRules: (startIndex: number, endIndex: number) => void;
  setExpanded: (value: boolean | ((prev: boolean) => boolean)) => void;
  jsonIsExpanded?: boolean;
  resetUndoRedoRef?: React.MutableRefObject<(() => void) | undefined>;
  setRefreshKey: (value: any) => void;
  handleRemap: () => void;
  isTransactionDocument: boolean;
  lockedRuleIds?: Set<string>;
  // Free-form regions drawn on this page's image (not tied to a specific
  // rule) - carried through so this component's own "Save Rules" path can
  // include them in the save payload alongside `fields`.
  pageZones?: FieldZone[];
  // Page-level extraction mode (crop / full_crop / full) - same reason.
  pageExtractionMode?: PageExtractionMode;
}

const ValidationRulesEditor: React.FC<ValidationRulesEditorProps> = ({ validationRules, setValidationRules, onValidationRuleChange, onAddValidationRule, onRemoveValidationRule, onDuplicateValidationRule, onBulkUpdateValidationRules, onReorderValidationRules, canEdit, saveRulesNoRefresh, pageNumber, expanded: parentExpanded, setExpanded: setParentExpanded, jsonIsExpanded = false, resetUndoRedoRef, setRefreshKey, handleRemap, isTransactionDocument, lockedRuleIds = new Set(), pageZones = [], pageExtractionMode }) => {
  const { showSnackbar } = useSnackbar();
  const [anchorEls, setAnchorEls] = useState<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const { pages, currentPage, versions, currentStateUid } = useTabStore();
  const { validation_Rules } = useGlobalStore();

  const menuTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [copyLoading, setCopyLoading] = useState(false);
  const [groupMode, setGroupMode] = useState(false);
  const [selectedRules, setSelectedRules] = useState<number[]>([]);
  const [groupColorMap, setGroupColorMap] = useState<Record<string, string>>({});
  const { hasPermission, hasAdminAccess } = usePermissions();
  const isAdmin = hasAdminAccess();
  const isTransactionTrainer = hasPermission('isTransactionTrainer');
  // A Transaction Trainer can view every rule but can only change/delete rules they
  // add or duplicate themselves in this session; pre-existing (locked) rules stay read-only.
  const isTaRestricted = isTransactionTrainer && !isAdmin;
  const canDeleteValidationRule = hasPermission('deleteValidationRule') && !isTaRestricted;
  // if this is a transaction document, then the user can see the actions column even if they have the don't have the delete validation rule permission or if only Complaince document they can see the actions only if they have the delete validation rule permission
  const canSeeActions = (isTransactionDocument && (!canDeleteValidationRule || canDeleteValidationRule)) || (!isTransactionDocument && canDeleteValidationRule);
  // Persist active page number for other parts of the UI to consume (e.g. resume state)

  const isRuleLocked = (rule: ValidationRule) => !rule.id || lockedRuleIds.has(rule.id);
  const isRowEditable = (rule: ValidationRule) => canEdit && (!isTaRestricted || !isRuleLocked(rule));
  // A Transaction Trainer can delete a row they just added/duplicated this session (unlocked),
  // regardless of the deleteValidationRule permission; pre-existing rows stay undeletable for them.
  const canDeleteRule = (rule: ValidationRule) => (isTaRestricted ? !isRuleLocked(rule) : canDeleteValidationRule);
  const activePageNumber = pageNumber ?? pages[currentPage]?.pageNumber;
  useEffect(() => {
    if (activePageNumber === undefined || activePageNumber === null) return;
    localStorage.setItem('currentPageNumber', String(activePageNumber));
  }, [activePageNumber]);

  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [visibilityAnchorEl, setVisibilityAnchorEl] = useState<HTMLElement | null>(null);

  const saveRuleIssues = useMemo(() => collectValidationRulesSaveIssues(validationRules), [validationRules]);
  const hasSaveRuleIssues = saveRuleIssues.length > 0;

  // Initialize columnVisibility from localStorage or use defaults
  const getInitialColumnVisibility = () => {
    const defaultVisibility = {
      fieldName: true,
      dataType: true,
      validationType: true,
      validationRule: true,
      fieldData: true,
      field_mapping: true,
      trxFieldMapping: isAdmin || (isTransactionDocument && hasPermission('viewTRXFeildMapping')) ? true : false,
    };

    const savedVisibility = localStorage.getItem('columnVisibility');
    if (savedVisibility) {
      try {
        const parsedVisibility = JSON.parse(savedVisibility);
        return {
          ...defaultVisibility,
          ...parsedVisibility,
        };
      } catch (e) {
        console.error('Failed to parse columnVisibility from localStorage:', e);
      }
    }
    // Default values if nothing in localStorage
    return defaultVisibility;
  };

  const [columnVisibility, setColumnVisibility] = useState(getInitialColumnVisibility());
  const [expandedRows, setExpandedRows] = useState<number[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const navigate = useNavigate();

  // Multiple Page Dependencies Dialog state
  const [multiPageDialogOpen, setMultiPageDialogOpen] = useState(false);
  const [selectedPageForDependency, setSelectedPageForDependency] = useState<number | null>(null);
  const [selectedPageVRs, setSelectedPageVRs] = useState<ValidationRule[]>([]);
  const [selectedDependencyVRsAcrossPages, setSelectedDependencyVRsAcrossPages] = useState<
    Array<{
      pageNumber: number;
      vrIndex: number;
      vr: ValidationRule;
    }>
  >([]);
  const [multiPageDependencySourcePage, setMultiPageDependencySourcePage] = useState<number | null>(null);

  // Multi-Page Group via Set Validation Type Dialog state
  const [multiPageGroupVRDialogOpen, setMultiPageGroupVRDialogOpen] = useState(false);
  const [selectedPageForGroupVR, setSelectedPageForGroupVR] = useState<number | null>(null);
  const [selectedPageVRsForGroup, setSelectedPageVRsForGroup] = useState<ValidationRule[]>([]);
  // Track the source page number (where user initiated the Multi-Page Group)
  const [multiPageGroupSourcePage, setMultiPageGroupSourcePage] = useState<number | null>(null);
  // Track selected VRs across pages
  const [selectedVRsAcrossPages, setSelectedVRsAcrossPages] = useState<
    Array<{
      pageNumber: number;
      vrIndex: number;
      vr: ValidationRule;
      groupId: string;
    }>
  >([]);
  const autoSaveTriggeredRef = useRef(false);
  const lastTokenExpRef = useRef<number | null>(null);

  // Transaction fields state
  const [transactionFields, setTransactionFields] = useState<TransactionField[]>([]);
  const [loadingTrxFields, setLoadingTrxFields] = useState(false);
  const hasFetchedTrxMappings = useRef(false); // prevent duplicate fetches in Strict Mode

  // Undo/Redo system
  const [undoStack, setUndoStack] = useState<ValidationRule[][]>([]);
  const [redoStack, setRedoStack] = useState<ValidationRule[][]>([]);
  const [isUndoRedoAction, setIsUndoRedoAction] = useState(false);

  // Fetch transaction fields on component mount
  useEffect(() => {
    if (hasFetchedTrxMappings.current) return;
    hasFetchedTrxMappings.current = true;

    const fetchTransactionFields = async () => {
      setLoadingTrxFields(true);
      try {
        const response = await getAllTrxMappings();
        if (response?.success) {
          setTransactionFields(response.data.filter((field) => field.isArchive !== true));
        }
      } catch (error) {
        console.error('Error fetching transaction fields:', error);
      } finally {
        setLoadingTrxFields(false);
      }
    };

    fetchTransactionFields();
  }, []);

  useEffect(() => {
    console.log('[Auto-save] Effect running, saveRulesNoRefresh:', typeof saveRulesNoRefresh);
    if (!saveRulesNoRefresh) {
      console.log('[Auto-save] saveRulesNoRefresh is not defined, exiting');
      return;
    }
    console.log('[Auto-save] Setting up auto-save intervals');
    let intervalId: NodeJS.Timeout | undefined;
    let autoSaveIntervalId: NodeJS.Timeout | undefined;

    const getTokenExpirationMs = (token: string): number | null => {
      if (!token) {
        return null;
      }
      try {
        const payload = token.split('.')[1];
        if (!payload) {
          return null;
        }
        const normalizedPayload = payload.replace(/-/g, '+').replace(/_/g, '/');
        const decoded = atob(normalizedPayload);
        const parsed = JSON.parse(decoded) as { exp?: number };
        return parsed?.exp ? parsed.exp * 1000 : null;
      } catch (error) {
        console.error('Failed to parse access token:', error);
        return null;
      }
    };

    const updateAutoSave = async () => {
      const token = LocalStorageHelper.getAccessToken();
      const expirationMs = getTokenExpirationMs(token);

      console.log('[Auto-save Debug] Token expiration:', expirationMs ? new Date(expirationMs).toISOString() : 'null');
      console.log('[Auto-save Debug] Current time:', new Date().toISOString());

      if (!expirationMs) {
        autoSaveTriggeredRef.current = false;
        lastTokenExpRef.current = null;
        if (autoSaveIntervalId) {
          clearInterval(autoSaveIntervalId);
          autoSaveIntervalId = undefined;
        }
        return;
      }

      // Reset auto-save state when token changes
      if (lastTokenExpRef.current !== expirationMs) {
        console.log('[Auto-save Debug] Token changed, resetting auto-save state');
        lastTokenExpRef.current = expirationMs;
        autoSaveTriggeredRef.current = false;
        if (autoSaveIntervalId) {
          clearInterval(autoSaveIntervalId);
          autoSaveIntervalId = undefined;
        }
      }

      const remainingMs = expirationMs - Date.now();
      const remainingMinutes = Math.floor(remainingMs / (60 * 1000));

      console.log('[Auto-save Debug] Remaining time:', remainingMinutes, 'minutes');
      console.log('[Auto-save Debug] Auto-save triggered?', autoSaveTriggeredRef.current);

      // Token has expired - reload page
      if (remainingMs <= 0) {
        if (autoSaveIntervalId) {
          clearInterval(autoSaveIntervalId);
        }
        if (intervalId) {
          clearInterval(intervalId);
        }
        window.location.reload();
        return;
      }

      // Start auto-save loop when within 10 minutes of expiry
      if (remainingMs <= 11 * 60 * 1000 && !autoSaveTriggeredRef.current) {
        autoSaveTriggeredRef.current = true;

        // Skip initial save - only start the interval
        // This prevents "Auto saving is completed" when you just land on the page
        console.log('[Auto-save] Started 1-minute auto-save interval');

        // Start 1-minute auto-save loop
        autoSaveIntervalId = setInterval(async () => {
          console.log('[Auto-save] Interval fired, checking for changes...');
          const currentToken = LocalStorageHelper.getAccessToken();
          const currentExpMs = getTokenExpirationMs(currentToken);
          if (!currentExpMs) {
            console.log('[Auto-save] No token found in interval');
            return;
          }
          const currentRemaining = currentExpMs - Date.now();

          // Check if expired
          if (currentRemaining <= 0) {
            console.log('[Auto-save] Token expired, reloading page...');
            if (autoSaveIntervalId) {
              clearInterval(autoSaveIntervalId);
            }
            if (intervalId) {
              clearInterval(intervalId);
            }
            window.location.reload();
            return;
          }

          // Save every minute (saveRulesNoRefresh will skip if no changes)
          console.log('[Auto-save] Attempting to save...');
          const intervalSaved = await saveRulesNoRefresh('Auto saving is completed');
          if (intervalSaved) {
            console.log('[Auto-save] Interval save completed successfully');
          } else {
            console.log('[Auto-save] Save skipped (no changes or already saving)');
          }
        }, 60 * 1000); // 1 minute

        console.log('[Auto-save] Interval ID:', autoSaveIntervalId);
      }
    };

    updateAutoSave();
    intervalId = setInterval(updateAutoSave, 10000); // Check every 10 seconds

    return () => {
      console.log('[Auto-save] Cleanup: clearing intervals and resetting trigger ref');
      if (intervalId) {
        clearInterval(intervalId);
      }
      if (autoSaveIntervalId) {
        clearInterval(autoSaveIntervalId);
      }
      // Reset the trigger so the interval can be recreated if the effect re-runs
      autoSaveTriggeredRef.current = false;
    };
  }, [saveRulesNoRefresh]);

  // Color mappings for validation types
  const validationTypeColors = {
    Mandatory: 'green', // green
    Optional: 'blue', // blue
    Conditional: 'red', // Red
    Special: 'purple', // Purple
    'Transaction Extraction': 'orange', // Orange
  };
  // Reverse mapping from colors to types
  const colorToValidationType = {
    red: 'Conditional',
    blue: 'Optional',
    green: 'Mandatory',
    purple: 'Special',
    orange: 'Transaction Extraction',
  };
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const handleMenuOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEls(event.currentTarget);
  };
  const handleToggleExpand = (index: number) => {
    setExpandedRows((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]));
  };
  const handleMenuClose = () => {
    setAnchorEls(null);
  };
  const handleColorSelect = (color: 'red' | 'blue' | 'green' | 'purple' | 'orange') => {
    const updatedRules = validationRules.map((rule, idx) => {
      if (!selectedRules.includes(idx)) return rule;
      if (color === 'green') return { ...rule, fieldType: 'Mandatory', color: 'green' }; // Only change color
      if (color === 'red') return { ...rule, fieldType: 'Conditional', validationRule: 'This field must contain a value', color: 'red' };
      if (color === 'orange') return { ...rule, fieldType: 'Transaction Extraction', validationRule: 'Compliance Extraction Flag', color: 'orange' };
      return { ...rule, fieldType: 'Optional', validationRule: 'Optional for review', color: 'blue' };
    });
    if (typeof onBulkUpdateValidationRules === 'function') {
      onBulkUpdateValidationRules(updatedRules);
    }
    setAnchorEls(null);
    setSelectedRules([]);
    setGroupMode(false);
  };
  const handleDeleteSelectedRules = () => {
    if (!canDeleteValidationRule) {
      showSnackbar('You do not have permission to delete validation rules.', 'warning');
      return;
    }
    // Save the current state before making changes
    const currentState = JSON.parse(JSON.stringify(validationRules));
    setUndoStack((prev) => [...prev, currentState]);

    // Create and apply the updated rules
    const updatedRules = validationRules.filter((_, idx) => !selectedRules.includes(idx));
    if (onBulkUpdateValidationRules && typeof onBulkUpdateValidationRules === 'function') {
      onBulkUpdateValidationRules(updatedRules);
    }

    // Clear the redo stack since we're making a new change
    setRedoStack([]);

    setAnchorEls(null);
    setSelectedRules([]);
    setGroupMode(false);
  };
  // Helper function to determine if requirement field contains a color or text
  const isColorFormat = (fieldType: string) => {
    return fieldType && ['blue', 'green', 'red', 'purple', 'orange'].includes(fieldType);
  };
  // Modified function to handle requirement change - always sends color to API
  const handleRequirementChange = (index: number, value: string) => {
    // Only allow "red", "blue", "green", "purple", or "orange"
    if (['red', 'blue', 'green', 'purple', 'orange'].includes(value)) {
      onValidationRuleChange(index, 'fieldType', value);
    } else {
      // fallback to "red" if value is not valid
      onValidationRuleChange(index, 'fieldType', 'red');
    }
  };

  // Handler for transaction field mapping changes
  const handleTransactionFieldChange = (index: number, selectedField: TransactionField | null) => {
    // Update both fields in a single operation to avoid race condition
    const currentRule = validationRules[index];
    const updatedRule = {
      ...currentRule,
      trxFieldName: selectedField ? selectedField.fieldName : '',
      trxFieldCode: selectedField ? selectedField.fieldCode || selectedField.uId || '' : '',
    };

    // Use a single state update instead of multiple separate calls
    const updatedRules = [...validationRules];
    updatedRules[index] = updatedRule;
    setValidationRules(updatedRules);
  };
  useEffect(() => {
    // Auto-convert text-based requirements to colors once per change.
    const convertedRules = validationRules.map((rule) => {
      if (rule.fieldType && !isColorFormat(rule.fieldType)) {
        const colorValue = validationTypeColors[rule.fieldType as keyof typeof validationTypeColors];
        if (colorValue && colorValue !== rule.fieldType) {
          return { ...rule, fieldType: colorValue } as ValidationRule;
        }
      }
      return rule;
    });
    const hasChanges = convertedRules.some((rule, index) => rule.fieldType !== validationRules[index].fieldType);
    if (hasChanges) {
      setValidationRules(convertedRules);
    }
  }, [validationRules, setValidationRules]);
  const allSelectedHaveSameId = selectedRules.length > 0 && selectedRules.map((idx) => validationRules[idx]?.groupId).every((groupId, _, arr) => groupId && groupId === arr[0]);
  // Modified function to get color from requirement (handles both formats)
  const getRequirementColor = (fieldType: string) => {
    if (isColorFormat(fieldType)) {
      return fieldType; // Already a color
    }
    // If it's text, convert to color
    return validationTypeColors[fieldType as keyof typeof validationTypeColors];
  };
  // Modified function to get text from requirement (handles both formats)
  const getRequirementText = (fieldType: string) => {
    if (isColorFormat(fieldType)) {
      return colorToValidationType[fieldType as keyof typeof colorToValidationType];
    }
    return fieldType; // Already text
  };
  const requirementDisplayColors: Record<string, string> = {
    red: 'var(--error-main)',
    blue: 'var(--primary-dark)',
    green: 'var(--success-main)',
    purple: 'purple',
    orange: 'var(--orange-main)',
  };
  // Get tooltip text based on requirement
  const getRequirementTooltip = (requirement: string) => {
    const text = getRequirementText(requirement);
    switch (text) {
      case 'Mandatory':
        return 'Requires validation';
      case 'Optional':
        return 'Only needs to be extracted';
      case 'Conditional':
        return 'Must be present in the source document';
      case 'Special':
        return 'Special/Custom requirement';
      case 'Transaction Extraction':
        return 'Compliance Extraction Flag';
      default:
        return 'Unknown requirement type';
    }
  };

  // Undo/Redo functions
  const saveState = (rules: ValidationRule[]) => {
    if (isUndoRedoAction) return; // Don't save state during undo/redo operations

    const currentState = JSON.parse(JSON.stringify(rules)); // Deep clone

    // Only save if this state is different from the last saved state
    setUndoStack((prev) => {
      if (prev.length > 0) {
        const lastState = prev[prev.length - 1];
        // Only save if the state is actually different
        if (JSON.stringify(lastState) === JSON.stringify(currentState)) {
          return prev; // Don't save duplicate states
        }
      }
      return [...prev, currentState];
    });

    setRedoStack([]); // Clear redo stack when new changes are made
  };

  const undo = () => {
    if (undoStack.length <= 1) {
      showSnackbar('Nothing to undo', 'warning');
      return;
    }

    setIsUndoRedoAction(true);

    // Get the state to restore (second to last in undo stack)
    const stateToRestore = undoStack[undoStack.length - 2];

    // Get current state to push to redo stack
    const currentState = JSON.parse(JSON.stringify(validationRules));

    // Push current state to redo stack
    setRedoStack((prev) => [...prev, currentState]);

    // Restore the previous state
    setValidationRules(stateToRestore);

    // Remove the last two states from undo stack (current and the one we're going back to)
    setUndoStack((prev) => prev.slice(0, -2));

    setIsUndoRedoAction(false);

    showSnackbar('Undo completed', 'info');
  };

  const redo = () => {
    if (redoStack.length === 0) {
      showSnackbar('Nothing to redo', 'warning');
      return;
    }

    setIsUndoRedoAction(true);

    // Get the state to restore (last in redo stack)
    const stateToRestore = redoStack[redoStack.length - 1];

    // Get current state to push to undo stack
    const currentState = JSON.parse(JSON.stringify(validationRules));

    // Push current state to undo stack
    setUndoStack((prev) => [...prev, currentState]);

    // Restore the state from redo stack
    setValidationRules(stateToRestore);

    // Remove the state we just used from redo stack
    setRedoStack((prev) => prev.slice(0, -1));

    setIsUndoRedoAction(false);

    showSnackbar('Redo completed', 'info');
  };

  const resetUndoRedo = () => {
    setUndoStack([]);
    setRedoStack([]);
    setIsUndoRedoAction(false);
  };

  // Set the ref function to expose reset to parent
  useEffect(() => {
    if (resetUndoRedoRef) {
      resetUndoRedoRef.current = () => {
        // Clear undo/redo stacks
        setUndoStack([]);
        setRedoStack([]);
        setIsUndoRedoAction(false);

        // Save initial state for current page (same as save rules pattern)
        if (validationRules.length > 0) {
          const initialState = JSON.parse(JSON.stringify(validationRules));
          setUndoStack([initialState]);
        }
      };
    }
  }, [validationRules, resetUndoRedoRef]);

  const handleCreateCopy = async () => {
    const response = await copyPdfDocumentVersion(pages[currentPage].pdfDocumentUId, currentStateUid || '');
    if (response) {
      setDeleteDialogOpen(false);
      setCopyLoading(true);

      // Show spinner with background blur for 5 seconds before navigating
      setTimeout(() => {
        setCopyLoading(false);
        // Navigate after spinner is hidden
        navigate(`/documents/${pages[currentPage].pdfDocumentTypeUid}/${currentStateUid}`);
      }, 5000);
    } else {
      setDeleteDialogOpen(false);
    }
  };

  // Debounced save state to prevent too many undo states during rapid changes
  const debouncedSaveState = useRef<NodeJS.Timeout | null>(null);

  const saveStateDebounced = (rules: ValidationRule[]) => {
    if (isUndoRedoAction) return;

    if (debouncedSaveState.current) {
      clearTimeout(debouncedSaveState.current);
    }

    debouncedSaveState.current = setTimeout(() => {
      saveState(rules);
    }, 300); // 300ms delay
  };

  // Handle navigation away - reset undo/redo stacks
  const handleNavigationAway = () => {
    resetUndoRedo();
    if (debouncedSaveState.current) {
      clearTimeout(debouncedSaveState.current);
    }
  };

  // Call handleNavigationAway when component unmounts
  useEffect(() => {
    return () => {
      handleNavigationAway();
    };
  }, []);

  const removeGroupColorInPlace = (rules: any[]) => {
    rules.forEach((rule) => {
      if (rule && typeof rule === 'object') {
        delete rule.groupColor;
        Object.values(rule).forEach((val) => {
          if (Array.isArray(val)) removeGroupColorInPlace(val);
        });
      }
    });
  };

  useEffect(() => {
    removeGroupColorInPlace(validationRules);
  }, [validationRules]);

  // Save state for undo/redo whenever validationRules change
  useEffect(() => {
    if (validationRules.length > 0 && !isUndoRedoAction) {
      saveStateDebounced(validationRules);
    }
  }, [validationRules]);

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((event.ctrlKey || event.metaKey) && event.key === 'y') {
        event.preventDefault();
        redo();
      } else if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'Z') {
        event.preventDefault();
        redo();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [undoStack, redoStack, validationRules]);

  // Initialize undo stack with initial state and cleanup on unmount
  useEffect(() => {
    // Save initial state if we have validation rules and no undo stack
    if (validationRules.length > 0 && undoStack.length === 0) {
      const initialState = JSON.parse(JSON.stringify(validationRules));
      setUndoStack([initialState]);
    }

    // Cleanup function to reset undo/redo when component unmounts
    return () => {
      resetUndoRedo();
      if (debouncedSaveState.current) {
        clearTimeout(debouncedSaveState.current);
      }
    };
  }, []);

  // Reset undo/redo when navigating away or when saveRules is called
  useEffect(() => {
    const handleBeforeUnload = () => {
      resetUndoRedo();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    setGroupColorMap((prev) => {
      const newMap = { ...prev };
      validationRules.forEach((rule) => {
        if (rule.groupId && !newMap[rule.groupId]) {
          const colorIdx = Object.keys(newMap).length % GROUP_COLORS.length;
          newMap[rule.groupId] = GROUP_COLORS[colorIdx];
        }
      });
      return newMap;
    });
  }, [validationRules]);
  const handleOpen = () => {
    if (menuTimeoutRef.current) clearTimeout(menuTimeoutRef.current);
    if (buttonRef.current) {
      setAnchorEl(buttonRef.current);
    }
  };
  const handleClose = () => {
    menuTimeoutRef.current = setTimeout(() => setAnchorEl(null), 300);
  };
  const toSnakeCase = (str: string) => {
    const words = str.trim().split(/\s+/);
    if (words.length === 0) return '';
    const firstWord = words[0].toLowerCase();
    const restWords = words.slice(1).map((word) => word);
    return [firstWord, ...restWords].join('_');
  };

  const handleSaveRules = async (overrideRules?: ValidationRule[], multiPageGroupVRs?: typeof selectedVRsAcrossPages) => {
    const version = versions.find((version) => version.uId === pages[currentPage]?.pdfDocumentUId);
    if (version) {
      if (version?.status === 'Publish-To-Production') {
        setDeleteDialogOpen(true);
        return;
      }
    }

    const rulesToSave = overrideRules ?? validationRules;
    const saveIssues = collectValidationRulesSaveIssues(rulesToSave);
    if (saveIssues.length > 0) {
      const shown = saveIssues.slice(0, SNACKBAR_SAVE_ISSUES_MAX);
      const more = saveIssues.length - shown.length;
      const detail = shown.join(' · ');
      showSnackbar(more > 0 ? `Please fix these issues before saving: ${detail} (+${more} more)` : `Please fix these issues before saving: ${detail}`, 'error');
      return;
    }

    // A drawn region only takes effect with "Crop only"/"Full + crop" (see
    // PageExtractionModeTabs) - without one of those, the backend silently
    // ignores every region on this page. Block the save instead of letting
    // that go unnoticed.
    if (pageZones.length > 0 && pageExtractionMode !== 'crop' && pageExtractionMode !== 'full_crop') {
      showSnackbar('Select "Crop only" or "Full + crop" for the drawn region(s) before saving.', 'error');
      return;
    }

    setSaveLoading(true);

    // Get current page number
    const currentPageNumber = pageNumber ?? pages[currentPage]?.pageNumber;
    const currentPageData = pages[currentPage];

    // Use multiPageGroupVRs if provided (for multi-page group save), otherwise use state
    const vrsAcrossPages = multiPageGroupVRs ?? selectedVRsAcrossPages;

    // Prepare current page rules locally first
    const currentPageRulesWithFieldData = rulesToSave.map((rule) => ({
      ...rule,
      fieldData: rule.fieldData || toSnakeCase(rule.fieldName || ''),
    }));

    // Get all unique groupIds from current page rules
    const groupIdsInCurrentPage = new Set(rulesToSave.filter((rule) => rule.groupId).map((rule) => rule.groupId!));

    // Also get groupIds from vrsAcrossPages (for newly created multi-page groups)
    vrsAcrossPages.forEach((item) => {
      if (item.groupId) {
        groupIdsInCurrentPage.add(item.groupId);
      }
    });

    // Prepare all pages to save locally (including current page)
    const pagesToSave = new Map<
      number,
      {
        page: (typeof pages)[0];
        groupIds: string[];
        preparedRules: ValidationRule[];
      }
    >();

    // Add current page to the save list
    pagesToSave.set(currentPageNumber, {
      page: currentPageData,
      groupIds: Array.from(groupIdsInCurrentPage),
      preparedRules: currentPageRulesWithFieldData,
    });

    // Prepare other pages that need to be saved
    if (groupIdsInCurrentPage.size > 0) {
      // For each groupId, find pages that should have this group
      for (const groupId of groupIdsInCurrentPage) {
        // Get current page rules with this groupId
        const currentPageRulesForGroup = validationRules.filter((rule) => rule.groupId === groupId);

        // Also check vrsAcrossPages for this groupId
        const selectedVRsForGroup = vrsAcrossPages.filter((item) => item.groupId === groupId);

        if (currentPageRulesForGroup.length === 0 && selectedVRsForGroup.length === 0) continue;

        // Find pages from vrsAcrossPages that should have this group
        selectedVRsForGroup.forEach((item) => {
          if (item.pageNumber !== currentPageNumber) {
            const targetPage = pages.find((page) => page.pageNumber === item.pageNumber);
            if (targetPage) {
              if (!pagesToSave.has(targetPage.pageNumber)) {
                pagesToSave.set(targetPage.pageNumber, {
                  page: targetPage,
                  groupIds: [],
                  preparedRules: [],
                });
              }
              if (!pagesToSave.get(targetPage.pageNumber)!.groupIds.includes(groupId)) {
                pagesToSave.get(targetPage.pageNumber)!.groupIds.push(groupId);
              }
            }
          }
        });

        // Also find pages that already have rules with this groupId (excluding current page)
        pages.forEach((page) => {
          if (page.pageNumber !== currentPageNumber) {
            const hasGroupId = page.modifiedJsonBody?.fields?.some((rule) => rule.groupId === groupId);
            if (hasGroupId) {
              if (!pagesToSave.has(page.pageNumber)) {
                pagesToSave.set(page.pageNumber, {
                  page,
                  groupIds: [],
                  preparedRules: [],
                });
              }
              if (!pagesToSave.get(page.pageNumber)!.groupIds.includes(groupId)) {
                pagesToSave.get(page.pageNumber)!.groupIds.push(groupId);
              }
            }
          }
        });
      }

      // Prepare rules for each page locally (before making any API calls)
      for (const [pageNum, pageData] of pagesToSave.entries()) {
        if (pageNum === currentPageNumber) {
          // Current page is already prepared
          continue;
        }

        const { page, groupIds } = pageData;
        // Get existing rules from target page
        const existingRules: ValidationRule[] = page.modifiedJsonBody?.fields || [];

        // For each groupId, update the rules in the target page
        let updatedRules = [...existingRules];

        for (const groupId of groupIds) {
          // Get rules from vrsAcrossPages for this page and groupId
          const selectedVRsForThisPageAndGroup = vrsAcrossPages.filter((item) => item.pageNumber === page.pageNumber && item.groupId === groupId);

          if (selectedVRsForThisPageAndGroup.length > 0) {
            // Update existing rules in target page with groupId (by matching rule id or fieldName)
            updatedRules = updatedRules.map((rule) => {
              const matchingSelectedVR = selectedVRsForThisPageAndGroup.find((item) => item.vr.id === rule.id || (item.vr.fieldName === rule.fieldName && item.vr.dataType === rule.dataType));

              if (matchingSelectedVR) {
                // Update this rule with groupId and group-specific settings
                return {
                  ...rule,
                  groupId: groupId,
                  validationRule: 'Validate_One_In_Box',
                  fieldType: 'red',
                  fieldData: rule.fieldData || toSnakeCase(rule.fieldName || ''),
                };
              }
              return rule;
            });
          }
        }

        // Ensure all rules have fieldData before saving
        const finalRules = updatedRules.map((rule) => ({
          ...rule,
          fieldData: rule.fieldData || toSnakeCase(rule.fieldName || ''),
        }));

        // Store prepared rules locally
        pageData.preparedRules = finalRules;
      }
    }

    // Now save all pages in a single batch using Promise.all (one API call per page)
    const savePromises = Array.from(pagesToSave.values()).map(async ({ page, preparedRules }) => {
      try {
        // coordinatesJson/extractionMode are separate top-level page fields, not
        // nested in vRJson, and page-scoped rather than rule-scoped - only
        // the CURRENT page's live in-memory values apply here; every other
        // page being saved (multi-page groups/dependencies) passes its own
        // already-stored coordinatesJson/extractionMode straight through, untouched.
        const coordinatesJsonForPage = page.pageNumber === currentPageNumber ? pageZones : page.coordinatesJson;
        const modeForPage = page.pageNumber === currentPageNumber ? pageExtractionMode : page.extractionMode;
        // Save to page (one API call per page)
        const res = await SaveJsonAPi(page.uId, page.stateUId, page.pdfDocumentUId, undefined, JSON.stringify({ fields: preparedRules }), undefined, coordinatesJsonForPage, modeForPage);

        if (res) {
          if (page.pageNumber === currentPageNumber) {
            showSnackbar('Validation rules saved successfully', 'success');
          } else {
            showSnackbar('Validation rules saved successfully', 'success');
          }
        }
        return res;
      } catch (error) {
        console.error(`Error saving to Page ${page.pageNumber}:`, error);
        showSnackbar(`Failed to save to Page ${page.pageNumber}`, 'error');
        throw error;
      }
    });

    // Wait for all pages to be saved in parallel
    await Promise.all(savePromises);

    setSaveLoading(false);

    // Re-fetch pages only once the save has actually landed, and give the
    // backend a moment before doing so - reading back immediately risked
    // getting the pre-save data and remapping over the just-saved changes.
    setTimeout(() => {
      setRefreshKey((k: any) => k + 1);
      handleRemap();
    }, 1000);
  };
  const handleMenuItemClick = (dataType?: 'string' | 'boolean', fieldType?: string) => {
    onAddValidationRule(dataType || '', fieldType || '');
    setAnchorEl(null);
  };
  const handleDragStart = (index: number) => {
    const row = validationRules[index];
    const dataTransfer = new DataTransfer();
    dataTransfer.effectAllowed = 'move';
    dataTransfer.setData('text', JSON.stringify(row));
    setDraggedIndex(index);
  };
  const handleDragOver = (e: React.DragEvent<HTMLElement>, index: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== index) {
      onReorderValidationRules(draggedIndex, index);
      setDraggedIndex(index);
    }
  };
  const handleDrop = () => setDraggedIndex(null);
  const handleToggleColumnVisibility = (column: keyof typeof columnVisibility) => {
    const newColumnVisibility = {
      ...columnVisibility,
      [column]: !columnVisibility[column],
    };
    setColumnVisibility(newColumnVisibility);
    localStorage.setItem('columnVisibility', JSON.stringify(newColumnVisibility));
  };
  const handleVisibilityMenuOpen = (event: React.MouseEvent<HTMLButtonElement>) => setVisibilityAnchorEl(event.currentTarget);
  const handleVisibilityMenuClose = () => setVisibilityAnchorEl(null);
  const handleToggle = () => {
    if (setParentExpanded) setParentExpanded((prev: boolean) => !prev);
    else setExpanded((prev) => !prev);
  };
  const getVisibleColumnsCount = () => Object.values(columnVisibility).filter(Boolean).length + (canEdit ? 1 : 0);
  const getContainerHeight = () => (jsonIsExpanded ? '30vh' : expanded ? '82vh' : '35vh');

  const mapHideConditionFromBackend = (backendCondition: any) => {
    if (!backendCondition) return null;

    return {
      ...backendCondition,
      condition: backendCondition.condition || 'None',
      fieldName: backendCondition.fieldName || '', // Keep fieldName as string, don't convert to array
    };
  };
  const getMappedHideConditions = (hideConditions: any) => {
    if (!hideConditions || !Array.isArray(hideConditions)) return [];
    return hideConditions.map((condition) => mapHideConditionFromBackend(condition)).filter(Boolean);
  };

  const renderTableView = () => <ValidationRulesTableView validationRules={validationRules} canEdit={canEdit} isRowEditable={isRowEditable} canDeleteValidationRule={canDeleteValidationRule} canDeleteRule={canDeleteRule} isTransactionDocument={isTransactionDocument && hasPermission('viewTRXFeildMapping')} columnVisibility={columnVisibility} expandedRows={expandedRows} selectedRules={selectedRules} groupMode={groupMode} draggedIndex={draggedIndex} groupColorMap={groupColorMap} containerHeight={getContainerHeight()} validation_Rules={validation_Rules} onValidationRuleChange={onValidationRuleChange} onRemoveValidationRule={onRemoveValidationRule} onDuplicateValidationRule={onDuplicateValidationRule} onToggleExpand={handleToggleExpand} onDragStart={handleDragStart} onDragOver={handleDragOver} onDrop={handleDrop} onSelectedRulesChange={setSelectedRules} getVisibleColumnsCount={getVisibleColumnsCount} getMappedHideConditions={getMappedHideConditions} fieldTypeDisplayColors={requirementDisplayColors} handlefieldTypeChange={handleRequirementChange} getfieldTypeText={getRequirementText} getfieldTypeTooltip={getRequirementTooltip} transactionFields={transactionFields} loadingTrxFields={loadingTrxFields} onTransactionFieldChange={handleTransactionFieldChange} getValidationRuleFieldNameIssue={getValidationRuleFieldNameIssue} validationRuleFieldNameHelperText={validationRuleFieldNameHelperText} />;

  const renderCardView = () => <ValidationRulesCardView validationRules={validationRules} canEdit={canEdit} isRowEditable={isRowEditable} canDeleteValidationRule={canDeleteValidationRule} canDeleteRule={canDeleteRule} columnVisibility={columnVisibility} groupColorMap={groupColorMap} containerHeight={getContainerHeight()} validation_Rules={validation_Rules} onValidationRuleChange={onValidationRuleChange} onRemoveValidationRule={onRemoveValidationRule} onDragStart={handleDragStart} onDragOver={handleDragOver} onDrop={handleDrop} handleRequirementChange={handleRequirementChange} getRequirementColor={getRequirementColor} getRequirementTooltip={getRequirementTooltip} transactionFields={transactionFields} loadingTrxFields={loadingTrxFields} onTransactionFieldChange={handleTransactionFieldChange} getValidationRuleFieldNameIssue={getValidationRuleFieldNameIssue} validationRuleFieldNameHelperText={validationRuleFieldNameHelperText} />;

  return (
    <Card sx={{ height: '100%', overflow: 'auto' }}>
      <CardHeader
        title={
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              width: '100%',
            }}
            onClick={() => setParentExpanded((prev) => !prev)}
          >
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              Validation Rules
            </Typography>
          </Box>
        }
        action={
          <Box display="flex" flexDirection="row" gap={2} alignItems="center">
            {parentExpanded && (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Tooltip title="Toggle view mode">
                    <IconButton onClick={() => setViewMode(viewMode === 'table' ? 'card' : 'table')} size="small">
                      {viewMode === 'table' ? <GridView /> : <TableRows />}
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Customize columns">
                    <IconButton onClick={handleVisibilityMenuOpen} size="small">
                      <Visibility />
                    </IconButton>
                  </Tooltip>
                </Box>
                <Tooltip
                  title={
                    hasSaveRuleIssues ? (
                      <Box component="div" sx={{ maxHeight: 280, overflow: 'auto', backgroundColor: 'white', color: 'red', p: 1 }}>
                        <Typography variant="caption" component="div" sx={{ fontWeight: 600, mb: 0.5, display: 'block', color: 'red' }}>
                          Issues — fix before saving
                        </Typography>
                        {saveRuleIssues.map((msg, idx) => (
                          <Typography key={idx} variant="caption" component="div" sx={{ whiteSpace: 'normal', display: 'block', mb: 0.25, color: 'red' }}>
                            {msg}
                          </Typography>
                        ))}
                      </Box>
                    ) : (
                      'Save validation rules'
                    )
                  }
                  slotProps={{ popper: { sx: { maxWidth: 420 } } }}
                >
                  <span style={{ display: 'inline-flex' }}>
                    <Button variant="contained" size="small" onClick={() => handleSaveRules()} disabled={saveLoading || versions.find((version) => version.uId === pages[currentPage]?.pdfDocumentUId)?.status === 'Publish-To-Production' || versions.find((version) => version.uId === pages[currentPage]?.pdfDocumentUId)?.status === 'Inactive'} startIcon={saveLoading ? <CircularProgress size={24} color="inherit" /> : null}>
                      {saveLoading ? 'Saving...' : versions.find((version) => version.uId === pages[currentPage]?.pdfDocumentUId)?.status === 'Publish-To-Production' ? 'Save Rules (Published)' : 'Save Rules'}
                    </Button>
                  </span>
                </Tooltip>
                {versions.find((version) => version.uId === pages[currentPage]?.pdfDocumentUId)?.status === 'Publish-To-Production' && (
                  <Tooltip title="Document is published - click for more info">
                    <IconButton onClick={() => setDeleteDialogOpen(true)} size="small" sx={{ ml: 1 }}>
                      <InfoIcon color="info" />
                    </IconButton>
                  </Tooltip>
                )}
                {groupMode && (
                  <Tooltip title="UnSelect">
                    <IconButton
                      onClick={() => {
                        setSelectedRules([]);
                        setGroupMode(false);
                      }}
                      size="small"
                    >
                      <IndeterminateCheckBoxOutlinedIcon color="error" />
                    </IconButton>
                  </Tooltip>
                )}
                {groupMode && canDeleteValidationRule && (
                  <Button variant="contained" endIcon={<ArrowDropDownIcon />} onClick={handleMenuOpen} disabled={selectedRules.length === 0}>
                    Set ValidationType
                  </Button>
                )}
                <Menu
                  anchorEl={anchorEls}
                  open={Boolean(anchorEls) && anchorEls !== null}
                  onClose={handleMenuClose}
                  disablePortal={false}
                  disableScrollLock={true}
                  onScroll={handleMenuClose}
                  slotProps={{
                    paper: {
                      sx: {
                        maxHeight: '400px',
                        minWidth: '200px',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                      },
                    },
                  }}
                >
                  <MenuItem
                    onClick={() => {
                      // Add Checkbox Field logic (ascending order only)
                      if (selectedRules.length === 0) return;
                      const sortedSelected = [...selectedRules].sort((a, b) => a - b);
                      const firstIdx = sortedSelected[0];
                      if (selectedRules[0] !== firstIdx) {
                        showSnackbar('Please start your selection from the top-most rule or drag it to the top.', 'warning');
                        setAnchorEls(null);
                        setSelectedRules([]);
                        setGroupMode(false);
                        return;
                      }
                      const firstFieldName = validationRules[firstIdx]?.fieldName || '';
                      const firstFeildindex = validationRules.findIndex((rule) => rule.fieldName === firstFieldName);
                      const firstFieldId = validationRules[firstIdx]?.id || '';
                      const updatedRules = validationRules.map((rule, idx) => {
                        if (sortedSelected.includes(idx)) {
                          if (idx === firstIdx && firstFeildindex !== -1) {
                            // Mark as checkbox field (set data_type to 'boolean')
                            return {
                              ...rule,
                              dataType: 'boolean' as 'boolean',
                            };
                          } else if (idx > firstIdx) {
                            // Add or update hide condition
                            const existingHideCondition = rule.hideCondition || [];
                            const newHideCondition = {
                              condition: 'isCheckBoxTicked',
                              fieldName: firstFieldName,
                              fieldId: firstFieldId,
                            };
                            const updatedHideCondition = [...existingHideCondition, newHideCondition];
                            return {
                              ...rule,
                              hideCondition: updatedHideCondition,
                            };
                          }
                        }
                        return rule;
                      });
                      if (typeof onBulkUpdateValidationRules === 'function') {
                        onBulkUpdateValidationRules(updatedRules as ValidationRule[]);
                      }
                      setAnchorEls(null);
                      setSelectedRules([]);
                      setGroupMode(false);
                    }}
                    sx={{ color: 'black', fontWeight: 600 }}
                  >
                    Dependencies
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      if (selectedRules.length === 0) {
                        showSnackbar('Please select at least one validation rule first', 'warning');
                        setAnchorEls(null);
                        return;
                      }
                      const currentPageNumber = pageNumber ?? pages[currentPage]?.pageNumber;
                      setMultiPageDependencySourcePage(currentPageNumber);
                      setSelectedDependencyVRsAcrossPages([]);
                      setMultiPageDialogOpen(true);
                      setAnchorEls(null);
                    }}
                    sx={{ color: 'black', fontWeight: 600 }}
                  >
                    Multiple Page Dependencies
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      if (selectedRules.length === 0) {
                        showSnackbar('Please select at least one validation rule first', 'warning');
                        setAnchorEls(null);
                        return;
                      }
                      // Get and store current page number (source page)
                      const currentPageNumber = pageNumber ?? pages[currentPage]?.pageNumber;

                      console.log('Multi-Page Group clicked');
                      console.log('Current page number:', currentPageNumber);
                      console.log('Selected rules:', selectedRules);

                      // Store the source page number - this is the page we want to EXCLUDE from the list
                      setMultiPageGroupSourcePage(currentPageNumber);

                      // Initialize with current page selected rules
                      const initialSelectedVRs = selectedRules.map((idx) => ({
                        pageNumber: currentPageNumber,
                        vrIndex: idx,
                        vr: validationRules[idx],
                        groupId: '', // Will be set when confirming
                      }));

                      console.log('Initial selected VRs:', initialSelectedVRs);

                      setSelectedVRsAcrossPages(initialSelectedVRs);
                      setMultiPageGroupVRDialogOpen(true);
                      setAnchorEls(null);
                    }}
                    sx={{ color: 'black', fontWeight: 600 }}
                  >
                    Multi-Page Group
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      const updatedRules = validationRules.map((rule, idx) => (selectedRules.includes(idx) ? { ...rule, hideCondition: [] } : rule));
                      if (typeof onBulkUpdateValidationRules === 'function') {
                        onBulkUpdateValidationRules(updatedRules);
                      }
                      setSelectedRules([]);
                      setGroupMode(false);
                      setAnchorEls(null);
                    }}
                    sx={{ color: '#414A4C', fontWeight: 800 }}
                  >
                    Remove Dependencies
                  </MenuItem>
                  <MenuItem onClick={() => handleColorSelect('green')} sx={{ color: 'green', fontWeight: 600 }}>
                    Green (Mandatory)
                  </MenuItem>
                  <MenuItem onClick={() => handleColorSelect('red')} sx={{ color: 'red', fontWeight: 600 }}>
                    Red (Conditional)
                  </MenuItem>
                  <MenuItem onClick={() => handleColorSelect('blue')} sx={{ color: 'blue', fontWeight: 600 }}>
                    Blue (Optional)
                  </MenuItem>
                  <MenuItem onClick={() => handleColorSelect('orange')} sx={{ color: 'var(--orange-main)', fontWeight: 600 }}>
                    Orange (Transaction Extraction)
                  </MenuItem>
                  <MenuItem onClick={() => handleDeleteSelectedRules()} disabled={!canDeleteValidationRule} sx={{ color: 'error.main', fontWeight: 500 }}>
                    <DeleteIcon fontSize="small" /> Delete Selected
                  </MenuItem>
                </Menu>
                <Button
                  variant={groupMode ? 'contained' : 'outlined'}
                  color={allSelectedHaveSameId ? 'warning' : 'secondary'}
                  size="small"
                  disabled={groupMode && !allSelectedHaveSameId && selectedRules.length <= 1}
                  onClick={async () => {
                    if (allSelectedHaveSameId) {
                      const groupId = validationRules[selectedRules[0]].groupId;
                      const updatedRules = validationRules.map((rule) => (rule.groupId === groupId ? { ...rule, groupId: undefined, validationRule: 'This field must contain a value' } : rule));
                      if (typeof onBulkUpdateValidationRules === 'function') {
                        onBulkUpdateValidationRules(updatedRules);
                      }
                      setSelectedRules([]);
                    } else {
                      const groupId = Math.floor(10000000 + Math.random() * 90000000).toString();
                      const updatedRules = validationRules.map((rule, idx) =>
                        selectedRules.includes(idx)
                          ? {
                              ...rule,
                              groupId: groupId,
                              validationRule: 'Validate_One_In_Box',
                              fieldType: 'red',
                              dataType: rule.dataType as '' | 'string' | 'boolean',
                            }
                          : rule
                      );
                      if (typeof onBulkUpdateValidationRules === 'function') {
                        onBulkUpdateValidationRules(updatedRules as ValidationRule[]);
                      }
                      setSelectedRules([]);
                      setGroupMode(false);
                    }
                    setGroupMode(!groupMode);
                  }}
                  sx={{ ml: 1 }}
                >
                  {allSelectedHaveSameId ? 'Ungroup' : groupMode ? 'Add Group' : 'Select'}
                </Button>
                {canSeeActions && (
                  <Tooltip title="Copy rules to clipboard">
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => {
                        const text = JSON.stringify(validationRules, null, 2); // Pretty print
                        navigator.clipboard
                          .writeText(text)
                          .then(() => {
                            showSnackbar('Validation rules copied to clipboard!', 'success');
                          })
                          .catch((err) => {
                            console.error('Failed to copy validation rules: ', err);
                            showSnackbar('Failed to copy validation rules: ', 'error');
                          });
                      }}
                      sx={{ ml: 1 }}
                    >
                      Copy Rules
                    </Button>
                  </Tooltip>
                )}
                {canSeeActions && (
                  <Tooltip title="Paste rules from clipboard">
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={async () => {
                        try {
                          const text = await navigator.clipboard.readText();
                          const parsed = JSON.parse(text);
                          if (Array.isArray(parsed)) {
                            setValidationRules(parsed);
                            showSnackbar('Validation rules pasted successfully!', 'success');
                          } else {
                            showSnackbar('Clipboard content is not a valid rules array.', 'error');
                          }
                        } catch (err) {
                          console.error('Failed to paste validation rules: ', err);
                          showSnackbar('Failed to paste validation rules: ', 'error');
                        }
                      }}
                      sx={{ ml: 1 }}
                    >
                      Paste Rules
                    </Button>
                  </Tooltip>
                )}
                {/* Undo button */}
                <Tooltip title={`Undo (Ctrl+Z) - ${undoStack.length > 1 ? `${undoStack.length - 1} steps available` : 'Nothing to undo'}`}>
                  <IconButton
                    onClick={undo}
                    disabled={undoStack.length <= 1}
                    size="small"
                    sx={{
                      color: undoStack.length <= 1 ? 'text.disabled' : 'primary.main',
                      '&:hover': {
                        backgroundColor: undoStack.length <= 1 ? 'transparent' : 'rgba(25, 118, 210, 0.1)',
                      },
                    }}
                  >
                    <UndoIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <div style={{ display: 'inline-block' }}>
                  {canSeeActions && (
                    <Button ref={buttonRef} variant="outlined" size="small" startIcon={<Add />} onClick={handleOpen}>
                      Add Rule
                    </Button>
                  )}
                  <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl) && anchorEl !== null}
                    onClose={() => setAnchorEl(null)}
                    MenuListProps={{
                      onMouseEnter: handleOpen,
                      onMouseLeave: handleClose,
                    }}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                  >
                    {[
                      ['boolean', 'Optional', 'Add Boolean Optional Field'],
                      ['boolean', 'Mandatory', 'Add Boolean Mandatory Field'],
                      ['boolean', 'Conditional', 'Add Boolean Conditional Field'],
                      ['string', 'Optional', 'Add String Optional Field'],
                      ['string', 'Mandatory', 'Add String Mandatory Field'],
                      ['string', 'Conditional', 'Add String Conditional Field'],
                    ].map(([type, req, label]) => (
                      <MenuItem key={label} onClick={() => handleMenuItemClick(type as any, req as any)}>
                        {label}
                      </MenuItem>
                    ))}
                  </Menu>
                </div>
              </>
            )}
            <IconButton onClick={handleToggle} size="small">
              {parentExpanded ? <ExpandLess /> : <ExpandMore />}
            </IconButton>
          </Box>
        }
        sx={{ pb: 0 }}
      />
      <Collapse in={parentExpanded} timeout="auto">
        <CardContent>{viewMode === 'table' ? renderTableView() : renderCardView()}</CardContent>
      </Collapse>
      <Popover open={Boolean(visibilityAnchorEl)} anchorEl={visibilityAnchorEl} onClose={handleVisibilityMenuClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Box sx={{ p: 2, minWidth: 200 }}>
          <Typography variant="subtitle2" gutterBottom>
            Show/Hide Columns
          </Typography>
          {[['fieldName', 'Field Name'], ['dataType', 'Data Type'], ['validationType', 'Validation Type'], ['validationRule', 'Validation Rule'], ['fieldData', 'Field Data'], ...(isTransactionDocument && hasPermission('viewTRXFeildMapping') ? [['trxFieldMapping', 'Mapped Transaction Fields']] : [])].map(([key, label]) => (
            <FormControlLabel key={key} control={<Checkbox checked={columnVisibility[key as keyof typeof columnVisibility]} onChange={() => handleToggleColumnVisibility(key as keyof typeof columnVisibility)} disabled={Object.values(columnVisibility).filter(Boolean).length === 1 && columnVisibility[key as keyof typeof columnVisibility]} />} label={label} />
          ))}
        </Box>
      </Popover>
      {/* Multiple Page Dependencies Dialog */}
      <Dialog
        open={multiPageDialogOpen}
        onClose={() => {
          setMultiPageDialogOpen(false);
          setSelectedPageForDependency(null);
          setSelectedPageVRs([]);
          setSelectedDependencyVRsAcrossPages([]);
          setMultiPageDependencySourcePage(null);
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Multiple Page Dependencies</DialogTitle>
        <DialogContent>
          {selectedRules.length > 0 && (
            <Box
              sx={{
                mb: 2,
                p: 2,
                bgcolor: 'primary.light',
                borderRadius: 1,
                color: 'primary.contrastText',
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                Parent Rule
              </Typography>
              <Typography variant="caption" sx={{ display: 'block' }}>
                {validationRules[selectedRules[0]]?.fieldName || 'Unnamed'}
              </Typography>
            </Box>
          )}
          {selectedPageForDependency === null ? (
            <Box>
              <Typography variant="subtitle1" sx={{ mb: 2 }}>
                Select a page to view its validation rules:
              </Typography>
              <List>
                {(() => {
                  const currentPageNumber = multiPageDependencySourcePage ?? pageNumber ?? pages[currentPage]?.pageNumber;
                  return pages
                    .filter((page) => page.pageNumber !== currentPageNumber)
                    .sort((a, b) => a.pageNumber - b.pageNumber)
                    .map((page) => {
                      const selectedCountForPage = selectedDependencyVRsAcrossPages.filter((item) => item.pageNumber === page.pageNumber).length;
                      return (
                        <ListItem key={page.uId} disablePadding>
                          <ListItemButton
                            onClick={() => {
                              const pageVRs = page.modifiedJsonBody?.fields || [];
                              setSelectedPageForDependency(page.pageNumber);
                              setSelectedPageVRs(pageVRs);
                            }}
                          >
                            <ListItemText
                              primary={
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <span>{`Page ${page.pageNumber}`}</span>
                                  {selectedCountForPage > 0 && (
                                    <Box
                                      component="span"
                                      sx={{
                                        bgcolor: 'success.main',
                                        color: 'white',
                                        px: 1,
                                        py: 0.25,
                                        borderRadius: 1,
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {selectedCountForPage} selected
                                    </Box>
                                  )}
                                </Box>
                              }
                              secondary={page.modifiedJsonBody?.fields?.length ? `${page.modifiedJsonBody.fields.length} validation rule(s)` : 'No validation rules'}
                            />
                          </ListItemButton>
                        </ListItem>
                      );
                    });
                })()}
              </List>
              {(() => {
                const currentPageNumber = multiPageDependencySourcePage ?? pageNumber ?? pages[currentPage]?.pageNumber;
                return pages.filter((page) => page.pageNumber !== currentPageNumber).length === 0;
              })() && (
                <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
                  No other pages available.
                </Typography>
              )}
            </Box>
          ) : (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1">Validation Rules for Page {selectedPageForDependency}</Typography>
                <Button
                  size="small"
                  onClick={() => {
                    setSelectedPageForDependency(null);
                    setSelectedPageVRs([]);
                  }}
                >
                  Back to Pages
                </Button>
              </Box>
              <Divider sx={{ mb: 2 }} />
              {selectedPageVRs.length > 0 ? (
                <List>
                  {selectedPageVRs.map((vr, index) => {
                    const isSelected = selectedDependencyVRsAcrossPages.some((item) => item.pageNumber === selectedPageForDependency && (item.vrIndex === index || item.vr.id === vr.id || (item.vr.fieldName === vr.fieldName && item.vr.dataType === vr.dataType)));
                    return (
                      <ListItem
                        key={vr.id || index}
                        disablePadding
                        sx={{
                          bgcolor: isSelected ? 'action.selected' : 'transparent',
                          borderRadius: 1,
                          mb: 0.5,
                        }}
                      >
                        <ListItemButton
                          onClick={() => {
                            if (isSelected) {
                              setSelectedDependencyVRsAcrossPages((prev) => prev.filter((item) => !(item.pageNumber === selectedPageForDependency && (item.vrIndex === index || item.vr.id === vr.id))));
                            } else {
                              setSelectedDependencyVRsAcrossPages((prev) => [
                                ...prev,
                                {
                                  pageNumber: selectedPageForDependency!,
                                  vrIndex: index,
                                  vr: vr,
                                },
                              ]);
                            }
                          }}
                        >
                          <Checkbox checked={isSelected} sx={{ mr: 1 }} />
                          <ListItemText
                            primary={vr.fieldName || `Field ${index + 1}`}
                            secondary={
                              <Box>
                                <Typography variant="caption" display="block">
                                  Type: {vr.dataType || 'N/A'} | Field Type: {vr.fieldType || 'N/A'}
                                </Typography>
                                {vr.validationRule && (
                                  <Typography variant="caption" display="block" color="textSecondary">
                                    {vr.validationRule}
                                  </Typography>
                                )}
                              </Box>
                            }
                          />
                        </ListItemButton>
                      </ListItem>
                    );
                  })}
                </List>
              ) : (
                <Typography variant="body2" color="textSecondary">
                  No validation rules found for this page.
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setMultiPageDialogOpen(false);
              setSelectedPageForDependency(null);
              setSelectedPageVRs([]);
              setSelectedDependencyVRsAcrossPages([]);
              setMultiPageDependencySourcePage(null);
            }}
          >
            Close
          </Button>
          <Button
            variant="contained"
            onClick={async () => {
              if (selectedRules.length === 0) {
                showSnackbar('Please select a parent validation rule first', 'warning');
                return;
              }
              if (selectedDependencyVRsAcrossPages.length === 0) {
                showSnackbar('Please select at least one child validation rule', 'warning');
                return;
              }

              const sortedSelected = [...selectedRules].sort((a, b) => a - b);
              const parentRule = validationRules[sortedSelected[0]];
              const parentNameIssue = parentRule ? getValidationRuleFieldNameIssue(parentRule.fieldName) : 'required';
              if (parentNameIssue) {
                showSnackbar(parentNameIssue === 'digitsOnly' ? 'Parent field name cannot be numbers only' : 'Parent field name is missing', 'warning');
                return;
              }

              const parentFieldName = parentRule.fieldName;
              const parentFieldId = parentRule.id;
              const currentPageNumber = pageNumber ?? pages[currentPage]?.pageNumber;

              const pagesToSave = new Map<
                number,
                {
                  page: (typeof pages)[0];
                  preparedRules: ValidationRule[];
                }
              >();

              selectedDependencyVRsAcrossPages.forEach((item) => {
                const targetPage = pages.find((page) => page.pageNumber === item.pageNumber);
                if (!targetPage) return;
                if (!pagesToSave.has(targetPage.pageNumber)) {
                  const existingRules: ValidationRule[] = targetPage.modifiedJsonBody?.fields || [];
                  pagesToSave.set(targetPage.pageNumber, {
                    page: targetPage,
                    preparedRules: [...existingRules],
                  });
                }
                const entry = pagesToSave.get(targetPage.pageNumber)!;
                entry.preparedRules = entry.preparedRules.map((rule, idx) => {
                  const matchesById = rule.id && item.vr.id && rule.id === item.vr.id;
                  const matchesByField = rule.fieldName === item.vr.fieldName && rule.dataType === item.vr.dataType;
                  const matchesByIndex = idx === item.vrIndex;
                  if (!matchesById && !matchesByField && !matchesByIndex) return rule;

                  const existingHideCondition = rule.hideCondition || [];
                  const newHideCondition = {
                    condition: 'isCheckBoxTicked',
                    fieldName: parentFieldName,
                    fieldId: parentFieldId,
                  };
                  const conditionExists = existingHideCondition.some((cond) => cond?.fieldId === newHideCondition.fieldId && cond?.condition === newHideCondition.condition);
                  const updatedHideCondition = conditionExists ? existingHideCondition : [...existingHideCondition, newHideCondition];

                  return {
                    ...rule,
                    hideCondition: updatedHideCondition,
                  };
                });
              });

              if (pagesToSave.size === 0) {
                showSnackbar('No target pages found for dependencies', 'warning');
                return;
              }

              // Same guard as handleSaveRules: a drawn region on the CURRENT
              // page only takes effect with "Crop only"/"Full + crop" - this
              // save path can write the current page too (see
              // coordinatesJsonForPage below), so it needs the same check.
              if (pageZones.length > 0 && pageExtractionMode !== 'crop' && pageExtractionMode !== 'full_crop') {
                showSnackbar('Select "Crop only" or "Full + crop" for the drawn region(s) before saving.', 'error');
                return;
              }

              try {
                const savePromises = Array.from(pagesToSave.values()).map(async ({ page, preparedRules }) => {
                  // Preserve each page's own coordinatesJson/extractionMode - this save path never edits them.
                  const coordinatesJsonForPage = page.pageNumber === currentPageNumber ? pageZones : page.coordinatesJson;
                  const modeForPage = page.pageNumber === currentPageNumber ? pageExtractionMode : page.extractionMode;
                  const res = await SaveJsonAPi(page.uId, page.stateUId, page.pdfDocumentUId, undefined, JSON.stringify({ fields: preparedRules }), undefined, coordinatesJsonForPage, modeForPage);
                  if (!res) {
                    throw new Error('Save failed');
                  }
                  return res;
                });
                await Promise.all(savePromises);
                showSnackbar('Dependencies saved successfully', 'success');
                setMultiPageDialogOpen(false);
                setSelectedPageForDependency(null);
                setSelectedPageVRs([]);
                setSelectedDependencyVRsAcrossPages([]);
                setMultiPageDependencySourcePage(null);
                setSelectedRules([]);
                setGroupMode(false);
              } catch (error) {
                console.error('Failed to save dependencies:', error);
                showSnackbar('Failed to save dependencies', 'error');
              }
            }}
          >
            Add Dependencies
          </Button>
        </DialogActions>
      </Dialog>

      {/* Multi-Page Group via Set Validation Type Dialog */}
      <Dialog
        open={multiPageGroupVRDialogOpen}
        onClose={() => {
          setMultiPageGroupVRDialogOpen(false);
          setSelectedPageForGroupVR(null);
          setSelectedPageVRsForGroup([]);
          setSelectedVRsAcrossPages([]);
          setMultiPageGroupSourcePage(null);
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Multi-Page Group</DialogTitle>
        <DialogContent>
          {selectedVRsAcrossPages.length > 0 && (
            <Box
              sx={{
                mb: 2,
                p: 2,
                bgcolor: 'primary.light',
                borderRadius: 1,
                color: 'primary.contrastText',
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                Selected Rules for Group:
              </Typography>
              {(() => {
                const groupedByPage = selectedVRsAcrossPages.reduce(
                  (acc, item) => {
                    if (!acc[item.pageNumber]) acc[item.pageNumber] = [];
                    acc[item.pageNumber].push(item);
                    return acc;
                  },
                  {} as Record<number, typeof selectedVRsAcrossPages>
                );

                return Object.entries(groupedByPage)
                  .filter(([pageNum]) => Number(pageNum) !== (pageNumber ?? pages[currentPage]?.pageNumber))
                  .map(([pageNum, items]) => (
                    <Box key={pageNum} sx={{ mb: 0.5 }}>
                      <Typography variant="caption" sx={{ fontWeight: 500 }}>
                        Page {pageNum}: {items.map((i) => i.vr.fieldName || 'Unnamed').join(', ')}
                      </Typography>
                    </Box>
                  ));
              })()}
              <Typography variant="caption" sx={{ mt: 1, display: 'block', opacity: 0.9 }}>
                Total: {selectedVRsAcrossPages.length} rule(s) across {new Set(selectedVRsAcrossPages.map((i) => i.pageNumber)).size} page(s)
              </Typography>
            </Box>
          )}

          {selectedPageForGroupVR === null ? (
            <Box>
              <Typography variant="subtitle1" sx={{ mb: 2 }}>
                Select a page to view and select its validation rules:
              </Typography>
              <List>
                {(() => {
                  const sourcePageNumber = multiPageGroupSourcePage ?? (selectedVRsAcrossPages.length > 0 ? selectedVRsAcrossPages[0].pageNumber : null);

                  const uniquePages = pages
                    .filter((page) => page.pageNumber !== sourcePageNumber)
                    .reduce(
                      (acc, page) => {
                        if (!acc.find((p) => p.pageNumber === page.pageNumber)) {
                          acc.push(page);
                        }
                        return acc;
                      },
                      [] as typeof pages
                    )
                    .sort((a, b) => a.pageNumber - b.pageNumber);

                  return uniquePages.map((page) => {
                    const selectedCountForPage = selectedVRsAcrossPages.filter((item) => item.pageNumber === page.pageNumber).length;

                    return (
                      <ListItem key={page.uId} disablePadding>
                        <ListItemButton
                          onClick={() => {
                            const pageVRs = page.modifiedJsonBody?.fields || [];
                            setSelectedPageForGroupVR(page.pageNumber);
                            setSelectedPageVRsForGroup(pageVRs);
                          }}
                        >
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <span>{`Page ${page.pageNumber}`}</span>
                                {selectedCountForPage > 0 && (
                                  <Box
                                    component="span"
                                    sx={{
                                      bgcolor: 'success.main',
                                      color: 'white',
                                      px: 1,
                                      py: 0.25,
                                      borderRadius: 1,
                                      fontSize: '0.75rem',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {selectedCountForPage} selected
                                  </Box>
                                )}
                              </Box>
                            }
                            secondary={page.modifiedJsonBody?.fields?.length ? `${page.modifiedJsonBody.fields.length} validation rule(s)` : 'No validation rules'}
                          />
                        </ListItemButton>
                      </ListItem>
                    );
                  });
                })()}
              </List>
              {(() => {
                const sourcePageNumber = multiPageGroupSourcePage;
                return pages.filter((page) => page.pageNumber !== sourcePageNumber).length === 0;
              })() && (
                <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
                  No other pages available.
                </Typography>
              )}
            </Box>
          ) : (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1">
                  Validation Rules for Page {selectedPageForGroupVR}
                  {(() => {
                    const selectedCount = selectedVRsAcrossPages.filter((item) => item.pageNumber === selectedPageForGroupVR).length;
                    return selectedCount > 0 ? (
                      <Box
                        component="span"
                        sx={{
                          ml: 1,
                          bgcolor: 'success.main',
                          color: 'white',
                          px: 1,
                          py: 0.25,
                          borderRadius: 1,
                          fontSize: '0.75rem',
                          fontWeight: 600,
                        }}
                      >
                        {selectedCount} selected
                      </Box>
                    ) : null;
                  })()}
                </Typography>
                <Button
                  size="small"
                  variant="text"
                  color="primary"
                  onClick={() => {
                    setSelectedPageForGroupVR(null);
                    setSelectedPageVRsForGroup([]);
                  }}
                >
                  Back to Pages
                </Button>
              </Box>
              <Divider sx={{ mb: 2 }} />
              {selectedPageVRsForGroup.length > 0 ? (
                <List sx={{ maxHeight: '400px', overflow: 'auto' }}>
                  {selectedPageVRsForGroup.map((vr, index) => {
                    const isSelected = selectedVRsAcrossPages.some((item) => item.pageNumber === selectedPageForGroupVR && (item.vrIndex === index || item.vr.id === vr.id || (item.vr.fieldName === vr.fieldName && item.vr.dataType === vr.dataType)));
                    return (
                      <ListItem
                        key={vr.id || index}
                        disablePadding
                        sx={{
                          bgcolor: isSelected ? 'action.selected' : 'transparent',
                          borderRadius: 1,
                          mb: 0.5,
                        }}
                      >
                        <ListItemButton
                          onClick={() => {
                            if (isSelected) {
                              setSelectedVRsAcrossPages((prev) => prev.filter((item) => !(item.pageNumber === selectedPageForGroupVR && (item.vrIndex === index || item.vr.id === vr.id))));
                            } else {
                              setSelectedVRsAcrossPages((prev) => [
                                ...prev,
                                {
                                  pageNumber: selectedPageForGroupVR!,
                                  vrIndex: index,
                                  vr: vr,
                                  groupId: '',
                                },
                              ]);
                            }
                          }}
                        >
                          <Checkbox checked={isSelected} sx={{ mr: 1 }} />
                          <ListItemText
                            primary={vr.fieldName || `Field ${index + 1}`}
                            secondary={
                              <Box>
                                <Typography variant="caption" display="block">
                                  Type: {vr.dataType || 'N/A'} | Field Type: {vr.fieldType || 'N/A'}
                                </Typography>
                                {vr.validationRule && (
                                  <Typography variant="caption" display="block" color="textSecondary">
                                    {vr.validationRule}
                                  </Typography>
                                )}
                              </Box>
                            }
                          />
                        </ListItemButton>
                      </ListItem>
                    );
                  })}
                </List>
              ) : (
                <Typography variant="body2" color="textSecondary">
                  No validation rules found for this page.
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setMultiPageGroupVRDialogOpen(false);
              setSelectedPageForGroupVR(null);
              setSelectedPageVRsForGroup([]);
              setSelectedVRsAcrossPages([]);
              setMultiPageGroupSourcePage(null);
              setSelectedRules([]);
              setGroupMode(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={async () => {
              if (selectedVRsAcrossPages.length === 0) {
                showSnackbar('Please select at least one validation rule', 'warning');
                return;
              }

              const uniquePages = new Set(selectedVRsAcrossPages.map((item) => item.pageNumber));
              if (uniquePages.size < 2) {
                showSnackbar('Please select validation rules from at least 2 different pages for a multi-page group', 'warning');
                return;
              }

              const groupId = `MPG-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`;
              const updatedSelectedVRs = selectedVRsAcrossPages.map((item) => ({
                ...item,
                groupId: groupId,
              }));
              setSelectedVRsAcrossPages(updatedSelectedVRs);

              const currentPageNumber = pageNumber ?? pages[currentPage]?.pageNumber;
              const currentPageVRs = updatedSelectedVRs.filter((item) => item.pageNumber === currentPageNumber);

              let updatedRulesForSave = validationRules;
              if (currentPageVRs.length > 0) {
                const updatedRules = validationRules.map((rule, idx) => {
                  const matchingVR = currentPageVRs.find((item) => item.vrIndex === idx || (item.vr.id && item.vr.id === rule.id) || (item.vr.fieldName === rule.fieldName && item.vr.dataType === rule.dataType));
                  if (matchingVR) {
                    return {
                      ...rule,
                      groupId: groupId,
                      validationRule: 'Validate_One_In_Box',
                      fieldType: 'red',
                    };
                  }
                  return rule;
                });

                if (typeof onBulkUpdateValidationRules === 'function') {
                  onBulkUpdateValidationRules(updatedRules as ValidationRule[]);
                }
                updatedRulesForSave = updatedRules as ValidationRule[];
              }

              const pageCount = uniquePages.size;
              const ruleCount = updatedSelectedVRs.length;

              showSnackbar(`Multi-Page Group created! GroupID: ${groupId} | ${ruleCount} rule(s) across ${pageCount} page(s). Saving...`, 'info');

              setSelectedRules([]);
              setGroupMode(false);
              setMultiPageGroupVRDialogOpen(false);
              setSelectedPageForGroupVR(null);
              setSelectedPageVRsForGroup([]);

              await handleSaveRules(updatedRulesForSave, updatedSelectedVRs);

              setSelectedVRsAcrossPages([]);
              setMultiPageGroupSourcePage(null);

              showSnackbar(`Multi-Page Group saved successfully! GroupID: ${groupId}`, 'success');
            }}
          >
            Create Group
          </Button>
        </DialogActions>
      </Dialog>
      <DeleteDialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} onConfirm={() => handleCreateCopy()} title="Published Document - Editing Restricted" description="This document is already published to production and cannot be edited directly. To make changes, you must create a copy. Once copied, you'll be redirected to the version page where you can safely make edits." confirmButtonText="Create Copy & Edit" />
      <Backdrop sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }} open={copyLoading}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <CircularProgress color="inherit" />
          <Typography variant="h6" sx={{ color: '#fff' }}>
            Creating copy...
          </Typography>
        </Box>
      </Backdrop>
    </Card>
  );
};
export default ValidationRulesEditor;
