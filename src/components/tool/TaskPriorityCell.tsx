import React, { useEffect, useRef, useState } from 'react';
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Tooltip, Typography } from '@mui/material';
import { OutlinedFlag } from '@mui/icons-material';
import { DocumentPriority } from '../../models/DocumentTypesModel';
import { dialogColors } from '../../constants/dialogColors';
import CriticalPrioritySelector from '../ui/CriticalPrioritySelector';

interface InitialValues {
  critical: boolean;
  priority: DocumentPriority;
}

interface TaskPriorityCellProps {
  documentName: string;
  critical: boolean;
  priority: DocumentPriority;
  canEdit: boolean;
  onSave: (critical: boolean, priority: DocumentPriority) => Promise<boolean>;
}

const TaskPriorityCell: React.FC<TaskPriorityCellProps> = ({ documentName, critical, priority, canEdit, onSave }) => {
  const [open, setOpen] = useState<boolean>(false);
  const [initial, setInitial] = useState<InitialValues>({ critical, priority });
  const [draftCritical, setDraftCritical] = useState<boolean>(critical);
  const [draftPriority, setDraftPriority] = useState<DocumentPriority>(priority);
  const [saving, setSaving] = useState<boolean>(false);
  const [nameTruncated, setNameTruncated] = useState<boolean>(false);
  const nameRef = useRef<HTMLDivElement>(null);
  const isDirty = draftCritical !== initial.critical || draftPriority !== initial.priority;

  useEffect(() => {
    if (!open) return;
    const check = () => {
      const el = nameRef.current;
      if (el) setNameTruncated(el.scrollWidth > el.clientWidth);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [open, documentName]);

  const openDialog = () => {
    setInitial({ critical, priority });
    setDraftCritical(critical);
    setDraftPriority(priority);
    setOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const ok = await onSave(draftCritical, draftCritical ? '' : draftPriority);
    setSaving(false);
    if (ok) setOpen(false);
  };

  const getChipColors = () => {
    if (critical) return { backgroundColor: '#fee2e2', color: '#b91c1c' };
    if (priority) return { backgroundColor: '#e0e7ff', color: '#3730a3' };
    return { backgroundColor: '#f1f5f9', color: '#64748b' };
  };

  const chipLabel = critical ? 'Critical' : (priority || 'None');

  return (
    <>
      <Tooltip title={canEdit ? 'Edit Task Priority' : ''}>
        <Chip
          label={chipLabel}
          size="small"
          onClick={canEdit ? openDialog : undefined}
          sx={{ ...getChipColors(), fontWeight: 600, fontSize: '0.75rem', cursor: canEdit ? 'pointer' : 'default' }}
        />
      </Tooltip>

      <Dialog open={open} onClose={() => !saving && setOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '16px', overflow: 'hidden' } }}>
        <DialogTitle
          sx={{
            background: dialogColors.gradient,
            color: 'white',
            py: 2.5,
            px: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            minWidth: 0,
          }}
        >
          <OutlinedFlag fontSize="small" sx={{ flexShrink: 0 }} />
          <Typography component="span" sx={{ fontWeight: 600, fontSize: '18px', color: 'white', whiteSpace: 'nowrap', flexShrink: 0 }}>
            Edit Task Priority:
          </Typography>
          <Tooltip title={nameTruncated ? documentName : ''}>
            <Box ref={nameRef} sx={{ fontSize: '18px', fontWeight: 400, color: 'rgba(255, 255, 255, 0.9)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>
              {documentName}
            </Box>
          </Tooltip>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 1 }}>
          <Box sx={{ mt: 3 }}>
            <CriticalPrioritySelector
              critical={draftCritical}
              priority={draftPriority}
              onChange={(c, p) => { setDraftCritical(c); setDraftPriority(p); }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: `1px solid ${dialogColors.border}`, backgroundColor: dialogColors.surface }}>
          <Button
            onClick={() => setOpen(false)}
            disabled={saving}
            variant="outlined"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '10px', borderColor: dialogColors.border, color: dialogColors.text.secondary, '&:hover': { borderColor: dialogColors.text.secondary, backgroundColor: 'transparent', color: 'black' } }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !isDirty}
            variant="contained"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '10px', backgroundColor: dialogColors.primary, boxShadow: 'none', '&:hover': { backgroundColor: '#2563eb' } }}
          >
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default TaskPriorityCell;
