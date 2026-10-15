import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography } from '@mui/material';
import { Editor } from '@monaco-editor/react';
import { useSnackbar } from './SnackbarProvider';

interface JsonEditorDialogProps {
  open: boolean;
  onClose: () => void;
  initialData: any;
  title: string;
}

const JsonEditorDialog: React.FC<JsonEditorDialogProps> = ({ open, onClose, initialData, title }) => {
  const [jsonContent, setJsonContent] = useState('');
  const [isValidJson, setIsValidJson] = useState(true);
  const { showSnackbar } = useSnackbar();

  // Update form data when dialog opens with new data
  useEffect(() => {
    if (open && initialData) {
      try {
        const formattedJson = JSON.stringify(initialData, null, 2);
        setJsonContent(formattedJson);
        setIsValidJson(true);
      } catch (error) {
        console.error('Error formatting initial data:', error);
        setJsonContent('');
        setIsValidJson(false);
      }
    }
  }, [open, initialData]);

  const handleEditorChange = (value: string | undefined) => {
    const content = value || '';
    setJsonContent(content);

    // Validate JSON
    try {
      JSON.parse(content);
      setIsValidJson(true);
    } catch (error) {
      setIsValidJson(false);
    }
  };

  const handleSave = () => {
    try {
      const parsedData = JSON.parse(jsonContent);

      // Save to localStorage
      localStorage.setItem('skyslope-form-data', JSON.stringify(parsedData));

      // Dispatch custom event to notify other components
      window.dispatchEvent(new CustomEvent('skyslope-data-updated'));

      showSnackbar('JSON data saved successfully', 'success');
      onClose();
    } catch (error) {
      showSnackbar('Invalid JSON format. Please check your syntax.', 'error');
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          height: '80vh',
          maxHeight: '80vh',
        },
      }}
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">{title}</Typography>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ height: '100%', position: 'relative' }}>
          <Editor
            height="100%"
            defaultLanguage="json"
            value={jsonContent}
            onChange={handleEditorChange}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              wordWrap: 'on',
              automaticLayout: true,
            }}
            theme="vs-light"
          />
          {!isValidJson && (
            <Box
              sx={{
                position: 'absolute',
                top: 10,
                right: 10,
                backgroundColor: 'error.main',
                color: 'white',
                px: 2,
                py: 1,
                borderRadius: 1,
                fontSize: '12px',
              }}
            >
              Invalid JSON
            </Box>
          )}
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} variant="contained" disabled={!isValidJson}>
          Save Changes
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default JsonEditorDialog;
