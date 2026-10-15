import React, { useEffect, useState } from 'react';
import { Box, Button, Checkbox, Divider, FormControl, FormControlLabel, IconButton, InputLabel, MenuItem, Popover, Select, TextField, useMediaQuery, useTheme } from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import CloseIcon from '@mui/icons-material/Close';
import { styles } from './styles';
import { activeFilterCount } from './constants';

interface Props {
  search: { value: string; onSearch: (value: string) => void };
  status: { value: string; onChange: (value: string) => void };
  autoApprovedOnly: { value: boolean; onChange: (value: boolean) => void };
  onClearFilters: () => void;
}

const Filters: React.FC<Props> = ({ search, status, autoApprovedOnly, onClearFilters }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [draftSearchQuery, setDraftSearchQuery] = useState<string>(search.value);
  const count = activeFilterCount(draftSearchQuery, status.value, autoApprovedOnly.value);
  const inputFontSize = isMobile ? '16px' : '14px';

  useEffect(() => {
    setDraftSearchQuery(search.value);
  }, [search.value]);

  const handleSearch = () => {
    if (!draftSearchQuery || draftSearchQuery.trim() === '') return;
    search.onSearch(draftSearchQuery);
  };

  const handleClearSearch = () => {
    setDraftSearchQuery('');
    search.onSearch('');
  };

  const handleClear = () => {
    onClearFilters();
    setAnchorEl(null);
  };

  return (
    <>
      <Button variant="outlined" color="secondary" size="small" startIcon={<FilterListIcon />} onClick={(event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget)} sx={{ height: '36px', fontSize: '0.8125rem' }}>
        Filters{count > 0 ? ` (${count})` : ''}
      </Button>
      <Popover open={!!anchorEl} anchorEl={anchorEl} onClose={() => setAnchorEl(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: styles.popoverPaper } }}>
        <Box sx={styles.panel}>
          <Box sx={styles.searchRow}>
            <TextField
              placeholder="Search by document name"
              size="small"
              fullWidth
              value={draftSearchQuery}
              onChange={(event) => setDraftSearchQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleSearch();
                }
              }}
              sx={{ ...styles.field, '& input': { fontSize: inputFontSize } }}
              InputProps={{
                endAdornment: draftSearchQuery ? (
                  <IconButton aria-label="Clear search" size="small" onClick={handleClearSearch}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                ) : undefined,
              }}
            />
            <Button variant="contained" size="small" onClick={handleSearch} sx={{ height: '40px', fontSize: inputFontSize }}>
              Apply
            </Button>
          </Box>
          <FormControl size="small" fullWidth sx={styles.field}>
            <InputLabel sx={{ fontSize: inputFontSize }}>Select Status</InputLabel>
            <Select value={status.value} label="Select Status" onChange={(event) => status.onChange(event.target.value)} sx={{ fontSize: inputFontSize }}>
              <MenuItem value="">
                <em>All Statuses</em>
              </MenuItem>
              <MenuItem value="Testing">Testing</MenuItem>
              <MenuItem value="Escalated">Escalated</MenuItem>
              <MenuItem value="Ready-For-Production">Ready</MenuItem>
              <MenuItem value="Publish-To-Production">Published</MenuItem>
              <MenuItem value="Training">Training</MenuItem>
              <MenuItem value="Inactive">Inactive</MenuItem>
            </Select>
          </FormControl>
          <FormControlLabel control={<Checkbox checked={autoApprovedOnly.value} onChange={(event) => autoApprovedOnly.onChange(event.target.checked)} size="small" color="primary" />} label="View Auto-Approved Only" />
          <Divider sx={{ mt: 0.5 }} />
          <Button fullWidth variant="outlined" onClick={handleClear} disabled={count === 0}>
            Clear Filters
          </Button>
        </Box>
      </Popover>
    </>
  );
};

export default Filters;
