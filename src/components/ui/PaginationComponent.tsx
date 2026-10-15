import React from 'react';
import { Button, Select, MenuItem, Typography, FormControl, Box } from '@mui/material';
import { ChevronLeft, ChevronRight, ExpandMore } from '@mui/icons-material';

interface PaginationProps {
  pageNumber: number;
  pageSize: number;
  totalDocuments: number;
  /** Opt-in: expose an "All" per-page option (single-page / fetchAll behaviour). */
  allowFetchAll?: boolean;
  /** When true, "All" is selected: everything is shown on a single page. */
  fetchAll?: boolean;
  onPageChange: (pageNumber: number) => void;
  onPageSizeChange: (pageSize: number | 'All') => void;
  name: string;
}

const Pagination: React.FC<PaginationProps> = ({ pageNumber, pageSize, totalDocuments, allowFetchAll = false, fetchAll = false, onPageChange, onPageSizeChange, name }) => {
  // When "All" is selected everything sits on a single page.
  const totalPages = fetchAll ? 1 : Math.ceil(totalDocuments / pageSize);
  const pageSizes: Array<number | 'All'> = allowFetchAll ? [10, 20, 50, 100, 'All'] : [10, 20, 50, 100];

  // Calculate range of documents currently displayed
  const startRange = fetchAll ? (totalDocuments > 0 ? 1 : 0) : Math.min((pageNumber - 1) * pageSize + 1, totalDocuments);
  const endRange = fetchAll ? totalDocuments : Math.min(pageNumber * pageSize, totalDocuments);

  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (pageNumber <= 3) {
        for (let i = 1; i <= 4; i++) pages.push(i);
        pages.push('ellipsis');
        pages.push(totalPages);
      } else if (pageNumber >= totalPages - 2) {
        pages.push(1);
        pages.push('ellipsis');
        for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('ellipsis');
        for (let i = pageNumber - 1; i <= pageNumber + 1; i++) pages.push(i);
        pages.push('ellipsis');
        pages.push(totalPages);
      }
    }

    return pages;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: { xs: 1.5, sm: 2 },
        p: { xs: 2, sm: 3 },
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}
    >
      {/* Documents Info */}
      <Box sx={{ display: 'flex', justifyContent: { xs: 'center', sm: 'flex-start' }, flex: { sm: 1 } }}>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          Showing{' '}
          <Typography component="span" variant="body2" fontWeight="bold" color="text.primary">
            {startRange.toLocaleString()}
          </Typography>{' '}
          to{' '}
          <Typography component="span" variant="body2" fontWeight="bold" color="text.primary">
            {endRange.toLocaleString()}
          </Typography>{' '}
          of{' '}
          <Typography component="span" variant="body2" fontWeight="bold" color="text.primary">
            {totalDocuments.toLocaleString()}
          </Typography>{' '}
          {name}
        </Typography>
      </Box>

      {/* Page Navigation — deliberately its own flex item (not flex:1) so the two side columns center it */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'center' }}>
        {/* Previous Button */}
        <Button
          variant="outlined"
          size="small"
          startIcon={<ChevronLeft />}
          onClick={() => onPageChange(pageNumber - 1)}
          disabled={pageNumber === 1}
          sx={{
            minWidth: { xs: 'auto', sm: 'unset' },
            '& .MuiButton-startIcon': {
              marginRight: { xs: 0, sm: 1 },
            },
            '&:hover': {
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              transform: 'translateY(-1px)',
            },
            transition: 'all 0.2s ease',
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Previous
          </Box>
        </Button>

        {/* Page Numbers — hidden on xs to avoid overflow, replaced by a compact "Page X of Y" */}
        <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 0.5, mx: 1 }}>
          {getPageNumbers().map((page, index) => (
            <React.Fragment key={index}>
              {page === 'ellipsis' ? (
                <Typography variant="body2" color="text.secondary" sx={{ px: 1, py: 1 }}>
                  ...
                </Typography>
              ) : (
                <Button
                  variant={pageNumber === page ? 'contained' : 'text'}
                  size="small"
                  onClick={() => onPageChange(Number(page))}
                  sx={{
                    minWidth: 40,
                    height: 36,
                    borderRadius: 1.5,
                    fontWeight: pageNumber === page ? 'bold' : 'normal',
                    ...(pageNumber === page && {
                      boxShadow: '0 4px 8px rgba(25, 118, 210, 0.3)',
                      transform: 'translateY(-1px)',
                    }),
                    '&:hover': {
                      bgcolor: pageNumber === page ? 'primary.dark' : 'primary.main',
                      color: 'primary.contrastText',
                      transform: 'translateY(-1px)',
                    },
                    transition: 'all 0.2s ease',
                  }}
                >
                  {page}
                </Button>
              )}
            </React.Fragment>
          ))}
        </Box>
        <Typography variant="body2" fontWeight={600} sx={{ display: { xs: 'inline', sm: 'none' }, mx: 1, whiteSpace: 'nowrap' }}>
          Page {pageNumber} of {totalPages}
        </Typography>

        {/* Next Button */}
        <Button
          variant="outlined"
          size="small"
          endIcon={<ChevronRight />}
          onClick={() => onPageChange(pageNumber + 1)}
          disabled={pageNumber >= totalPages}
          sx={{
            minWidth: { xs: 'auto', sm: 'unset' },
            '& .MuiButton-endIcon': {
              marginLeft: { xs: 0, sm: 1 },
            },
            '&:hover': {
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              transform: 'translateY(-1px)',
            },
            transition: 'all 0.2s ease',
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Next
          </Box>
        </Button>
      </Box>

      {/* Page Size Selector */}
      <Box sx={{ display: 'flex', justifyContent: { xs: 'center', sm: 'flex-end' }, alignItems: 'center', gap: 1, flex: { sm: 1 } }}>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
          Per page:
        </Typography>
        <FormControl size="small">
          <Select
            value={fetchAll ? 'All' : pageSize}
            onChange={(e) => {
              const value = e.target.value;
              onPageSizeChange(value === 'All' ? 'All' : Number(value));
            }}
            IconComponent={ExpandMore}
            sx={{
              minWidth: 70,
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: 'divider',
              },
              '&:hover .MuiOutlinedInput-notchedOutline': {
                borderColor: 'primary.main',
              },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: 'primary.main',
              },
              '& .MuiSelect-select': {
                py: 1,
                color: 'text.primary',
              },
              transition: 'all 0.2s ease',
            }}
          >
            {pageSizes.map((size) => (
              <MenuItem
                key={size}
                value={size}
                sx={{
                  fontSize: '0.875rem',
                  color: 'text.primary',
                  '&:hover': {
                    bgcolor: 'action.hover',
                    color: 'text.primary',
                  },
                  ...(((fetchAll && size === 'All') || (!fetchAll && size === pageSize)) && {
                    bgcolor: 'action.selected',
                    color: 'text.primary',
                    fontWeight: 'bold',
                    '&:hover': {
                      bgcolor: 'action.selected',
                      color: 'text.primary',
                    },
                  }),
                }}
              >
                {size}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
    </Box>
  );
};

export default Pagination;
