import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import { Check, Close, Edit, Sync } from '@mui/icons-material';
import { styles } from './styles';
import { ENV_OPTIONS, getAvailableEnvOptions, Step } from './constants';
import { useSnackbar } from '../../../../../../../../../ui/SnackbarProvider';
import { usePermissions } from '../../../../../../../../../../hooks/usePermissions';
import { PERMISSIONS } from '../../../../../../../../../../constants/permissions';
import { DocumentTypesModel } from '../../../../../../../../../../models/DocumentTypesModel';
import { DocumentVersionModel } from '../../../../../../../../../../models/DocumentVersionModel';
import { PullDataPayload } from '../../../../../../../../../../models/PublishSyncTaskModel';
import { getAllDocumentVersionsByTypeUId } from '../../../../../../../../../../functions/versionFunctions/getAllDocumentVersions';
import { pullDocumentFromProduction } from '../../../../../../../../../../functions/productionFunctions/pullDocumentFromProduction';

// Demo has no real multi-environment deployment — see constants.tsx's DEMO_APP_ENV.
const DEMO_APP_ENV: string = 'prod';

interface Props {
  document: DocumentTypesModel | null;
  onCloseMenu?: () => void;
}

const PushDocumentDialog: React.FC<Props> = ({ document, onCloseMenu }) => {
  const { stateId } = useParams<{ stateId: string }>();
  const { showSnackbar } = useSnackbar();
  const { hasPermission } = usePermissions();
  const theme = useTheme();
  const [step, setStep] = useState<Step | null>(null);
  const [selectedEnv, setSelectedEnv] = useState<string | null>(null);
  const [versions, setVersions] = useState<DocumentVersionModel[]>([]);
  const [loadingVersions, setLoadingVersions] = useState<boolean>(false);
  const [selectedVersionUIds, setSelectedVersionUIds] = useState<string[]>([]);

  const resetFlow = () => {
    setStep(null);
    setSelectedEnv(null);
    setVersions([]);
    setSelectedVersionUIds([]);
    onCloseMenu?.();
  };

  const handleOpen = () => {
    setSelectedEnv(null);
    setStep('env');
  };

  const handleNextToVersions = async () => {
    setStep('version');
    setSelectedVersionUIds([]);
    setLoadingVersions(true);
    try {
      const data: DocumentVersionModel[] = await getAllDocumentVersionsByTypeUId(document?.uId || '', stateId || '');
      setVersions((data || []).filter((v) => v.status === 'Publish-To-Production'));
    } finally {
      setLoadingVersions(false);
    }
  };

  const toggleVersion = (versionUId: string) => {
    setSelectedVersionUIds((prev) => (prev.includes(versionUId) ? prev.filter((id) => id !== versionUId) : [...prev, versionUId]));
  };

  const handlePush = async () => {
    const env = selectedEnv || '';
    const versionUIds = [...selectedVersionUIds];
    resetFlow();

    const payload: PullDataPayload = {
      stateUId: stateId || '',
      documentTypeUId: document?.uId || '',
      env,
      sourceEnv: DEMO_APP_ENV,
      pdfDocumentVersionUIds: versionUIds.length > 0 ? versionUIds : undefined,
    };
    const response = await pullDocumentFromProduction(payload);
    if (response) {
      showSnackbar(`Data pulled from ${payload.sourceEnv} successfully `, 'success');
    } else {
      showSnackbar(`Failed to pull data from ${payload.sourceEnv}`, 'error');
    }
  };

  const canView = hasPermission(PERMISSIONS.PUSH_DOCUMENT_TO_LOWER_ENV) && DEMO_APP_ENV !== 'dev' && (document?.Publish_To_Production ?? 0) > 0;
  const selectedEnvConfig = ENV_OPTIONS.find((e) => e.value === selectedEnv);

  return (
    <>
      {canView && (
        <MenuItem onClick={handleOpen} sx={styles.triggerMenuItem}>
          <Sync sx={styles.triggerIcon} />
          Push Document To
        </MenuItem>
      )}
      <Dialog open={step === 'env'} onClose={resetFlow} maxWidth="xs" fullWidth PaperProps={{ sx: styles.dialogPaper }}>
        <DialogTitle sx={styles.titleRow}>
          <Box sx={styles.titleLeft}>
            <Box sx={styles.titleIconBox}>
              <Sync sx={styles.titleIcon} />
            </Box>
            <Stack spacing={0.5}>
              <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
                Push Document To
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Select the target environment
              </Typography>
            </Stack>
          </Box>
          <IconButton size="small" onClick={resetFlow}>
            <Close fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={styles.content}>
          <Box sx={styles.optionsStack}>
            {getAvailableEnvOptions().map((env) => {
              const isSelected = selectedEnv === env.value;
              return (
                <Box key={env.value} onClick={() => setSelectedEnv(env.value)} sx={styles.optionRow(env.color, isSelected)}>
                  <Box sx={styles.dot(env.color)} />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" fontWeight={isSelected ? 700 : 500}>
                      {env.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {env.description}
                    </Typography>
                  </Box>
                  {isSelected && <Check sx={styles.optionCheck(env.color)} />}
                </Box>
              );
            })}
          </Box>
        </DialogContent>
        <DialogActions sx={styles.actions}>
          <Button variant="outlined" size="small" onClick={resetFlow} sx={styles.actionButton}>
            Cancel
          </Button>
          <Button variant="contained" size="small" disabled={!selectedEnv} sx={styles.actionButton} onClick={handleNextToVersions}>
            Next →
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={step === 'version'} onClose={resetFlow} maxWidth="xs" fullWidth PaperProps={{ sx: styles.dialogPaper }}>
        <DialogTitle sx={styles.titleRow}>
          <Box sx={styles.titleLeft}>
            <Box sx={styles.titleIconBox}>
              <Sync sx={styles.titleIcon} />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
                Push Document To
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Select a version to push
              </Typography>
            </Box>
          </Box>
          <IconButton size="small" onClick={resetFlow}>
            <Close fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={styles.content}>
          {selectedEnvConfig && (
            <Box sx={styles.envSummaryRow(selectedEnvConfig.color)}>
              <Box sx={styles.envSummaryLeft}>
                <Box sx={styles.dot(selectedEnvConfig.color)} />
                <Typography variant="body2" fontWeight={600}>
                  {selectedEnvConfig.label}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  selected
                </Typography>
              </Box>
              <Tooltip title="Edit environment selection">
                <IconButton size="small" onClick={() => setStep('env')}>
                  <Edit fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          )}
          {loadingVersions ? (
            <Box sx={styles.loadingRow}>
              <CircularProgress size={28} />
            </Box>
          ) : versions.length === 0 ? (
            <Typography variant="body2" color="text.secondary" textAlign="center" sx={styles.emptyState}>
              No published versions found for this document.
            </Typography>
          ) : (
            <Box sx={styles.optionsStack}>
              {versions.map((version) => {
                const isSelected = selectedVersionUIds.includes(version.uId);
                return (
                  <Box key={version.uId} onClick={() => toggleVersion(version.uId)} sx={styles.optionRow(theme.palette.primary.main, isSelected)}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={styles.versionNameRow}>
                        <Typography variant="body2" fontWeight={isSelected ? 700 : 500} noWrap>
                          {version.versionName || `Version ${version.versionNumber}`}
                        </Typography>
                        <Chip label={`v${version.versionNumber}`} size="small" sx={styles.versionNumberChip} />
                      </Box>
                      <Chip label={version.isActive ? 'Active' : 'Inactive'} size="small" sx={styles.statusChip(!!version.isActive)} />
                    </Box>
                    {isSelected && <Check sx={styles.optionCheck(theme.palette.primary.main)} />}
                  </Box>
                );
              })}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={styles.actions}>
          <Button variant="outlined" size="small" onClick={resetFlow} sx={styles.actionButton}>
            Cancel
          </Button>
          <Button variant="contained" size="small" disabled={selectedVersionUIds.length === 0} startIcon={<Sync />} sx={styles.actionButton} onClick={handlePush}>
            Push Document
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default PushDocumentDialog;
