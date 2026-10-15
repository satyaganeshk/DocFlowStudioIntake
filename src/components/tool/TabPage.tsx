import { DocumentScanner } from '@mui/icons-material';
import { Avatar, Box, Card, CardContent, CardMedia, Chip, Grid, Stack, Tooltip, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { useTabStore } from '../../store/useStore';
import { formatDateTimeToLocale } from '../../utils/commonFunctions';
import { getDisplayImagePath } from '../../utils/getDisplayImagePath';

interface TabProps {
  tab: 0 | 1;
  handlePageSelect: (pageId: string, pageNumber: number) => void;
}

const TabPage: React.FC<TabProps> = ({ handlePageSelect, tab }) => {
  const { pages, versions } = useTabStore();
  const currentVersion = versions.find((v) => v.uId === pages[0]?.pdfDocumentUId);

  return (
    <Box>
      {pages.length > 0 ? (
        <Grid container spacing={3}>
          {pages.map((page, index) => (
            <Grid columns={{ xs: 12, sm: 9, md: 6, lg: 3 }} key={page.uId}>
              <Link
                to={tab === 0 ? `/pages/${page.pdfDocumentUId}/${index + 1}/editor` : `/pages/${page.pdfDocumentUId}/${index + 1}/testEditor`}
                onClick={async (e) => {
                  if (e.ctrlKey || e.metaKey) {
                    return;
                  }
                  handlePageSelect(page.pdfDocumentUId, index + 1);
                }}
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'block',
                }}
              >
                <Card
                  sx={{
                    cursor: 'pointer',
                    transition: 'all 0.2s ease-in-out',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: 6,
                    },
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                    border: page.status === 'requested-changes' ? '1px solid' : 'none',
                    borderColor: 'success.light',
                  }}
                >
                  <Box position="relative">
                    {tab === 1 &&
                      page.validationResult &&
                      (() => {
                        try {
                          const parsed = JSON.parse(page.validationResult);
                          const accuracyStr = parsed?.accuracy_score;
                          if (accuracyStr) {
                            const value = parseFloat(accuracyStr);
                            const rounded = Math.round(value * 10) / 10;
                            const color = value < 35 ? 'error.main' : value < 70 ? 'warning.main' : 'success.main';
                            return (
                              <Tooltip title="Accuracy Score">
                                <Avatar
                                  sx={{
                                    bgcolor: color,
                                    color: 'white',
                                    width: 35,
                                    height: 35,
                                    fontSize: '0.75rem',
                                    fontWeight: 'bold',
                                    marginTop: '10px',
                                    marginLeft: '20px',
                                  }}
                                >
                                  {rounded}%
                                </Avatar>
                              </Tooltip>
                            );
                          }

                          return null;
                        } catch (err) {
                          console.warn('Invalid validationResult JSON:', err);
                          return null;
                        }
                      })()}
                    <Box
                      sx={{
                        height: '300px',
                        backgroundColor: 'var(--grey-100)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      {tab === 1 ? (
                        page.actualdocumentImagePath ? (
                          <CardMedia
                            component="img"
                            image={page.actualdocumentImagePath}
                            alt={`Page ${page.pageNumber} preview`}
                            sx={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'contain',
                            }}
                          />
                        ) : (
                          <DocumentScanner sx={{ fontSize: 60, color: 'grey.400' }} />
                        )
                      ) : getDisplayImagePath(page, currentVersion) ? (
                        <CardMedia
                          component="img"
                          image={getDisplayImagePath(page, currentVersion)}
                          alt={`${currentVersion?.isAiTrainedVersion ? 'Filled' : 'Blank'} Page ${page.pageNumber} preview`}
                          sx={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                          }}
                        />
                      ) : (
                        <DocumentScanner sx={{ fontSize: 60, color: 'grey.400' }} />
                      )}
                    </Box>
                  </Box>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Stack spacing={1}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" gap={15}>
                        <Typography variant="h6">Page {page.pageNumber}</Typography>
                        <Tooltip title={`${page.modifiedJsonBody?.fields?.length || 0} Validation Rules`}>
                          <Chip label={`${page.modifiedJsonBody?.fields?.length || 0} VRs`} size="small" color="primary" variant="outlined" />
                        </Tooltip>
                      </Box>
                      <Typography variant="body2" color="text.secondary" noWrap>
                        Modified: {formatDateTimeToLocale(page.updatedOn)}
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              </Link>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Box
          sx={{
            padding: 8,
            textAlign: 'center',
            border: '1px dashed',
            borderColor: 'grey.300',
            borderRadius: 2,
            backgroundColor: 'grey.50',
          }}
        >
          <DocumentScanner sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No pages available
          </Typography>
          <Typography color="text.secondary">{pages.length === 0 && 'No pages have been added to this version yet.'}</Typography>
        </Box>
      )}
    </Box>
  );
};

export default TabPage;
