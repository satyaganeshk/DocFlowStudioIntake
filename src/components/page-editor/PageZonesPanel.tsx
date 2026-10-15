import React from 'react';
import { Box, IconButton, Paper, Tooltip, Typography, alpha } from '@mui/material';
import { CloseRounded } from '@mui/icons-material';
import { FieldZone } from '../../models/VersionPageModel';
import { getZoneColor } from '../../utils/zoneUtils';

interface PageZonesPanelProps {
  zones: FieldZone[];
  canEdit: boolean;
  onRemove: (index: number) => void;
  onClearAll: () => void;
  // Mirrors PageImageViewer's hover state so hovering a row here highlights
  // the same region on the canvas, and vice versa.
  hoveredZoneIndex?: number | null;
  onHoverZoneChange?: (index: number | null) => void;
}

// Lists the free-form regions drawn on this page's image (see
// PageImageViewer's "Draw Region" toggle) - regions aren't tied to a
// specific validation rule, so this is the only place to review/remove them
// before saving.
const PageZonesPanel: React.FC<PageZonesPanelProps> = ({ zones, canEdit, onRemove, onClearAll, hoveredZoneIndex = null, onHoverZoneChange }) => {
  if (zones.length === 0) return null;

  return (
    <Paper elevation={1} sx={{ mt: 1, p: 1, maxHeight: 140, overflow: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="caption" color="textSecondary">
          {zones.length} region{zones.length === 1 ? '' : 's'} drawn on this page
        </Typography>
        {canEdit && (
          <Typography variant="caption" color="error" sx={{ cursor: 'pointer' }} onClick={onClearAll}>
            Clear all
          </Typography>
        )}
      </Box>
      {zones.map((zone, index) => {
        const color = getZoneColor(index);
        const isHovered = hoveredZoneIndex === index;
        return (
          <Box
            key={index}
            onMouseEnter={() => onHoverZoneChange?.(index)}
            onMouseLeave={() => onHoverZoneChange?.(null)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              py: 0.25,
              px: 0.5,
              borderRadius: 0.5,
              backgroundColor: isHovered ? alpha(color, 0.14) : 'transparent',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
              <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
              <Typography variant="caption" sx={{ fontWeight: isHovered ? 700 : 400 }}>
                Region {index + 1}: {zone.x}, {zone.y} · {zone.width}×{zone.height}px
              </Typography>
            </Box>
            {canEdit && (
              <Tooltip title="Remove this region">
                <IconButton size="small" onClick={() => onRemove(index)}>
                  <CloseRounded fontSize="inherit" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        );
      })}
    </Paper>
  );
};

export default PageZonesPanel;
