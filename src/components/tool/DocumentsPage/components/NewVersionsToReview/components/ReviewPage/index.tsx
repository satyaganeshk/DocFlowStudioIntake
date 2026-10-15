import React, { useEffect, useRef, useState } from 'react';
import { Box, Paper, Typography, Button, Chip, Tooltip, CircularProgress, Alert } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { styles } from './styles';
import { applyDependency, applyGroup, applyUngroup, buildGroupColorMap, buildWorkingFields, coerceToBooleanParent, deriveFieldData, draftStorageKey, ensureLocalIdSeqAtLeast, isFieldDirty, isFieldOnPage, nextLocalId, pruneOrphanedGroups, reconcileKind, removeDependencies, revertBlankReinstatedFields, selectionSharesGroup, sortForDisplay, testValidationPreviewStorageKey, toFieldChangeModel, toPersistedField, WorkingField } from './constants';
import RulesTable from './components/RulesTable';
import LinkingToolbar from './components/LinkingToolbar';
import TestValidationModal from './components/TestValidationModal';
import PageImagePanel from './components/PageImagePanel';
import PageValidationResults from './components/PageValidationResults';
import { useUndoRedo } from './hooks/useUndoRedo';
import { PublishOverrides } from '../PublishModal';
import RejectAction from './components/RejectAction';
import ApproveAction from './components/ApproveAction';
import PublishAction from './components/PublishAction';
import { EnrichedVersionUpgradeProposalModel, FieldChangeModel } from '../../../../../../../models/VersionUpgradeProposalModel';
import { DocumentMetadata } from '../../../../../../../models/DocumentMetadataModel';
import { applyVersionUpgradeProposalFieldEdits } from '../../../../../../../functions/versionMismatchFunctions/applyVersionUpgradeProposalFieldEdits';
import { SaveJsonAPi } from '../../../../../../../functions/jsonFunctions/SaveJsonAPi';
import { rerunActualDocumentValidation } from '../../../../../../../functions/versionMismatchFunctions/rerunActualDocumentValidation';
import { getDocumentMetaDataByDocumentUId } from '../../../../../../../functions/versionFunctions/getDocumentMetaDataByDocumentUId';
import { getPdfDocumentTypeById } from '../../../../../../../functions/documentFunctions/getAllPdfDocumentTypes';
import { updateUniversalJSON } from '../../../../../../../functions/jsonFunctions/updateUniversalJSON';
import { useSnackbar } from '../../../../../../ui/SnackbarProvider';
import { useGlobalStore } from '../../../../../../../store/useStore';
import { usePages } from '../../../../../../../hooks/usePages';
import { usePermissions } from '../../../../../../../hooks/usePermissions';

interface Props {
  event: EnrichedVersionUpgradeProposalModel;
  mode?: 'edit' | 'view';
  backLabel?: string;
  onBack: () => void;
  onApprove?: (versionName?: string, validFrom?: string) => Promise<boolean>;
  onReject?: (comment: string) => Promise<boolean>;
  onPublish?: (overrides: PublishOverrides) => Promise<boolean>;
}

const ReviewPage: React.FC<Props> = ({ event, mode = 'edit', backLabel = 'Back to Pending', onBack, onApprove, onReject, onPublish }) => {
  const isEditable = mode === 'edit';
  const showPublishActions = !isEditable && !!onPublish;
  const { showSnackbar } = useSnackbar();
  const { hasPermission, isBtaTrainer } = usePermissions();
  const isPublisher = hasPermission('syncButton');
  const publisherTooltip = isPublisher ? '' : 'Switch to Production Support or Admin to act on this version';
  const { validation_Rules, fetchValidationRules } = useGlobalStore();
  const canViewTrxMapping = hasPermission('viewTRXFeildMapping');
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [isTransactionDocument, setIsTransactionDocument] = useState<boolean>(false);
  const [selectionMode, setSelectionMode] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [workingFields, setWorkingFields] = useState<WorkingField[] | null>(null);
  const originalWorkingFieldsRef = useRef<WorkingField[] | null>(null);
  const lastScoredFieldsRef = useRef<WorkingField[] | null>(null);
  const cachedPreviewRef = useRef<{ documentScore: number; documentMetadata: DocumentMetadata; scoredFields: WorkingField[] } | null>(null);
  const seededRef = useRef(false);
  const draftSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const manualFieldSeqRef = useRef<number>(0);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [showTestValidationModal, setShowTestValidationModal] = useState<boolean>(false);
  const [documentScore, setDocumentScore] = useState<number>(event.documentScore);
  const [documentMetadata, setDocumentMetadata] = useState<DocumentMetadata | null>(null);
  const [testValidationLoading, setTestValidationLoading] = useState<boolean>(false);
  const { data: pages, isLoading: pagesLoading, error: pagesError, refetch: refetchPages } = usePages(event.pendingVersionUId, event.stateUId);
  const isDirty = workingFields !== null && JSON.stringify(workingFields) !== JSON.stringify(originalWorkingFieldsRef.current);
  const hasUnscoredChanges = workingFields !== null && JSON.stringify(workingFields) !== JSON.stringify(lastScoredFieldsRef.current);
  const canRerunTestValidation = isEditable && !!event.ssTransactionId && hasUnscoredChanges;

  useEffect(() => {
    if (isEditable) fetchValidationRules();
  }, [isEditable, fetchValidationRules]);

  useEffect(() => {
    if (!isEditable) return;
    const cachedPreview = localStorage.getItem(testValidationPreviewStorageKey(event.pendingVersionUId));
    if (!cachedPreview) return;
    try {
      const parsed = JSON.parse(cachedPreview);
      cachedPreviewRef.current = parsed;
      setDocumentScore(parsed.documentScore);
      setDocumentMetadata(parsed.documentMetadata);
    } catch {
      localStorage.removeItem(testValidationPreviewStorageKey(event.pendingVersionUId));
    }
  }, [event.pendingVersionUId, isEditable]);

  useEffect(() => {
    if (seededRef.current || !pages) return;
    seededRef.current = true;
    const seeded = buildWorkingFields(pages, event);
    originalWorkingFieldsRef.current = seeded;
    lastScoredFieldsRef.current = cachedPreviewRef.current ? cachedPreviewRef.current.scoredFields : seeded;

    if (isEditable) {
      const stored = sessionStorage.getItem(draftStorageKey(event.pendingVersionUId));
      if (stored) {
        try {
          const restored = JSON.parse(stored);
          ensureLocalIdSeqAtLeast(restored);
          setWorkingFields(restored);
          showSnackbar('Restored your unsaved edits from this proposal', 'info');
          return;
        } catch {
          sessionStorage.removeItem(draftStorageKey(event.pendingVersionUId));
        }
      }
    }
    setWorkingFields(seeded);
  }, [pages, event, isEditable, showSnackbar]);

  useEffect(() => {
    if (!isEditable || workingFields === null) return;
    clearTimeout(draftSaveTimeoutRef.current);
    draftSaveTimeoutRef.current = setTimeout(() => {
      sessionStorage.setItem(draftStorageKey(event.pendingVersionUId), JSON.stringify(workingFields));
    }, 400);
    return () => clearTimeout(draftSaveTimeoutRef.current);
  }, [workingFields, isEditable, event.pendingVersionUId]);

  const clearDraftStorage = () => sessionStorage.removeItem(draftStorageKey(event.pendingVersionUId));
  const clearTestValidationPreview = () => localStorage.removeItem(testValidationPreviewStorageKey(event.pendingVersionUId));

  useEffect(() => {
    if (!pages?.length) return;
    getPdfDocumentTypeById(pages[0].pdfDocumentTypeUid).then((documentType) => setIsTransactionDocument(!!documentType?.isTransactionDocument));
  }, [pages]);

  const showTrxColumn = isEditable && isTransactionDocument && canViewTrxMapping;

  const handleAddRuleToSharedList = async (rule: string) => {
    if (!rule.trim() || validation_Rules.includes(rule)) return;
    await updateUniversalJSON('validationRules', [...validation_Rules, rule]);
    fetchValidationRules();
  };

  useEffect(() => {
    if (!event.ssTransactionId) return;
    getDocumentMetaDataByDocumentUId(event.pendingVersionUId, event.stateUId).then((data) => {
      if (data && !cachedPreviewRef.current) {
        setDocumentMetadata(data);
        setDocumentScore(data.documentScore);
      }
    });
  }, [event.ssTransactionId, event.pendingVersionUId, event.stateUId]);

  const handleRerunTestValidation = async () => {
    setShowTestValidationModal(true);
    setTestValidationLoading(true);

    const scoredFields = workingFields;
    const cleanFields = revertBlankReinstatedFields(scoredFields || [], originalWorkingFieldsRef.current).filter((field) => (field.kind !== 'existing' || isFieldDirty(field, originalWorkingFieldsRef.current)) && field.fieldName.trim());
    const result = await rerunActualDocumentValidation(
      event.pendingVersionUId,
      event.stateUId,
      cleanFields.filter((field) => field.kind === 'added').map(toFieldChangeModel),
      cleanFields.filter((field) => field.kind === 'modified' || field.kind === 'existing').map(toFieldChangeModel),
      cleanFields.filter((field) => field.kind === 'removed').map(toFieldChangeModel)
    );
    if (result) {
      setDocumentScore(result.documentScore);
      setDocumentMetadata(result);
      lastScoredFieldsRef.current = scoredFields;
      cachedPreviewRef.current = { documentScore: result.documentScore, documentMetadata: result, scoredFields: scoredFields || [] };

      try {
        localStorage.setItem(testValidationPreviewStorageKey(event.pendingVersionUId), JSON.stringify(cachedPreviewRef.current));
      } catch (storageError) {
        console.error('Failed to cache test validation preview locally:', storageError);
      }
    } else {
      showSnackbar('Failed to re-run test validation. Please try again', 'error');
    }
    setTestValidationLoading(false);
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const updateWorkingField = (localId: string, patch: Partial<FieldChangeModel>) => {
    setWorkingFields((prev) =>
      reconcileKind(
        (prev || []).map((field) => {
          if (field.localId !== localId) return field;
          const fieldData = field.kind === 'added' && patch.fieldName !== undefined ? deriveFieldData(patch.fieldName) : field.fieldData;
          const hasChange = (Object.keys(patch) as (keyof FieldChangeModel)[]).some((key) => JSON.stringify(field[key]) !== JSON.stringify(patch[key])) || fieldData !== field.fieldData;
          return { ...field, ...patch, fieldData, kind: field.kind === 'existing' && hasChange ? 'modified' : field.kind };
        }),
        originalWorkingFieldsRef.current
      )
    );
  };

  const handleRequirementChange = (localId: string, color: string) => {
    updateWorkingField(localId, { fieldType: color, mandatory: color !== 'blue' });
  };

  const handleCoerceParentToBoolean = (localId: string) => {
    setWorkingFields((prev) => coerceToBooleanParent(prev || [], localId));
  };

  const handleDeleteField = (localId: string) => {
    setWorkingFields((prev) => {
      const current = prev || [];
      const target = current.find((field) => field.localId === localId);
      if (target?.kind === 'added') {
        // removeDependencies must run BEFORE the target is spliced out — it looks up the target by
        // localId within the array it's given, so filtering first makes it a no-op.
        const cleaned = removeDependencies(current, new Set([localId])).filter((field) => field.localId !== localId);
        return reconcileKind(pruneOrphanedGroups(cleaned, originalWorkingFieldsRef.current), originalWorkingFieldsRef.current);
      }
      const removed = current.map((field) => (field.localId === localId ? { ...field, kind: 'removed' as const } : field));
      return reconcileKind(pruneOrphanedGroups(removeDependencies(removed, new Set([localId])), originalWorkingFieldsRef.current), originalWorkingFieldsRef.current);
    });

    setSelectedIds((prev) => {
      if (!prev.has(localId)) return prev;
      const next = new Set(prev);
      next.delete(localId);
      return next;
    });
  };

  const handleRestoreField = (localId: string) => {
    setWorkingFields((prev) =>
      (prev || []).map((field) => {
        if (field.localId !== localId) return field;
        const seedKind = originalWorkingFieldsRef.current?.find((candidate) => candidate.localId === localId)?.kind;
        return { ...field, kind: seedKind && seedKind !== 'removed' ? seedKind : 'existing' };
      })
    );
  };

  const handleAddBackField = (localId: string) => {
    // No reconcile/prune pass needed here, unlike handleRevertToMissing — a missing row's groupId
    // always comes from a fresh AI extraction, which never populates it, so there's no group to restore.
    setWorkingFields((prev) => (prev || []).map((field) => (field.localId === localId ? { ...field, kind: 'added' as const } : field)));
  };

  const handleRevertToMissing = (localId: string) => {
    setWorkingFields((prev) => {
      const current = prev || [];
      const reverted = current.map((field) => {
        if (field.localId !== localId) return field;
        const seed = originalWorkingFieldsRef.current?.find((candidate) => candidate.localId === localId);
        // Unlike revertBlankReinstatedFields, this can fire with a non-blank (possibly user-renamed)
        // fieldName — only fall back to originalFieldName if it's currently blank, never overwrite a
        // legitimate rename.
        return seed ? { ...seed } : { ...field, kind: 'missing' as const, fieldName: field.fieldName.trim() ? field.fieldName : field.originalFieldName || field.fieldName };
      });

      return reconcileKind(pruneOrphanedGroups(removeDependencies(reverted, new Set([localId])), originalWorkingFieldsRef.current), originalWorkingFieldsRef.current);
    });

    setSelectedIds((prev) => {
      if (!prev.has(localId)) return prev;
      const next = new Set(prev);
      next.delete(localId);
      return next;
    });
  };

  const handleAddField = () => {
    manualFieldSeqRef.current += 1;
    setWorkingFields((prev) => [...(prev || []), { fieldName: '', dataType: 'string', mandatory: true, fieldType: 'green', comment: 'Manually added by reviewer', validationRule: '', fieldData: '', pageNumber: currentPage?.pageNumber || 0, kind: 'added', localId: nextLocalId(), manualSeq: manualFieldSeqRef.current }]);
  };

  const handleDuplicateField = (localId: string) => {
    setWorkingFields((prev) => {
      const current = prev || [];
      const sourceIndex = current.findIndex((field) => field.localId === localId);
      if (sourceIndex === -1) return current;
      const source = current[sourceIndex];
      manualFieldSeqRef.current += 1;
      const fieldName = `${source.fieldName} (copy)`;
      const copy = { ...source, fieldName, fieldData: deriveFieldData(fieldName), kind: 'added' as const, localId: nextLocalId(), manualSeq: manualFieldSeqRef.current, wasMissing: false };
      return [...current.slice(0, sourceIndex + 1), copy, ...current.slice(sourceIndex + 1)];
    });
  };

  const handleToggleSelectionMode = () => {
    setSelectionMode((prev) => !prev);
    setSelectedIds(new Set());
  };

  const handleToggleSelect = (localId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(localId)) next.delete(localId);
      else next.add(localId);
      return next;
    });
  };

  const isUngroupSelection = selectionSharesGroup(workingFields || [], selectedIds);

  const handleGroupOrUngroup = () => {
    setWorkingFields((prev) => {
      const current = prev || [];
      const result = isUngroupSelection
        ? (() => {
            const groupId = current.find((field) => selectedIds.has(field.localId))?.groupId;
            return groupId ? applyUngroup(current, groupId, selectedIds, originalWorkingFieldsRef.current) : current;
          })()
        : applyGroup(current, selectedIds, originalWorkingFieldsRef.current);
      return reconcileKind(result, originalWorkingFieldsRef.current);
    });
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const notifyDependencyLinkOutcome = (children: WorkingField[]) => {
    const alreadyLinked = children.filter((field) => (field.hideCondition || []).length > 0).length;
    if (alreadyLinked === 0) return;
    if (children.length === 1) {
      showSnackbar('This dependency was not added — that field already has a dependency', 'warning');
      return;
    }
    const linked = children.length - alreadyLinked;
    showSnackbar(`Linked ${linked} of ${children.length} fields — ${alreadyLinked} already had a dependency and were left unchanged`, 'warning');
  };

  const handleAddDependency = () => {
    const fields = workingFields || [];
    const orderedSelection = Array.from(selectedIds)
      .map((localId) => fields.find((field) => field.localId === localId))
      .filter((field): field is WorkingField => !!field);
    const parent = orderedSelection[0];
    if (!parent) return;
    const children = orderedSelection.slice(1);
    const childIds = new Set(children.map((field) => field.localId));
    setWorkingFields((prev) => reconcileKind(applyDependency(prev || [], parent.localId, childIds), originalWorkingFieldsRef.current));
    notifyDependencyLinkOutcome(children);
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const handleRemoveDependency = () => {
    setWorkingFields((prev) => reconcileKind(removeDependencies(prev || [], selectedIds), originalWorkingFieldsRef.current));
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const persistFinalPageRules = async (): Promise<boolean> => {
    const fields = revertBlankReinstatedFields(workingFields || [], originalWorkingFieldsRef.current);
    const dirtyPages = (pages || []).filter((page) => fields.some((field) => isFieldOnPage(field, page.pageNumber) && isFieldDirty(field, originalWorkingFieldsRef.current)));
    if (dirtyPages.length === 0) return true;

    const results = await Promise.all(
      dirtyPages.map((page) => {
        const finalFields = fields.filter((field) => isFieldOnPage(field, page.pageNumber) && field.kind !== 'removed' && field.kind !== 'missing' && field.fieldName.trim()).map(toPersistedField);
        // Pass the page's existing coordinatesJson/extractionMode straight through -
        // this save path never edits them, but SaveJsonAPi sends an explicit `null`
        // for extractionMode when it's omitted, which the backend treats as a real
        // "clear it back to full document" instruction.
        return SaveJsonAPi(page.uId, page.stateUId, page.pdfDocumentUId, undefined, JSON.stringify({ fields: finalFields }), undefined, page.coordinatesJson, page.extractionMode);
      })
    );
    return results.every((result) => result?.status === 200);
  };

  const handleApproveConfirm = async (versionName: string, validFrom: string): Promise<boolean> => {
    setSubmitting(true);
    try {
      const cleanFields = revertBlankReinstatedFields(workingFields || [], originalWorkingFieldsRef.current).filter((field) => (field.kind !== 'existing' || isFieldDirty(field, originalWorkingFieldsRef.current)) && field.fieldName.trim());
      const success = await applyVersionUpgradeProposalFieldEdits(
        event.pendingVersionUId,
        event.stateUId,
        cleanFields.filter((field) => field.kind === 'added').map(toFieldChangeModel),
        cleanFields.filter((field) => field.kind === 'modified' || field.kind === 'existing').map(toFieldChangeModel),
        cleanFields.filter((field) => field.kind === 'removed').map(toFieldChangeModel),
        cleanFields.filter((field) => field.kind === 'missing').map(toFieldChangeModel)
      );

      if (!success) {
        showSnackbar('Failed to apply field edits — the proposal was not approved. Please try again', 'error');
        return false;
      }

      const pagesSaved = await persistFinalPageRules();
      if (!pagesSaved) {
        showSnackbar('Field edits were recorded, but saving the final page rules failed — please try approving again', 'error');
        return false;
      }

      const approved = await onApprove?.(versionName, validFrom);
      if (approved === true) {
        clearDraftStorage();
        clearTestValidationPreview();
      }
      return approved === true;
    } catch {
      showSnackbar('Failed to apply field edits — the proposal was not approved. Please try again', 'error');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishClick = async (overrides: PublishOverrides): Promise<boolean> => {
    setSubmitting(true);
    const published = await onPublish?.(overrides);
    setSubmitting(false);
    return published === true;
  };

  const handleRejectSubmit = async (comment: string): Promise<boolean> => {
    const rejected = await onReject?.(comment);
    if (rejected === true) {
      clearDraftStorage();
      clearTestValidationPreview();
    }
    return rejected === true;
  };

  const currentPage = pages?.[pageIndex];
  const { handleUndo, handleRedo, canUndo, canRedo } = useUndoRedo({ workingFields, setWorkingFields, setSelectedIds, originalWorkingFieldsRef, isEditable, submitting, currentPageNumber: currentPage?.pageNumber });

  const hasScoreData = !!documentMetadata && documentMetadata.metadata.length > 0;
  const totalChanges = (workingFields || []).filter((field) => field.kind !== 'existing' && field.kind !== 'missing').length;
  const groupColorMap = buildGroupColorMap(workingFields || []);
  const pageWorkingFields = sortForDisplay((workingFields || []).filter((field) => isFieldOnPage(field, currentPage?.pageNumber)));
  const titleText = `${event.documentName} : Version ${event.newVersionNumber}${currentPage ? ` — Page ${currentPage.pageNumber}` : ''}`;
  const subtitleText = isEditable ? `${totalChanges} AI-proposed validation rule${totalChanges === 1 ? '' : 's'} in this version` : `${totalChanges} field change${totalChanges === 1 ? '' : 's'} in this approved version`;

  const handleBack = () => {
    if (!isDirty) clearDraftStorage();
    onBack();
  };

  return (
    <Box sx={styles.page}>
      <Button variant="outlined" size="small" startIcon={<ArrowBackIcon />} onClick={handleBack} disabled={submitting} sx={styles.backButton}>
        {backLabel}
      </Button>
      <Box sx={styles.pageHeaderRow}>
        <Box sx={styles.pageHeaderTitleGroup}>
          <Tooltip title={titleText} disableInteractive>
            <Typography variant="h5" noWrap sx={styles.headerTitle}>
              {titleText}
            </Typography>
          </Tooltip>
          <Tooltip title={subtitleText} disableInteractive>
            <Typography variant="body2" color="text.secondary" noWrap sx={styles.headerSubtitle}>
              {subtitleText}
            </Typography>
          </Tooltip>
        </Box>
        <Box sx={styles.testValidationSection}>
          <Box sx={styles.testValidationTopRow}>
            <Typography variant="caption" sx={styles.testValidationLabel}>
              Test Validation
            </Typography>
            <Chip label={hasScoreData ? `Score: ${documentScore}%` : 'Score: N/A'} size="small" variant="outlined" clickable={hasScoreData} onClick={hasScoreData ? () => setShowTestValidationModal(true) : undefined} color={hasScoreData ? (documentScore < 40 ? 'error' : documentScore < 70 ? 'warning' : 'success') : 'default'} sx={styles.scoreChip} />
          </Box>
          <Box sx={styles.testValidationActionsRow}>
            <Tooltip title={testValidationLoading ? 'Test validation is still running...' : hasScoreData ? 'View the full test validation breakdown' : 'No results to view yet'}>
              <span style={{ flex: 1 }}>
                <Button variant="outlined" size="small" fullWidth startIcon={<VisibilityIcon fontSize="small" />} onClick={() => setShowTestValidationModal(true)} disabled={!hasScoreData || testValidationLoading} sx={styles.testValidationButton}>
                  View
                </Button>
              </span>
            </Tooltip>
            {isEditable && (
              <Tooltip title={!event.ssTransactionId ? "No SkySlope transaction was linked when this proposal was detected — test validation isn't available for it" : !hasUnscoredChanges ? 'Already scored against your current fields — add or change something to re-run' : 'Re-run test validation against your current edits — scores the whole document, nothing is saved by this'}>
                <span style={{ flex: 1 }}>
                  <Button variant="outlined" size="small" fullWidth startIcon={testValidationLoading ? <CircularProgress size={14} /> : <AutorenewIcon fontSize="small" />} onClick={handleRerunTestValidation} disabled={submitting || testValidationLoading || !canRerunTestValidation} sx={styles.testValidationButton}>
                    Re-run
                  </Button>
                </span>
              </Tooltip>
            )}
          </Box>
        </Box>
      </Box>
      {event.diffGenerationFailed && (
        <Alert severity="warning" sx={styles.diffFailedBanner}>
          AI diff generation failed for this proposal — the fields below reflect only what's already on file, not a real comparison against a newer document.
        </Alert>
      )}
      <Box sx={styles.body}>
        <PageImagePanel pages={pages} pagesLoading={pagesLoading} pageIndex={pageIndex} onPageIndexChange={setPageIndex} />

        <Paper elevation={2} sx={styles.rulesPanel}>
          <Box sx={styles.rulesPanelHeader}>
            <Box sx={styles.rulesPanelTitleGroup}>
              <Typography variant="subtitle1" fontWeight={700}>
                Validation Rules
              </Typography>
              {currentPage && <Chip label={`Page ${currentPage.pageNumber}`} size="small" sx={styles.pageIndicatorChip} />}
              <PageValidationResults documentName={event.documentName} metadata={documentMetadata} pageNumber={currentPage?.pageNumber} loading={testValidationLoading} />
            </Box>
            {isEditable && (
              <Box sx={styles.rulesPanelHeaderActions}>
                <LinkingToolbar
                  fields={workingFields || []}
                  selectionMode={selectionMode}
                  selectedIds={selectedIds}
                  isUngroup={isUngroupSelection}
                  disabled={submitting}
                  onToggleSelectionMode={handleToggleSelectionMode}
                  onGroupOrUngroup={handleGroupOrUngroup}
                  onAddDependency={handleAddDependency}
                  onRemoveDependency={handleRemoveDependency}
                  onConfirmGroup={(ids) => {
                    setWorkingFields((prev) => reconcileKind(applyGroup(prev || [], ids, originalWorkingFieldsRef.current), originalWorkingFieldsRef.current));
                    setSelectedIds(new Set());
                    setSelectionMode(false);
                  }}
                  onConfirmDependency={(parentLocalId, childIds) => {
                    setWorkingFields((prev) => reconcileKind(applyDependency(prev || [], parentLocalId, childIds), originalWorkingFieldsRef.current));
                    notifyDependencyLinkOutcome((workingFields || []).filter((field) => childIds.has(field.localId)));
                    setSelectedIds(new Set());
                    setSelectionMode(false);
                  }}
                />
                <Tooltip title="Undo your last change on this page only (Ctrl+Z) — a cross-page group or dependency needs undoing on its other page(s) separately">
                  <span>
                    <Button variant="outlined" size="small" startIcon={<UndoIcon fontSize="small" />} onClick={handleUndo} disabled={submitting || !canUndo}>
                      Undo
                    </Button>
                  </span>
                </Tooltip>
                <Tooltip title="Redo the change you just undid on this page only (Ctrl+Shift+Z)">
                  <span>
                    <Button variant="outlined" size="small" startIcon={<RedoIcon fontSize="small" />} onClick={handleRedo} disabled={submitting || !canRedo}>
                      Redo
                    </Button>
                  </span>
                </Tooltip>
                <Tooltip title="Add a new validation rule">
                  <Button variant="outlined" size="small" startIcon={<AddIcon fontSize="small" />} onClick={handleAddField} disabled={submitting}>
                    Add
                  </Button>
                </Tooltip>
              </Box>
            )}
          </Box>

          {workingFields === null ? (
            pagesError ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, flex: 1 }}>
                <Alert severity="error">Failed to load this version's pages. Please try again.</Alert>
                <Button variant="outlined" size="small" onClick={refetchPages}>
                  Retry
                </Button>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
                <CircularProgress size={32} />
              </Box>
            )
          ) : (
            <RulesTable fields={pageWorkingFields} isEditable={isEditable} submitting={submitting} scrollResetKey={pageIndex} showTrxColumn={showTrxColumn} groupColorMap={groupColorMap} selectionMode={selectionMode} selectedIds={selectedIds} onToggleSelect={handleToggleSelect} onUpdateField={updateWorkingField} onCoerceParentToBoolean={handleCoerceParentToBoolean} onRequirementChange={handleRequirementChange} onDeleteField={handleDeleteField} onRestoreField={handleRestoreField} onAddBackField={handleAddBackField} onRevertToMissing={handleRevertToMissing} onDuplicateField={handleDuplicateField} onAddRuleToSharedList={handleAddRuleToSharedList} />
          )}

          <Box sx={styles.footer}>
            <Tooltip title={isEditable ? 'Adjust fields here, then approve — edits are only saved when you approve.' : showPublishActions ? 'Fields are read-only — publish to make this version live, or reject it.' : 'Read-only — this version has already been approved.'} disableInteractive>
              <Typography variant="body2" color="text.secondary" noWrap sx={styles.footerCaption}>
                {isEditable ? 'Adjust fields here, then approve — edits are only saved when you approve.' : showPublishActions ? 'Fields are read-only — publish to make this version live, or reject it.' : 'Read-only — this version has already been approved.'}
              </Typography>
            </Tooltip>
            {isEditable && (
              <Box sx={styles.footerActions}>
                <RejectAction event={event} disabled={submitting || !isBtaTrainer} tooltip={isBtaTrainer ? 'Reject this proposal — moves it to the Rejected tab' : 'Switch to BTA Trainer to reject'} onSubmit={handleRejectSubmit} />
                {/* workingFields === null is load-bearing, not cosmetic — handleApproveConfirm derives
                fieldsMissing from it, and the API reads an empty array as "wipe every missing entry"
                (only omitting the field means "no change"). Approving pre-load would send fieldsMissing: []
                and silently discard the whole missing set. */}
                <ApproveAction
                  event={event}
                  disabled={!isBtaTrainer || workingFields === null}
                  tooltip={!isBtaTrainer ? 'Switch to BTA Trainer to approve' : workingFields === null ? 'Waiting for pages to load' : 'Approve this proposal — applies your edits and starts batch retraining'}
                  onConfirm={handleApproveConfirm}
                />
              </Box>
            )}
            {showPublishActions && (
              <Box sx={styles.footerActions}>
                <RejectAction event={event} disabled={submitting || !isPublisher} tooltip={publisherTooltip || 'Reject this proposal — moves it to the Rejected tab'} onSubmit={handleRejectSubmit} />
                <PublishAction event={event} disabled={submitting || !isPublisher} tooltip={publisherTooltip || 'Publish this version — makes it live and creates a pending sync item to Doc AI'} submitting={submitting} onConfirm={handlePublishClick} />
              </Box>
            )}
          </Box>
        </Paper>
      </Box>


      {showTestValidationModal && <TestValidationModal documentName={event.documentName} loading={testValidationLoading} metadata={documentMetadata} isTransactionDocument={isTransactionDocument} onClose={() => setShowTestValidationModal(false)} />}
    </Box>
  );
};

export default ReviewPage;
