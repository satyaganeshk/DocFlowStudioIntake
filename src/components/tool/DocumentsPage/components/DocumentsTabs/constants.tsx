import React from 'react';
import { Box, Tooltip } from '@mui/material';
import { styles } from './styles';

export enum DocumentsTab {
  AllDocuments = 0,
  NewVersionsToReview = 1,
}

export const TAB_PATH: Record<DocumentsTab, string> = {
  [DocumentsTab.AllDocuments]: 'all-documents',
  [DocumentsTab.NewVersionsToReview]: 'ai-generated-version-upgrades',
};

export const tabFromPath = (path?: string): DocumentsTab | undefined => {
  switch (path) {
    case 'all-documents':
      return DocumentsTab.AllDocuments;
    case 'ai-generated-version-upgrades':
      return DocumentsTab.NewVersionsToReview;
    default:
      return undefined;
  }
};

export const TabLabel: React.FC<{ text: string; count?: number; readyCount?: number }> = ({ text, count, readyCount }) => (
  <Box sx={styles.tabLabelBox}>
    <span>{text}</span>
    {!!count && (
      <Tooltip title="Pending" disableInteractive>
        <Box component="span" sx={styles.countPending}>
          {count}
        </Box>
      </Tooltip>
    )}
    {!!readyCount && (
      <Tooltip title="Ready to publish" disableInteractive>
        <Box component="span" sx={styles.countReady}>
          {readyCount}
        </Box>
      </Tooltip>
    )}
  </Box>
);
