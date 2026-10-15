import { useEffect, useState, Fragment } from 'react';
import { Box, Table, TableBody, TableCell, TableRow, Paper, IconButton, Typography, Chip, Collapse, Card, CardContent, TextField, Button, Stack, TableHead, Tooltip, Tabs, Tab, alpha, Fade, Divider } from '@mui/material';
import { styled } from '@mui/material/styles';
import { Visibility, VisibilityOff, Edit, Save, Close, Add, Code, Sync } from '@mui/icons-material';
import { useGlobalStore } from '../../store/useStore';
import { updatePrompt } from '../../functions/promptFunctions/updatePrompt';
import { addPrompt } from '../../functions/promptFunctions/addPrompt';
import { syncPrompt } from '../../functions/promptFunctions/syncPrompt';
import { useSnackbar } from '../ui/SnackbarProvider';
import { ManagePropmtsSkeleton } from '../ui/AllSkeletionList';

// Styled components
const StyledPaper = styled(Paper)(() => ({
  background: 'linear-gradient(135deg, #f5f7fa 0%, #ffffff 100%)',
  borderRadius: '16px',
  padding: '32px',
  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
}));

const PromptCard = styled(Card)(() => ({
  margin: '16px 0',
  borderRadius: '16px',
  border: 'none',
  boxShadow: '0 4px 16px rgba(12, 15, 36, 0.08)',
  overflow: 'hidden',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    boxShadow: '0 8px 24px rgba(12, 15, 36, 0.12)',
    transform: 'translateY(-2px)',
  },
}));

const EyeButton = styled(IconButton)<{ isVisible: boolean }>(({ isVisible }) => ({
  color: isVisible ? 'var(--primary-main)' : '#9e9e9e',
  transition: 'all 0.3s ease',
  backgroundColor: isVisible ? alpha('#1976d2', 0.1) : 'transparent',
  '&:hover': {
    backgroundColor: alpha('#1976d2', 0.15),
    color: 'var(--primary-main)',
    transform: 'scale(1.1)',
  },
}));

const ScrollableTableContainer = styled(Box)({
  maxHeight: '60vh',
  overflowY: 'auto',
  borderRadius: '12px',
  border: '1px solid #e0e0e0',
  backgroundColor: '#fff',
  '&::-webkit-scrollbar': {
    width: '8px',
  },
  '&::-webkit-scrollbar-track': {
    background: '#f1f1f1',
    borderRadius: '4px',
  },
  '&::-webkit-scrollbar-thumb': {
    background: '#c1c1c1',
    borderRadius: '4px',
    '&:hover': {
      background: '#a8a8a8',
    },
  },
});

const StickyTableCell = styled(TableCell)({
  position: 'sticky',
  top: 0,
  backgroundColor: '#fafafa',
  zIndex: 10,
  fontWeight: 600,
  fontSize: '0.875rem',
  borderBottom: '2px solid #e0e0e0',
  color: '#424242',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  padding: '20px 16px',
});

const StyledTableRow = styled(TableRow)(() => ({
  transition: 'background-color 0.2s ease',
  '&:hover': {
    backgroundColor: alpha('#1976d2', 0.04),
  },
}));

const StyledTabs = styled(Tabs)({
  marginBottom: '24px',
  '& .MuiTabs-indicator': {
    height: '3px',
    borderRadius: '3px 3px 0 0',
  },
});

const StyledTab = styled(Tab)({
  textTransform: 'none',
  fontWeight: 600,
  fontSize: '1rem',
  minHeight: '56px',
  '&.Mui-selected': {
    color: 'var(--primary-main)',
  },
});

const TypeChip = styled(Chip)(() => ({
  borderRadius: '8px',
  fontWeight: 600,
  fontSize: '0.75rem',
  letterSpacing: '0.5px',
  backgroundColor: alpha('#1976d2', 0.1),
  color: '#1976d2',
  border: `1px solid ${alpha('#1976d2', 0.2)}`,
  '& .MuiChip-icon': {
    color: '#1976d2',
  },
}));

const PromptPreviewBox = styled(Box)({
  fontFamily: '"Fira Code", "Courier New", monospace',
  fontSize: '0.875rem',
  color: '#616161',
  lineHeight: 1.6,
  padding: '8px 0',
});

const PromptContentBox = styled(Box)({
  fontFamily: '"Fira Code", "Courier New", monospace',
  backgroundColor: '#f8f9fa',
  padding: '24px',
  borderRadius: '12px',
  whiteSpace: 'pre-wrap',
  color: '#37474f',
  fontSize: '0.875rem',
  lineHeight: 1.8,
  maxHeight: '400px',
  overflowY: 'auto',
  border: '1px solid #e0e0e0',
  '&::-webkit-scrollbar': {
    width: '6px',
  },
  '&::-webkit-scrollbar-track': {
    background: '#f1f1f1',
    borderRadius: '3px',
  },
  '&::-webkit-scrollbar-thumb': {
    background: '#c1c1c1',
    borderRadius: '3px',
  },
});

const ActionButton = styled(Button)(() => ({
  borderRadius: '8px',
  textTransform: 'none',
  fontWeight: 500,
  padding: '8px 16px',
  boxShadow: 'none',
  '&:hover': {
    boxShadow: '0 4px 12px rgba(25, 118, 210, 0.25)',
  },
}));

const PromptsManagementPage = () => {
  const [visiblePrompts, setVisiblePrompts] = useState<Set<string>>(new Set());
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);
  const [editedPromptText, setEditedPromptText] = useState<string>('');
  const [activeTab, setActiveTab] = useState(0);
  const [addingPromptForState, setAddingPromptForState] = useState<string | null>(null);
  const [newPromptText, setNewPromptText] = useState<string>('');
  const [syncingPromptIds, setSyncingPromptIds] = useState<Set<string>>(new Set());
  const { showSnackbar } = useSnackbar();
  const { fetchAllPrompts, fetchAllStates, prompts, states, isFetchingPrompts } = useGlobalStore();

  useEffect(() => {
    fetchAllPrompts();
    fetchAllStates();
  }, [fetchAllPrompts, fetchAllStates]);

  const togglePromptVisibility = (uId: string) => {
    const newSet = new Set(visiblePrompts);
    if (newSet.has(uId)) {
      newSet.delete(uId);
      if (editingPromptId === uId) {
        setEditingPromptId(null);
        setEditedPromptText('');
      }
    } else {
      newSet.add(uId);
    }
    setVisiblePrompts(newSet);
  };

  const truncateText = (text: string, maxLength: number = 100) => (text.length > maxLength ? `${text.substring(0, maxLength)}...` : text);

  const startEditing = (prompt: any) => {
    setEditingPromptId(prompt.uId);
    setEditedPromptText(prompt.aiModelPrompt);
  };

  const cancelEditing = () => {
    setEditingPromptId(null);
    setEditedPromptText('');
  };

  const savePrompt = (uid: string, promptText: string) => {
    updatePrompt(uid, promptText)
      .then(() => {
        setEditingPromptId(null);
        setEditedPromptText('');
        showSnackbar('Prompt updated successfully', 'success');
        fetchAllPrompts();
      })
      .catch((error) => {
        console.error('Error updating prompt:', error);
        showSnackbar('Failed to update prompt', 'error');
        setEditingPromptId(null);
        setEditedPromptText('');
      });
  };

  const saveEditing = (prompt: any) => {
    if (editedPromptText.trim().length < 10) {
      showSnackbar('Prompt must be at least 10 characters long', 'error');
      return;
    }
    savePrompt(prompt.uId, editedPromptText);
  };

  const startAddingPrompt = (state: any) => {
    const stateDisplayName = getStateDisplayName(state);
    setAddingPromptForState(state.uId);
    setNewPromptText(`Extract the relevant information from the provided document content for ${stateDisplayName}.`);
  };

  const cancelAddingPrompt = () => {
    setAddingPromptForState(null);
    setNewPromptText('');
  };

  const saveNewPrompt = async (state: any) => {
    try {
      if (newPromptText.trim().length < 10) {
        showSnackbar('Prompt must be at least 10 characters long', 'error');
        return;
      }

      const response = await addPrompt(crypto.randomUUID(), newPromptText, 'imageextraction', state.uId, state.stateName);

      if (response) {
        showSnackbar('Prompt added successfully', 'success');
        setAddingPromptForState(null);
        setNewPromptText('');
        fetchAllPrompts();
      } else {
        showSnackbar('Failed to add prompt', 'error');
      }
    } catch (error) {
      console.error('Error adding prompt:', error);
      showSnackbar('Failed to add prompt', 'error');
    }
  };

  const getStateDisplayName = (state: any) => {
    if (state.stateName && state.stateInitial) {
      return `${state.stateName} (${state.stateInitial})`;
    }
    return state.stateName || state.stateInitial || 'Unknown State';
  };

  const hasExtractionPrompt = (state: any) => {
    if (!prompts || !prompts.extractionPrompts) return false;

    const stateDisplayName = getStateDisplayName(state);

    const prompt = prompts.extractionPrompts.find((prompt) => prompt.type === 'imageextraction' && (prompt.state === stateDisplayName || prompt.state === state.stateInitial || prompt.state === state.stateName));

    return prompt && prompt.aiModelPrompt && prompt.aiModelPrompt.trim().length > 0;
  };

  const getExtractionPrompt = (state: any) => {
    if (!prompts || !prompts.extractionPrompts) return null;

    const stateDisplayName = getStateDisplayName(state);

    return prompts.extractionPrompts.find((prompt) => prompt.type === 'imageextraction' && (prompt.state === stateDisplayName || prompt.state === state.stateInitial || prompt.state === state.stateName));
  };

  const handleSyncPrompt = async (promptUId: string) => {
    setSyncingPromptIds((prev) => new Set(prev).add(promptUId));
    try {
      await syncPrompt([promptUId]);
      showSnackbar('Prompt sync queued successfully', 'success');
      fetchAllPrompts();
    } catch {
      showSnackbar('Failed to sync prompt', 'error');
    } finally {
      setSyncingPromptIds((prev) => {
        const next = new Set(prev);
        next.delete(promptUId);
        return next;
      });
    }
  };

  return (
    <StyledPaper elevation={0}>
      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <StyledTabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
          <StyledTab label="All Prompts" />
          <StyledTab label="ExtractedJson" />
        </StyledTabs>
      </Box>

      {isFetchingPrompts ? (
        <ManagePropmtsSkeleton />
      ) : (
        <>
          {activeTab === 0 && (
            <Fade in={activeTab === 0}>
              <ScrollableTableContainer>
                <Table stickyHeader aria-label="prompts table">
                  <TableHead>
                    <TableRow>
                      <StickyTableCell sx={{ width: '20%' }}>Type</StickyTableCell>
                      <StickyTableCell sx={{ width: '65%' }}>Prompt Preview</StickyTableCell>
                      <StickyTableCell align="center" sx={{ width: '15%' }}>
                        Actions
                      </StickyTableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {prompts && prompts.genericPrompts?.length > 0 ? (
                      prompts.genericPrompts.map((prompt) => (
                        <Fragment key={prompt.uId}>
                          <StyledTableRow>
                            <TableCell>
                              <TypeChip label={prompt.type.toUpperCase()} size="small" icon={<Code />} />
                            </TableCell>
                            <TableCell>
                              <PromptPreviewBox>{truncateText(prompt.aiModelPrompt)}</PromptPreviewBox>
                            </TableCell>
                            <TableCell align="center">
                              <Stack direction="row" spacing={0.5} justifyContent="center">
                                <Tooltip title={visiblePrompts.has(prompt.uId) ? 'Hide prompt' : 'Show prompt'} arrow>
                                  <EyeButton isVisible={visiblePrompts.has(prompt.uId)} onClick={() => togglePromptVisibility(prompt.uId)} aria-label={visiblePrompts.has(prompt.uId) ? 'Hide prompt' : 'Show prompt'}>
                                    {visiblePrompts.has(prompt.uId) ? <VisibilityOff /> : <Visibility />}
                                  </EyeButton>
                                </Tooltip>
                                <Tooltip title={prompt.isSynced ? 'Prompt is already synced' : 'Sync prompt to Document AI'} arrow>
                                  <span>
                                    <IconButton
                                      onClick={() => handleSyncPrompt(prompt.uId)}
                                      disabled={prompt.isSynced || syncingPromptIds.has(prompt.uId)}
                                      aria-label="Sync prompt"
                                      sx={{
                                        color: prompt.isSynced ? '#bdbdbd' : 'var(--primary-main)',
                                        transition: 'all 0.3s ease',
                                        ...(!prompt.isSynced && {
                                          '&:hover': {
                                            backgroundColor: alpha('#1976d2', 0.15),
                                            transform: 'scale(1.1)',
                                          },
                                        }),
                                        ...(syncingPromptIds.has(prompt.uId) && {
                                          animation: 'spin 1s linear infinite',
                                          '@keyframes spin': {
                                            '0%': { transform: 'rotate(0deg)' },
                                            '100%': { transform: 'rotate(360deg)' },
                                          },
                                        }),
                                      }}
                                    >
                                      <Sync />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              </Stack>
                            </TableCell>
                          </StyledTableRow>

                          <TableRow>
                            <TableCell colSpan={3} sx={{ padding: 0, border: 'none', backgroundColor: '#fafafa' }}>
                              <Collapse in={visiblePrompts.has(prompt.uId)} timeout="auto" unmountOnExit>
                                <Box sx={{ p: 3 }}>
                                  <PromptCard>
                                    <CardContent sx={{ p: 3 }}>
                                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                                        <Typography variant="h6" sx={{ color: '#1a237e', fontWeight: 600 }}>
                                          {prompt.type.charAt(0).toUpperCase() + prompt.type.slice(1)} Full Prompt Content
                                        </Typography>
                                        {editingPromptId === prompt.uId ? (
                                          <Stack direction="row" spacing={1}>
                                            <ActionButton variant="contained" color="primary" size="small" startIcon={<Save />} onClick={() => saveEditing(prompt)}>
                                              Save
                                            </ActionButton>
                                            <ActionButton variant="outlined" color="secondary" size="small" startIcon={<Close />} onClick={cancelEditing}>
                                              Cancel
                                            </ActionButton>
                                          </Stack>
                                        ) : (
                                          <ActionButton variant="outlined" size="small" startIcon={<Edit />} onClick={() => startEditing(prompt)}>
                                            Edit
                                          </ActionButton>
                                        )}
                                      </Box>

                                      <Divider sx={{ mb: 3 }} />

                                      {editingPromptId === prompt.uId ? (
                                        <TextField
                                          multiline
                                          fullWidth
                                          minRows={8}
                                          maxRows={20}
                                          variant="outlined"
                                          value={editedPromptText}
                                          onChange={(e) => setEditedPromptText(e.target.value)}
                                          sx={{
                                            '& .MuiOutlinedInput-root': {
                                              fontFamily: '"Fira Code", "Courier New", monospace',
                                              backgroundColor: '#f8f9fa',
                                              borderRadius: '12px',
                                              fontSize: '0.875rem',
                                            },
                                          }}
                                        />
                                      ) : (
                                        <PromptContentBox>{prompt.aiModelPrompt}</PromptContentBox>
                                      )}
                                    </CardContent>
                                  </PromptCard>
                                </Box>
                              </Collapse>
                            </TableCell>
                          </TableRow>
                        </Fragment>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 8 }}>
                          <Typography variant="body1" color="text.secondary">
                            No generic prompts found.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </ScrollableTableContainer>
            </Fade>
          )}

          {activeTab === 1 && (
            <Fade in={activeTab === 1}>
              <ScrollableTableContainer>
                <Table stickyHeader aria-label="extracted json prompts table">
                  <TableHead>
                    <TableRow>
                      <StickyTableCell sx={{ width: '20%' }}>State</StickyTableCell>
                      <StickyTableCell sx={{ width: '65%' }}>Prompt Preview</StickyTableCell>
                      <StickyTableCell align="center" sx={{ width: '15%' }}>
                        Actions
                      </StickyTableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {states && states.length > 0 ? (
                      states.map((state) => {
                        const hasPrompt = hasExtractionPrompt(state);
                        const prompt = getExtractionPrompt(state);

                        return (
                          <Fragment key={state.uId}>
                            <StyledTableRow>
                              <TableCell>
                                <TypeChip label={getStateDisplayName(state)} size="small" />
                              </TableCell>
                              <TableCell>
                                {hasPrompt ? (
                                  <PromptPreviewBox>{truncateText(prompt!.aiModelPrompt)}</PromptPreviewBox>
                                ) : (
                                  <Typography
                                    variant="body2"
                                    sx={{
                                      fontStyle: 'italic',
                                      color: '#9e9e9e',
                                    }}
                                  >
                                    No extraction prompt configured
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell align="center">
                                {hasPrompt && prompt ? (
                                  <Stack direction="row" spacing={0.5} justifyContent="center">
                                    <Tooltip title={visiblePrompts.has(prompt.uId) ? 'Hide prompt' : 'Show prompt'} arrow>
                                      <EyeButton isVisible={visiblePrompts.has(prompt.uId)} onClick={() => togglePromptVisibility(prompt.uId)} aria-label={visiblePrompts.has(prompt.uId) ? 'Hide prompt' : 'Show prompt'}>
                                        {visiblePrompts.has(prompt.uId) ? <VisibilityOff /> : <Visibility />}
                                      </EyeButton>
                                    </Tooltip>
                                    <Tooltip title={prompt.isSynced ? 'Prompt is already synced' : 'Sync prompt to Document AI'} arrow>
                                      <span>
                                        <IconButton
                                          onClick={() => handleSyncPrompt(prompt.uId)}
                                          disabled={prompt.isSynced || syncingPromptIds.has(prompt.uId)}
                                          aria-label="Sync prompt"
                                          sx={{
                                            color: prompt.isSynced ? '#bdbdbd' : 'var(--primary-main)',
                                            transition: 'all 0.3s ease',
                                            ...(!prompt.isSynced && {
                                              '&:hover': {
                                                backgroundColor: alpha('#1976d2', 0.15),
                                                transform: 'scale(1.1)',
                                              },
                                            }),
                                            ...(syncingPromptIds.has(prompt.uId) && {
                                              animation: 'spin 1s linear infinite',
                                              '@keyframes spin': {
                                                '0%': { transform: 'rotate(0deg)' },
                                                '100%': { transform: 'rotate(360deg)' },
                                              },
                                            }),
                                          }}
                                        >
                                          <Sync />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                  </Stack>
                                ) : (
                                  <Tooltip title="Add extraction prompt" arrow>
                                    <IconButton
                                      onClick={() => startAddingPrompt(state)}
                                      aria-label="Add extraction prompt"
                                      sx={{
                                        color: 'var(--primary-main)',
                                        backgroundColor: alpha('#1976d2', 0.1),
                                        '&:hover': {
                                          backgroundColor: alpha('#1976d2', 0.2),
                                          transform: 'scale(1.1)',
                                        },
                                      }}
                                    >
                                      <Add />
                                    </IconButton>
                                  </Tooltip>
                                )}
                              </TableCell>
                            </StyledTableRow>

                            {hasPrompt && prompt && (
                              <TableRow>
                                <TableCell colSpan={3} sx={{ padding: 0, border: 'none', backgroundColor: '#fafafa' }}>
                                  <Collapse in={visiblePrompts.has(prompt.uId)} timeout="auto" unmountOnExit>
                                    <Box sx={{ p: 3 }}>
                                      <PromptCard>
                                        <CardContent sx={{ p: 3 }}>
                                          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                                            <Typography variant="h6" sx={{ color: '#1a237e', fontWeight: 600 }}>
                                              Full Prompt Content
                                            </Typography>
                                            {editingPromptId === prompt.uId ? (
                                              <Stack direction="row" spacing={1}>
                                                <ActionButton variant="contained" color="primary" size="small" startIcon={<Save />} onClick={() => saveEditing(prompt)}>
                                                  Save
                                                </ActionButton>
                                                <ActionButton variant="outlined" color="secondary" size="small" startIcon={<Close />} onClick={cancelEditing}>
                                                  Cancel
                                                </ActionButton>
                                              </Stack>
                                            ) : (
                                              <ActionButton variant="outlined" size="small" startIcon={<Edit />} onClick={() => startEditing(prompt)}>
                                                Edit
                                              </ActionButton>
                                            )}
                                          </Box>

                                          <Divider sx={{ mb: 3 }} />

                                          {editingPromptId === prompt.uId ? (
                                            <TextField
                                              multiline
                                              fullWidth
                                              minRows={8}
                                              maxRows={20}
                                              variant="outlined"
                                              value={editedPromptText}
                                              onChange={(e) => setEditedPromptText(e.target.value)}
                                              sx={{
                                                '& .MuiOutlinedInput-root': {
                                                  fontFamily: '"Fira Code", "Courier New", monospace',
                                                  backgroundColor: '#f8f9fa',
                                                  borderRadius: '12px',
                                                  fontSize: '0.875rem',
                                                },
                                              }}
                                            />
                                          ) : (
                                            <PromptContentBox>{prompt.aiModelPrompt}</PromptContentBox>
                                          )}
                                        </CardContent>
                                      </PromptCard>
                                    </Box>
                                  </Collapse>
                                </TableCell>
                              </TableRow>
                            )}

                            {addingPromptForState === state.uId && (
                              <TableRow>
                                <TableCell colSpan={3} sx={{ padding: 0, border: 'none', backgroundColor: '#fafafa' }}>
                                  <Box sx={{ p: 3 }}>
                                    <PromptCard>
                                      <CardContent sx={{ p: 3 }}>
                                        <Typography variant="h6" sx={{ color: '#1a237e', fontWeight: 600, mb: 3 }}>
                                          Add New Extraction Prompt for {getStateDisplayName(state)}
                                        </Typography>

                                        <Divider sx={{ mb: 3 }} />

                                        <TextField
                                          multiline
                                          fullWidth
                                          minRows={8}
                                          maxRows={20}
                                          variant="outlined"
                                          value={newPromptText}
                                          onChange={(e) => setNewPromptText(e.target.value)}
                                          placeholder="Enter the extraction prompt..."
                                          sx={{
                                            mb: 3,
                                            '& .MuiOutlinedInput-root': {
                                              fontFamily: '"Fira Code", "Courier New", monospace',
                                              backgroundColor: '#f8f9fa',
                                              borderRadius: '12px',
                                              fontSize: '0.875rem',
                                            },
                                          }}
                                        />
                                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                                          <ActionButton variant="contained" color="primary" size="small" startIcon={<Save />} onClick={() => saveNewPrompt(state)}>
                                            Save
                                          </ActionButton>
                                          <ActionButton variant="outlined" color="secondary" size="small" startIcon={<Close />} onClick={cancelAddingPrompt}>
                                            Cancel
                                          </ActionButton>
                                        </Stack>
                                      </CardContent>
                                    </PromptCard>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            )}
                          </Fragment>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 8 }}>
                          <Typography variant="body1" color="text.secondary">
                            No states found.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </ScrollableTableContainer>
            </Fade>
          )}
        </>
      )}
    </StyledPaper>
  );
};

export default PromptsManagementPage;
