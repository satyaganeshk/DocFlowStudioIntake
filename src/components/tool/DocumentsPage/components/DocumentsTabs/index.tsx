import React from 'react';
import { Box, Tabs, Tab, Tooltip } from '@mui/material';
import { TabLabel, DocumentsTab } from './constants';
import { styles } from './styles';

interface Props {
  activeTab: DocumentsTab;
  onChange: (index: DocumentsTab) => void;
  pendingCount: number;
  readyCount: number;
  upgradesTabDisabled?: boolean;
}

const DocumentsTabs: React.FC<Props> = ({ activeTab, onChange, pendingCount, readyCount, upgradesTabDisabled }) => {
  const isUpgradesTabActive = activeTab === DocumentsTab.NewVersionsToReview;

  return (
    <Box sx={styles.tabsContainerBox}>
      <Tabs value={activeTab} onChange={(_, value: DocumentsTab) => onChange(value)} sx={styles.tabsRoot}>
        <Tab label={<TabLabel text="All Documents" />} onClick={() => onChange(DocumentsTab.AllDocuments)} />
        <Tooltip title={upgradesTabDisabled ? 'Turn on Version Mismatch Detection via the Controls button on the All Documents page to unlock this tab (Admin access required).' : ''} disableInteractive>
          <span>
            <Tab
              label={<TabLabel text="AI Generated Upgrades" count={pendingCount} readyCount={readyCount} />}
              onClick={() => onChange(DocumentsTab.NewVersionsToReview)}
              disabled={upgradesTabDisabled}
              sx={{ color: isUpgradesTabActive ? 'var(--common-black) !important' : 'text.secondary', opacity: 1 }}
            />
          </span>
        </Tooltip>
      </Tabs>
    </Box>
  );
};

export default DocumentsTabs;
