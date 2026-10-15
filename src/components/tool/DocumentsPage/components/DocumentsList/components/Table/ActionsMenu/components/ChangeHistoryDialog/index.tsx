import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Box, Typography, IconButton, Tabs, Tab, Chip, Avatar, MenuItem, Stack } from '@mui/material';
import { Receipt, Close } from '@mui/icons-material';
import { Timeline, TimelineConnector, TimelineContent, TimelineDot, TimelineItem, TimelineSeparator } from '@mui/lab';
import { styles } from './styles';
import { FIELD_LABELS, HistoryEntry, getEntryAccent, getOldValueColor, getValueLabel, groupEntriesByField, parseHistoryEntries } from './constants';
import { DocumentTypesModel } from '../../../../../../../../../../models/DocumentTypesModel';
import { usePermissions } from '../../../../../../../../../../hooks/usePermissions';

interface Props {
  document: DocumentTypesModel | null;
  onCloseMenu?: () => void;
}

const ChangeHistoryDialog: React.FC<Props> = ({ document, onCloseMenu }) => {
  const { hasPermission } = usePermissions();
  const [open, setOpen] = useState<boolean>(false);
  const [activeHistoryField, setActiveHistoryField] = useState<string>('ALL');
  const canView = hasPermission('canToggleAutoApprove') && !!document?.uId;
  const parsedEntries = parseHistoryEntries(document?.history);
  const grouped = groupEntriesByField(parsedEntries);
  const fieldOrder = Object.keys(grouped).sort();
  const visibleEntries: HistoryEntry[] = activeHistoryField === 'ALL' ? [...parsedEntries].reverse() : [...(grouped[activeHistoryField] ?? [])].reverse();

  const handleClose = () => {
    setOpen(false);
    setActiveHistoryField('ALL');
    onCloseMenu?.();
  };

  return (
    <>
      {canView && (
        <MenuItem onClick={() => setOpen(true)} sx={styles.triggerMenuItem}>
          <Receipt sx={styles.triggerIcon} />
          Change History
        </MenuItem>
      )}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth PaperProps={{ sx: styles.dialogPaper }}>
        <DialogTitle sx={styles.titleRow}>
          <Box sx={styles.titleLeft}>
            <Box sx={styles.titleIconBox}>
              <Receipt sx={styles.titleIcon} />
            </Box>
            <Stack>
              <Typography variant="subtitle1" fontWeight={700}>
                Change History
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {document?.documentName}
              </Typography>
            </Stack>
          </Box>
          <IconButton size="small" onClick={handleClose}>
            <Close fontSize="small" />
          </IconButton>
        </DialogTitle>
        {parsedEntries.length === 0 ? (
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={styles.emptyState}>
              No change history found.
            </Typography>
          </DialogContent>
        ) : (
          <>
            <Box sx={styles.tabsWrap}>
              <Tabs value={activeHistoryField} onChange={(_, v: string) => setActiveHistoryField(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile sx={styles.tabs}>
                <Tab
                  value="ALL"
                  label={
                    <Box sx={styles.tabLabel}>
                      All
                      <Chip label={parsedEntries.length} size="small" sx={styles.tabCountChip} />
                    </Box>
                  }
                />
                {fieldOrder.map((f) => (
                  <Tab
                    key={f}
                    value={f}
                    label={
                      <Box sx={styles.tabLabel}>
                        {FIELD_LABELS[f] ?? f}
                        <Chip label={grouped[f].length} size="small" sx={styles.tabCountChip} />
                      </Box>
                    }
                  />
                ))}
              </Tabs>
            </Box>
            <DialogContent sx={styles.content}>
              <Timeline sx={styles.timeline}>
                {visibleEntries.map((entry, idx) => {
                  const accentColor = getEntryAccent(entry);
                  const oldLabel = getValueLabel(entry.field, entry.oldValue);
                  const newLabel = getValueLabel(entry.field, entry.newValue);
                  const oldColor = getOldValueColor(entry);
                  const isLast = idx === visibleEntries.length - 1;

                  return (
                    <TimelineItem key={idx}>
                      <TimelineSeparator>
                        <TimelineDot sx={styles.dot(accentColor)} />
                        {!isLast && <TimelineConnector sx={styles.connector} />}
                      </TimelineSeparator>
                      <TimelineContent sx={styles.timelineContent(isLast)}>
                        <Box sx={styles.entryCard(accentColor)}>
                          {activeHistoryField === 'ALL' && (
                            <Typography variant="caption" fontWeight={700} sx={styles.entryFieldLabel(accentColor)}>
                              {FIELD_LABELS[entry.field] ?? entry.field}
                            </Typography>
                          )}
                          <Box sx={styles.entryHeaderRow}>
                            <Avatar sx={styles.avatar(accentColor)}>{entry.changedBy.split('@')[0].substring(0, 2).toUpperCase()}</Avatar>
                            <Box sx={styles.entryNameBox}>
                              <Typography variant="body2" fontWeight={600} noWrap sx={styles.entryName}>
                                {entry.changedBy.split('@')[0]}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={styles.entryDate}>
                                {new Date(entry.changedAt).toLocaleString()}
                              </Typography>
                            </Box>
                            <Box sx={styles.valuesRow}>
                              <Chip label={oldLabel} size="small" sx={styles.oldValueChip(oldColor)} />
                              <Typography variant="caption" color="text.disabled" sx={styles.arrowText}>
                                {String.fromCharCode(8594)}
                              </Typography>
                              <Chip label={newLabel} size="small" sx={styles.newValueChip(accentColor)} />
                            </Box>
                          </Box>
                        </Box>
                      </TimelineContent>
                    </TimelineItem>
                  );
                })}
              </Timeline>
            </DialogContent>
          </>
        )}
      </Dialog>
    </>
  );
};

export default ChangeHistoryDialog;
