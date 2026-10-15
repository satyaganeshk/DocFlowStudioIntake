import React, { useState } from 'react';
import { Box, Button, Menu, MenuItem, Typography } from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import { styles } from './styles';
import { WorkingField } from '../../constants';
import CrossPageGroupDialog from '../CrossPageGroupDialog';
import CrossPageDependencyDialog from '../CrossPageDependencyDialog';

interface Props {
  fields: WorkingField[];
  selectionMode: boolean;
  selectedIds: Set<string>;
  isUngroup: boolean;
  disabled: boolean;
  onToggleSelectionMode: () => void;
  onGroupOrUngroup: () => void;
  onAddDependency: () => void;
  onRemoveDependency: () => void;
  onConfirmGroup: (selectedIds: Set<string>) => void;
  onConfirmDependency: (parentLocalId: string, childIds: Set<string>) => void;
}

const LinkingToolbar: React.FC<Props> = ({ fields, selectionMode, selectedIds, isUngroup, disabled, onToggleSelectionMode, onGroupOrUngroup, onAddDependency, onRemoveDependency, onConfirmGroup, onConfirmDependency }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [showCrossPageGroupDialog, setShowCrossPageGroupDialog] = useState<boolean>(false);
  const [showCrossPageDependencyDialog, setShowCrossPageDependencyDialog] = useState<boolean>(false);
  const selectedCount = selectedIds.size;
  const canActOnSelection = isUngroup || selectedCount >= 1;
  // Exactly one selected field becomes the parent for a cross-page dependency — with more than one
  // selected it's ambiguous which was meant as the parent, so this option stays off instead of
  // silently picking one and ignoring the rest.
  const parentField = selectedCount === 1 ? fields.find((field) => field.localId === Array.from(selectedIds)[0]) : undefined;

  const runAndClose = (action: () => void) => {
    action();
    setAnchorEl(null);
  };

  return (
    <>
      {!selectionMode ? (
        <Button variant="outlined" size="small" startIcon={<LinkIcon fontSize="small" />} onClick={onToggleSelectionMode} disabled={disabled}>
          Link Fields
        </Button>
      ) : (
        <Box sx={styles.selectionBar}>
          <Typography variant="body2" sx={styles.selectedCount}>
            {selectedCount} selected
          </Typography>
          <Button variant="outlined" size="small" onClick={onToggleSelectionMode} disabled={disabled} sx={styles.selectionButton}>
            Cancel
          </Button>
          <Button variant="outlined" size="small" onClick={(e) => setAnchorEl(e.currentTarget)} disabled={disabled || !canActOnSelection} sx={styles.selectionButton}>
            Actions
          </Button>
          <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
            <MenuItem disabled={!isUngroup && selectedCount < 2} onClick={() => runAndClose(onGroupOrUngroup)}>
              {isUngroup ? 'Ungroup' : 'Group selected fields'}
            </MenuItem>
            <MenuItem disabled={selectedCount < 2} onClick={() => runAndClose(onAddDependency)}>
              Add dependency (first selected is the parent)
            </MenuItem>
            <MenuItem disabled={selectedCount < 1} onClick={() => runAndClose(onRemoveDependency)}>
              Remove dependency from selected
            </MenuItem>
            <MenuItem onClick={() => runAndClose(() => setShowCrossPageGroupDialog(true))}>Group across pages...</MenuItem>
            <MenuItem disabled={!parentField} onClick={() => runAndClose(() => setShowCrossPageDependencyDialog(true))}>
              Add dependency across pages (select 1 field as the parent)...
            </MenuItem>
          </Menu>
        </Box>
      )}
      {showCrossPageGroupDialog && (
        <CrossPageGroupDialog
          fields={fields}
          preselectedIds={selectedIds}
          onClose={() => setShowCrossPageGroupDialog(false)}
          onConfirm={(ids) => {
            onConfirmGroup(ids);
            setShowCrossPageGroupDialog(false);
          }}
        />
      )}
      {showCrossPageDependencyDialog && parentField && (
        <CrossPageDependencyDialog
          fields={fields}
          parentField={parentField}
          preselectedChildIds={new Set()}
          onClose={() => setShowCrossPageDependencyDialog(false)}
          onConfirm={(childIds) => {
            onConfirmDependency(parentField.localId, childIds);
            setShowCrossPageDependencyDialog(false);
          }}
        />
      )}
    </>
  );
};

export default LinkingToolbar;
