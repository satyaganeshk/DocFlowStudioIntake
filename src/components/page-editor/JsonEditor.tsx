import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Box, Button, Card, CardContent, CardHeader, Collapse, IconButton, Typography, ButtonGroup, Tooltip, Tabs, Tab, CircularProgress } from '@mui/material';
import Editor from '@monaco-editor/react';
import { useTabStore } from '../../store/useStore';
import { VersionPageModel } from '../../models/VersionPageModel';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { SaveJsonAPi } from '../../functions/jsonFunctions/SaveJsonAPi';
import { useSnackbar } from '../ui/SnackbarProvider';
import FormatIndentIncreaseIcon from '@mui/icons-material/FormatIndentIncrease';
import RestoreIcon from '@mui/icons-material/Restore';
import ConfirmationDialog from '../ui/ConfirmationDialog';

interface JsonEditorProps {
  jsonContent: string;
  extractionContent: string;
  setExtractionContent: React.Dispatch<React.SetStateAction<string>>;
  onJsonChange: (value: string | undefined) => void;
  canEdit: boolean;
  setExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  expanded: boolean;
  currentPageData: VersionPageModel[];
  isTestEditor: boolean;
  editorHeight: number;
  pageId?: string;
}

const JsonEditor: React.FC<JsonEditorProps> = ({
  jsonContent,
  extractionContent,
  setExtractionContent,
  onJsonChange,
  canEdit,
  setExpanded,
  expanded,
  currentPageData,
  editorHeight,
  isTestEditor,
  pageId,
}) => {
  const [editorContent, setEditorContent] = useState(jsonContent || JSON.stringify({}));
  const [originalContent, setOriginalContent] = useState(jsonContent || JSON.stringify({}));
  const [tab, setTab] = useState<0 | 1>(0);
  const { currentPage } = useTabStore();
  const [actualRegenLoading, setActualRegenLoading] = useState(false);
  const { showSnackbar } = useSnackbar();

  const isUpdatingFromProps = useRef(false);
  const skipNextJsonEffect = useRef(false);
  const lastPropContent = useRef(jsonContent);
  const [openConfirmationDialog, setOpenConfirmationDialog] = useState(false);

  const safeFormatJson = (content: string, indent = 2) => {
    try {
      const parsed = JSON.parse(content);
      return JSON.stringify(parsed, null, indent);
    } catch (error) {
      console.warn('Invalid JSON, returning original content:', error);
      return content;
    }
  };

  useEffect(() => {
    // When the page changes, reset the editor to the new page's JSON
    setEditorContent(jsonContent || JSON.stringify({}));
    setOriginalContent(jsonContent || JSON.stringify({}));
    lastPropContent.current = jsonContent;
    if (jsonContent) {
      const formatted = safeFormatJson(jsonContent);
      setEditorContent(formatted);
      setOriginalContent(formatted);
    }
  }, [jsonContent, pageId, currentPage]);

  useEffect(() => {
    if (skipNextJsonEffect.current) {
      skipNextJsonEffect.current = false;
      return;
    }

    if (jsonContent !== lastPropContent.current && jsonContent) {
      isUpdatingFromProps.current = true;

      const formatted = safeFormatJson(jsonContent);
      setEditorContent(formatted);
      setOriginalContent(formatted);
      lastPropContent.current = jsonContent;
      setTimeout(() => {
        isUpdatingFromProps.current = false;
      }, 100);
    }
  }, [jsonContent]);

  const handleEditorChange = useCallback(
    (value: string | undefined, isExtraction: boolean) => {
      if (isUpdatingFromProps.current) {
        return;
      }
      const newContent = value || JSON.stringify({});
      skipNextJsonEffect.current = true;
      if (isExtraction) {
        setExtractionContent(newContent);
      } else {
        setEditorContent(newContent);
        onJsonChange(newContent);
      }
    },
    [setExtractionContent, onJsonChange]
  );

  const formatJson = (indent = 2) => {
    try {
      // Format based on current tab
      const contentToFormat = tab === 0 ? extractionContent : editorContent;
      const parsedJson = JSON.parse(contentToFormat);
      const formattedJson = JSON.stringify(parsedJson, null, indent);

      if (tab === 0) {
        setExtractionContent(formattedJson);
      } else {
        setEditorContent(formattedJson);
        onJsonChange(formattedJson);
      }
      return true;
    } catch (error) {
      showSnackbar('Invalid JSON format', 'error');
      return false;
    }
  };

  const handleDiscard = () => {
    if (canEdit) {
      if (tab === 0) {
        // For extraction content, we need to reset to the original extraction content
        // This should be handled by the parent component
        showSnackbar('Changes discarded', 'info');
      } else {
        setEditorContent(originalContent);
        onJsonChange(originalContent);
        showSnackbar('Changes discarded', 'info');
      }
    }
  };

  const currentPageUid = currentPageData[currentPage]?.uId;

  const handleSaveActualJson = async () => {
    if (!formatJson(2)) {
      return;
    }
    try {
      setActualRegenLoading(true);
      showSnackbar('JSON saved successfully', 'success');
      const contentToSave = tab === 0 ? extractionContent : editorContent;
      // Pass the page's existing coordinatesJson/extractionMode straight through -
      // this save path never edits them, but SaveJsonAPi sends an explicit `null`
      // for extractionMode when it's omitted, which the backend treats as a real
      // "clear it back to full document" instruction.
      await SaveJsonAPi(
        currentPageUid,
        currentPageData[currentPage].stateUId,
        currentPageData[currentPage]?.pdfDocumentUId,
        undefined,
        undefined,
        contentToSave,
        currentPageData[currentPage]?.coordinatesJson,
        currentPageData[currentPage]?.extractionMode
      );
      setExtractionContent(contentToSave);
      lastPropContent.current = editorContent;
    } catch (error) {
      console.error('Error saving JSON:', error);
      showSnackbar("Couldn't save JSON. Please try again", 'error');
    } finally {
      setActualRegenLoading(false);
    }
  };

  return (
    <Card sx={{ minHeight: '5vh', minWidth: '48vw' }}>
      <CardHeader
        title={
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              width: '100%',
            }}
            onClick={() => setExpanded((prev) => !prev)}
          >
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              JSON Editor
            </Typography>
          </Box>
        }
        action={
          <Box display="flex" flexDirection="row" gap={1} alignItems="center">
            {expanded && (
              <ButtonGroup size="small" variant="outlined" color="primary">
                <Tooltip title="Format JSON">
                  <IconButton disabled={!canEdit} onClick={() => formatJson(2)} size="small">
                    <FormatIndentIncreaseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Discard Changes">
                  <IconButton disabled={!canEdit} onClick={handleDiscard} size="small">
                    <RestoreIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </ButtonGroup>
            )}
            {expanded && (
              <>
                {isTestEditor && tab === 0 && (
                  <Button variant="contained" color="primary" disabled={!canEdit || actualRegenLoading} onClick={() => setOpenConfirmationDialog(true)} size="small" sx={{ marginLeft: 1, width: '150px' }}>
                    {actualRegenLoading ? (
                      <Box display="flex" alignItems="center" gap={1} color={'var(--common-white)'}>
                        <CircularProgress size={12} color="inherit" />
                        Saving...
                      </Box>
                    ) : (
                      'Save Actual JSON'
                    )}
                  </Button>
                )}
              </>
            )}
            <IconButton onClick={() => setExpanded((prev) => !prev)} size="small">
              {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
        }
      />
      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <CardContent>
          {isTestEditor ? (
            <>
              <Tabs
                value={tab}
                onChange={(_e, newValue) => setTab(newValue)}
                sx={{
                  padding: 0.5,
                  marginBottom: 2,
                  bgcolor: 'var(--grey-200)',
                  display: 'flex',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  width: '20rem',
                  borderRadius: '10px',
                  color: 'var(--primary-dark)',
                  '& .MuiTabs-indicator': { display: 'none' },
                }}
              >
                <Tab
                  label="Extracted Json"
                  onClick={() => setTab(0)}
                  sx={{
                    borderRadius: '5px',
                    minHeight: '2rem',
                    minWidth: '4.5rem',
                    bgcolor: tab === 0 ? 'var(--common-white)' : 'var(--grey-200)',
                    margin: 0.2,
                  }}
                />
                <Tab
                  label="Raw Json"
                  onClick={() => setTab(1)}
                  sx={{
                    borderRadius: '5px',
                    minHeight: '2rem',
                    minWidth: '9rem',
                    bgcolor: tab === 1 ? 'var(--common-white)' : 'var(--grey-200)',
                    margin: 0.2,
                  }}
                />
              </Tabs>

              {tab === 0 ? (
                <Box
                  sx={{
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    height: editorHeight,
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <Editor
                    key="extracted-json-editor"
                    height="100%"
                    defaultLanguage="json"
                    value={extractionContent}
                    onChange={(val) => handleEditorChange(val, true)}
                    options={{
                      minimap: { enabled: false },
                      readOnly: !canEdit,
                    }}
                  />
                </Box>
              ) : (
                <Box
                  sx={{
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    height: editorHeight,
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <Editor
                    key="raw-json-editor"
                    height="100%"
                    defaultLanguage="json"
                    value={editorContent}
                    onChange={(val) => handleEditorChange(val, false)}
                    options={{
                      minimap: { enabled: false },
                      readOnly: true, // Make the raw JSON read-only
                    }}
                  />
                </Box>
              )}
            </>
          ) : (
            <Box
              sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                height: editorHeight,
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <Editor
                key="single-json-editor"
                height="100%"
                defaultLanguage="json"
                value={editorContent}
                onChange={(val) => handleEditorChange(val, false)}
                options={{
                  minimap: { enabled: false },
                  readOnly: !canEdit,
                }}
              />
            </Box>
          )}
        </CardContent>
      </Collapse>
      <ConfirmationDialog
        open={openConfirmationDialog}
        title="Discard Changes"
        isRejection={true}
        needNoComment={true}
        description="Please check the fields in RAW JSON and Extracted JSON. If you save this the changes can not be undone"
        onConfirm={() => {
          handleSaveActualJson();
          setOpenConfirmationDialog(false);
        }}
        onClose={() => setOpenConfirmationDialog(false)}
      />
    </Card>
  );
};

export default JsonEditor;
