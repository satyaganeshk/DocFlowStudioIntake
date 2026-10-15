import React from 'react';
import { Box, FormControl, MenuItem, Select, Switch, Typography } from '@mui/material';
import { DocumentPriority, DOCUMENT_PRIORITIES } from '../../models/DocumentTypesModel';
import { dialogColors } from '../../constants/dialogColors';

interface CriticalPrioritySelectorProps {
  critical: boolean;
  priority: DocumentPriority;
  onChange: (critical: boolean, priority: DocumentPriority) => void;
  orientation?: 'row' | 'column';
}

const CriticalPrioritySelector: React.FC<CriticalPrioritySelectorProps> = ({ critical, priority, onChange, orientation = 'column' }) => {
  const isRow = orientation === 'row';
  const cardPadding = isRow ? 3 : 2;

  const handleCriticalToggle = (next: boolean) => {
    onChange(next, next ? '' : priority);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: isRow ? 'row' : 'column', gap: isRow ? 3 : 2, flexWrap: isRow ? 'wrap' : undefined, alignItems: isRow ? 'stretch' : undefined }}>
      <Box
        onClick={() => handleCriticalToggle(!critical)}
        sx={{
          flex: isRow ? 1 : undefined,
          minWidth: isRow ? 240 : undefined,
          p: cardPadding,
          borderRadius: 2,
          backgroundColor: dialogColors.background,
          border: '2px solid',
          borderColor: critical ? dialogColors.secondary : dialogColors.border,
          cursor: 'pointer',
          transition: 'all 0.2s ease-in-out',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
          <Typography sx={{ fontWeight: 600, color: dialogColors.text.primary }}>Critical</Typography>
          <Switch
            checked={critical}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => handleCriticalToggle(e.target.checked)}
            color="primary"
            sx={{ flexShrink: 0 }}
          />
        </Box>
        <Typography variant="caption" sx={{ color: dialogColors.text.muted, lineHeight: 1.45, display: 'block' }}>
          Flags the task as Critical in Task Center. Cannot be combined with a Priority level.
        </Typography>
      </Box>

      <Box
        sx={{
          flex: isRow ? 1 : undefined,
          minWidth: isRow ? 240 : undefined,
          p: cardPadding,
          borderRadius: 2,
          backgroundColor: dialogColors.background,
          border: '2px solid',
          borderColor: priority ? dialogColors.secondary : dialogColors.border,
          opacity: critical ? 0.6 : 1,
          transition: 'all 0.2s ease-in-out',
        }}
      >
        <Typography sx={{ fontWeight: 600, color: dialogColors.text.primary, mb: 1.5 }}>Priority</Typography>
        <FormControl size="small" fullWidth disabled={critical}>
          <Select value={priority} displayEmpty onChange={(e) => onChange(critical, e.target.value as DocumentPriority)} sx={{ borderRadius: '10px' }}>
            <MenuItem value="">None</MenuItem>
            {DOCUMENT_PRIORITIES.map((level) => (
              <MenuItem key={level} value={level}>
                {level}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Typography variant="caption" sx={{ color: dialogColors.text.muted, display: 'block', mt: 1.5 }}>
          Cannot be combined with Critical.
        </Typography>
      </Box>
    </Box>
  );
};

export default CriticalPrioritySelector;
