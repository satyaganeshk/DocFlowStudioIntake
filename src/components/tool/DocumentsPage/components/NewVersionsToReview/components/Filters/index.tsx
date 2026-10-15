import React, { useState } from 'react';
import { Box, Button, Popover, TextField, Autocomplete, Divider } from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import { styles } from './styles';
import { NewVersionsFiltersValue, EMPTY_NEW_VERSIONS_FILTERS, activeFilterCount } from './constants';
import { EnrichedVersionUpgradeProposalModel } from '../../../../../../../models/VersionUpgradeProposalModel';

interface Props {
  data: EnrichedVersionUpgradeProposalModel[];
  filters: NewVersionsFiltersValue;
  onChange: (filters: NewVersionsFiltersValue) => void;
}

const Filters: React.FC<Props> = ({ data, filters, onChange }) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const versionChangeOptions = Array.from(new Set(data.map((event) => `v${event.oldVersionNumber} → v${event.newVersionNumber}`)));
  const count = activeFilterCount(filters);

  const handleClear = () => {
    onChange(EMPTY_NEW_VERSIONS_FILTERS);
    setAnchorEl(null);
  };

  return (
    <>
      <Button variant="outlined" size="small" startIcon={<FilterListIcon />} onClick={(event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget)}>
        Filters{count > 0 ? ` (${count})` : ''}
      </Button>
      <Popover open={!!anchorEl} anchorEl={anchorEl} onClose={() => setAnchorEl(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: styles.popoverPaper } }}>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <Box sx={styles.panel}>
            <TextField label="Document name" size="small" fullWidth value={filters.documentName} onChange={(event) => onChange({ ...filters, documentName: event.target.value })} sx={styles.field} />
            <Box sx={styles.dateRow}>
              <DatePicker label="Detected from" value={filters.detectedFrom ? dayjs(filters.detectedFrom) : null} onChange={(value) => onChange({ ...filters, detectedFrom: value ? value.toISOString() : null })} enableAccessibleFieldDOMStructure={false} slotProps={{ textField: { size: 'small', fullWidth: true, sx: styles.field } }} />
              <DatePicker label="Detected to" value={filters.detectedTo ? dayjs(filters.detectedTo) : null} onChange={(value) => onChange({ ...filters, detectedTo: value ? value.toISOString() : null })} minDate={filters.detectedFrom ? dayjs(filters.detectedFrom) : undefined} enableAccessibleFieldDOMStructure={false} slotProps={{ textField: { size: 'small', fullWidth: true, sx: styles.field } }} />
            </Box>
            <Autocomplete multiple size="small" disableCloseOnSelect options={versionChangeOptions} value={filters.versionChanges} onChange={(_, value) => onChange({ ...filters, versionChanges: value })} renderInput={(params) => <TextField {...params} label="Version change" placeholder="Any" />} sx={styles.field} />
            <Divider sx={{ mt: 0.5 }} />
            <Button fullWidth variant="outlined" onClick={handleClear} disabled={count === 0}>
              Clear Filters
            </Button>
          </Box>
        </LocalizationProvider>
      </Popover>
    </>
  );
};

export default Filters;
