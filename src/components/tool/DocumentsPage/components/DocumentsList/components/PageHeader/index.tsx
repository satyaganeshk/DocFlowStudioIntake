import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Button, FormControl, InputLabel, MenuItem, Select, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import { Sync } from '@mui/icons-material';
import { useGlobalStore } from '../../../../../../../store/useStore';
import { usePermissions } from '../../../../../../../hooks/usePermissions';
import { preferModelForState } from '../../../../../../../functions/stateFunctions/preferModelForState';
import Filters from './components/Filters';
import Controls from './components/Controls';
import AddNewDocumentType from './components/AddNewDocumentType';
import { styles } from './styles';
import { DocumentsFiltersControl, DocumentsSyncState } from './constants';

interface Props {
  filtering: DocumentsFiltersControl;
  taskCenterRoles: Array<{ value: string; label: string }>;
  onDocumentAdded: () => void;
  sync: DocumentsSyncState;
}

const DocumentsListHeader: React.FC<Props> = ({ filtering, taskCenterRoles, onDocumentAdded, sync }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { stateId } = useParams<{ stateId: string }>();
  const { hasPermission } = usePermissions();
  const { states } = useGlobalStore();
  const [selectedModel, setSelectedModel] = useState<string>('');

  useEffect(() => {
    if (states.length > 0 && stateId) {
      const currentStateData = states.find((state) => state.uId === stateId);
      if (currentStateData?.preferredModel) {
        setSelectedModel(currentStateData.preferredModel);
      }
    }
  }, [states, stateId]);

  const handleModelChange = (model: string) => {
    preferModelForState(stateId || '', model);
    setSelectedModel(model);
    filtering.onApply(filtering.value);
  };

  const handleSearch = (searchQuery: string) => {
    filtering.onApply({ ...filtering.value, searchQuery });
  };

  const handleStatusChange = (status: string) => {
    filtering.onApply({ ...filtering.value, selectedStatus: status });
  };

  const handleAutoApprovedOnlyChange = (checked: boolean) => {
    filtering.onApply({ ...filtering.value, autoApprovedOnly: checked });
  };

  const handleDuplicateNameSearch = (documentName: string) => {
    filtering.onApply({ ...filtering.value, searchQuery: documentName });
  };

  return (
    <Box sx={styles.pageHeaderRow}>
      <Box sx={styles.titleGroup}>
        <Typography variant={isMobile ? 'h6' : 'h5'} style={{ color: 'var(--common-black)' }} fontWeight={600} noWrap>All Documents</Typography>
        <Typography variant="body2" color="text.secondary" sx={styles.subtitle} noWrap>Click a document to view its version history.</Typography>
      </Box>
      <Box sx={styles.headerActions}>
        {hasPermission('modifyModel') && (
          <FormControl size="small" sx={styles.modelSelectControl}>
            <InputLabel sx={styles.modelSelectLabel}>Select Model</InputLabel>
            <Select value={selectedModel} label="Select Model" onChange={(e) => handleModelChange(e.target.value)} sx={styles.modelSelect}>
              <MenuItem value="">
                <em>None</em>
              </MenuItem>
              <MenuItem value="gpt-4o">Gpt-4o</MenuItem>
              <MenuItem value="gpt-5">Gpt-5</MenuItem>
            </Select>
          </FormControl>
        )}
        {hasPermission('adminAccess') && <Controls />}
        <Filters search={{ value: filtering.value.searchQuery, onSearch: handleSearch }} status={{ value: filtering.value.selectedStatus, onChange: handleStatusChange }} autoApprovedOnly={{ value: filtering.value.autoApprovedOnly, onChange: handleAutoApprovedOnlyChange }} onClearFilters={filtering.onClear} />
        <AddNewDocumentType taskCenterRoles={taskCenterRoles} onAdded={onDocumentAdded} onDuplicateNameSearch={handleDuplicateNameSearch} />
        {hasPermission('syncButton') && (
          <Tooltip title={sync.selectedCount === 0 ? 'Please select at least one document to sync data' : ''} arrow>
            <Box component="span" sx={styles.syncButtonWrapper}>
              <Button variant="contained" color="secondary" size="small" onClick={sync.onSync} startIcon={<Sync />} disabled={sync.selectedCount === 0 || sync.syncing} sx={styles.syncButton}>
                {sync.syncing ? 'Syncing...' : `Sync Data ${sync.selectedCount > 0 ? `(${sync.selectedCount})` : ''}`}
              </Button>
            </Box>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
};

export default DocumentsListHeader;
