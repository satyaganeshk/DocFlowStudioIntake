import React from 'react';
import { Paper, Tab, Tabs, Tooltip, Box, Typography } from '@mui/material';
import { CheckCircle } from '@mui/icons-material';
import { PageExtractionMode } from '../../models/VersionPageModel';

// Modes that need zero drawn regions (they never use pageZones - selecting
// one only makes sense once any existing regions are cleared).
const ZONE_FREE_MODES: PageExtractionMode[] = ['three_split', 'normal_flow'];

const OPTIONS: { value: PageExtractionMode; label: string; hint: string; selectedCaption: string }[] = [
  {
    value: 'crop',
    label: 'Crop only',
    hint: 'Use this to send just the drawn region(s), without the full page.',
    selectedCaption: 'only the drawn region(s) will be sent — the full page is not included.',
  },
  {
    value: 'full_crop',
    label: 'Full + crop',
    hint: 'Use this to send the full page plus the drawn region(s), for extra context around a crop.',
    selectedCaption: 'the full page image will be sent, followed by the drawn region(s).',
  },
  {
    value: 'three_split',
    label: 'Three splits',
    hint: 'Use this to auto-split a tall page into three overlapping strips instead of drawing regions.',
    selectedCaption: 'the page will be split into three overlapping strips and all three will be sent.',
  },
  {
    value: 'normal_flow',
    label: 'Normal Flow',
    hint: 'Use this to send the full page image as-is — no crop, no split.',
    selectedCaption: 'the full page image will be sent as-is — no crop, no split.',
  },
];

interface PageExtractionModeTabsProps {
  mode: PageExtractionMode | undefined;
  onChange: (mode: PageExtractionMode | undefined) => void;
  // Whether at least one region has been drawn on this page. Mutually
  // exclusive with the mode: "Crop only"/"Full + crop" need a region and
  // are disabled without one; "Three splits"/"Normal Flow" need none drawn
  // and are disabled once one exists.
  hasZones: boolean;
  disabled?: boolean;
}

function isOptionDisabled(value: PageExtractionMode, hasZones: boolean): boolean {
  // Mutually exclusive by zone state: a drawn region means the crop-using
  // modes are the only sensible choice; no drawn region means the
  // zone-free modes ("three splits", "normal flow") are the only ones.
  return ZONE_FREE_MODES.includes(value) ? hasZones : !hasZones;
}

// Page-level, mutually exclusive: at most one of the four is ever selected.
// Modeled as a single optional value rather than four booleans, so "none
// selected yet" and "exactly one selected" are the only representable
// states - MUI's Tabs treats `value={false}` as "nothing selected".
const PageExtractionModeTabs: React.FC<PageExtractionModeTabsProps> = ({ mode, onChange, hasZones, disabled = false }) => {
  // `mode` stays undefined on disk for a page nobody has touched - that's
  // backend-equivalent to "normal_flow" (see buildExtractionImages), so it's
  // shown as the selected tab by default rather than leaving nothing
  // highlighted. Only a DISPLAY default: doesn't write anything until the
  // user actually picks a tab. Doesn't apply once zones exist, since
  // "Normal Flow" is disabled in that state (see isOptionDisabled) - a
  // disabled tab can't also be the one shown as selected.
  const displayMode = mode ?? (hasZones ? undefined : 'normal_flow');
  const selected = OPTIONS.find((opt) => opt.value === displayMode);
  return (
    <Paper elevation={0} variant="outlined" sx={{ mb: 1, p: 0.5, backgroundColor: 'grey.100' }}>
      <Tabs
        value={displayMode ?? false}
        onChange={(_e, value) => {
          // Tab isn't natively `disabled` any more (see below) - guard here
          // instead, or a click on a visually-disabled tab would still select it.
          if (disabled || isOptionDisabled(value as PageExtractionMode, hasZones)) return;
          onChange(value === 'normal_flow' ? undefined : value);
        }}
        variant="fullWidth"
        TabIndicatorProps={{ sx: { display: 'none' } }}
        sx={{
          minHeight: 36,
          '& .MuiTabs-flexContainer': { gap: 0.5 },
        }}
      >
        {OPTIONS.map((opt) => {
          const optionDisabled = disabled || isOptionDisabled(opt.value, hasZones);
          const disabledReason = ZONE_FREE_MODES.includes(opt.value) ? 'Remove all drawn regions first.' : 'Draw at least one region first.';
          // Disabled hover explains WHY it's disabled; enabled hover explains
          // WHAT the mode is for - two different questions, so two different
          // tooltips rather than concatenating both onto every tab.
          const title = optionDisabled ? `Disabled — ${disabledReason}` : opt.hint;
          const isSelected = displayMode === opt.value;
          return (
            // Tab must stay a DIRECT child of Tabs - Tabs clones its direct
            // children to wire up selection/onChange, so wrapping the Tab
            // itself (e.g. in a Tooltip) breaks clicking for every tab, not
            // just this one. The tooltip goes on the label content instead.
            //
            // Deliberately NOT using Tab's `disabled` prop: a native
            // disabled button doesn't participate in hit-testing at all, so
            // hovering it never reaches the Tooltip nested inside (a real
            // mouse hover just falls through to the tablist behind it) -
            // there'd be no way to show "why disabled" on hover. Instead
            // this stays a real, hoverable button; onClick/onChange above
            // just refuse to act on a disabled option, and aria-disabled
            // covers assistive tech.
            <Tab
              key={opt.value}
              value={opt.value}
              aria-disabled={optionDisabled}
              // Tab only calls the Tabs-level onChange when NOT already
              // selected, so this onClick - which always fires - is what
              // lets clicking the already-selected tab deselect it. A
              // stray accidental click can't get stuck without a refresh.
              onClick={() => {
                if (optionDisabled) return;
                if (displayMode === opt.value) onChange(undefined);
              }}
              label={
                <Tooltip title={title}>
                  <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {/* Selected state shouldn't rely on color fill alone -
                        pair it with an icon so it still reads at a glance. */}
                    {isSelected && <CheckCircle fontSize="inherit" sx={{ fontSize: 16 }} />}
                    {opt.label}
                  </Box>
                </Tooltip>
              }
              sx={{
                minHeight: 36,
                py: 0.5,
                borderRadius: 1,
                textTransform: 'none',
                fontWeight: 600,
                color: optionDisabled ? 'text.disabled' : 'text.secondary',
                backgroundColor: 'background.paper',
                cursor: optionDisabled ? 'not-allowed' : 'pointer',
                '&.Mui-selected': {
                  color: 'common.white',
                  backgroundColor: 'primary.main',
                },
                ...(optionDisabled && {
                  backgroundColor: 'transparent',
                  '&:hover': { backgroundColor: 'transparent' },
                }),
              }}
            />
          );
        })}
      </Tabs>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, px: 0.5 }}>
        {selected ? (
          <>
            <strong>{selected.label}</strong> selected — {selected.selectedCaption}
          </>
        ) : (
          // Only reachable with zones drawn (see displayMode). The actual
          // save-blocking error surfaces as a snackbar from
          // PageEditorPage's saveRulesNoRefresh guard when they try to
          // save - this stays purely informational, not a warning.
          'No mode selected — pick "Crop only" or "Full + crop" to use the drawn region(s).'
        )}
      </Typography>
    </Paper>
  );
};

export default PageExtractionModeTabs;
