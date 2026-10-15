import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button, IconButton, Typography, Box, Tooltip, Paper, TextareaAutosize } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { UpdateTitles } from '../../models/DocumentTypesModel';

type DocumentDialogBoxProps = {
  open: boolean;
  onClose: () => void;
  formData: UpdateTitles;
  title: string;
  onSubmit: (data: UpdateTitles) => void;
};

const DocumentDialogBox: React.FC<DocumentDialogBoxProps> = ({ open, onClose, formData, title, onSubmit }) => {
  const [form, setForm] = useState<UpdateTitles>(formData);

  useEffect(() => {
    if (open) {
      setForm(formData);
    }
  }, [open, formData]);

  // ---------- Subtitles ----------
  const handleSubtitleChange = (index: number, value: string) => {
    const updated = [...form.subTitle];
    updated[index] = value;
    setForm((prev) => ({ ...prev, subTitle: updated }));
  };

  const handleSubtitleBlur = (index: number) => {
    const updated = [...form.subTitle];
    updated[index] = updated[index]?.trim() ?? '';
    setForm((prev) => ({ ...prev, subTitle: updated }));
  };

  const addSubtitle = () => {
    setForm((prev) => ({ ...prev, subTitle: [...prev.subTitle, ''] }));
  };

  const removeSubtitle = (index: number) => {
    setForm((prev) => ({
      ...prev,
      subTitle: prev.subTitle.filter((_, i) => i !== index),
    }));
  };

  // ---------- Possible Titles ----------
  const handlePossibleTitleChange = (index: number, value: string) => {
    const updated = [...form.possibleTitles];
    updated[index] = value;
    setForm((prev) => ({ ...prev, possibleTitles: updated }));
  };

  const addPossibleTitle = () => {
    setForm((prev) => ({
      ...prev,
      possibleTitles: [...prev.possibleTitles, ''],
    }));
  };

  const removePossibleTitle = (index: number) => {
    setForm((prev) => ({
      ...prev,
      possibleTitles: prev.possibleTitles.filter((_, i) => i !== index),
    }));
  };

  const isFormValid = form.title.trim().length > 0;

  const handleSubmit = () => {
    if (isFormValid) {
      const sanitized: UpdateTitles = {
        ...form,
        subTitle: form.subTitle.map((s) => s.trim()),
      };
      onSubmit(sanitized);
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '12px',
          maxHeight: '80vh',
          overflowY: 'auto',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        },
      }}
    >
      <DialogTitle
        sx={{
          fontWeight: 600,
          fontSize: '1.5rem',
          background: `linear-gradient(135deg, var(--primary-dark) 0%, var(--info-light) 100%)`,
          color: 'white',
          borderRadius: '12px 12px 0 0',
          py: 3,
        }}
      >
        Document Details -- {title}
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, backgroundColor: '#fafafa' }}>
        <Paper sx={{ p: 2, mb: 3, border: '1px solid #e9ecef', borderRadius: 2 }}>
          {/* Title */}
          <Box display="flex" gap={3}>
            <TextField label="Document Title" value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} size="small" sx={{ mb: 3, width: '90%' }} />
            <TextField
              label="SLA"
              type="number"
              inputProps={{ min: 0, max: 999 }}
              value={form.sla}
              onChange={(e) => {
                let value = e.target.value;

                // Limit to 3 digits
                if (value.length > 3) return;

                // Remove leading zeros except for "0"
                if (value.length > 1 && value.startsWith('0')) {
                  value = String(Number(value));
                }

                setForm((prev) => ({
                  ...prev,
                  sla: value === '' ? 0 : Number(value),
                }));
              }}
              size="small"
              sx={{ mb: 3, width: '10%' }}
            />
          </Box>

          {/* Possible Titles */}
          <Typography sx={{ mb: 1, fontWeight: 500 }}>Possible Titles</Typography>
          {form.possibleTitles.map((possibleTitle, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 1, mb: 1 }}>
              <TextField fullWidth size="small" placeholder={`Title Option ${index + 1}`} value={possibleTitle} onChange={(e) => handlePossibleTitleChange(index, e.target.value)} />
              <Tooltip title="Remove Title">
                <IconButton onClick={() => removePossibleTitle(index)} sx={{ color: '#dc3545' }}>
                  <RemoveCircleOutlineIcon />
                </IconButton>
              </Tooltip>
            </Box>
          ))}
          <Button onClick={addPossibleTitle} startIcon={<AddCircleOutlineIcon />} sx={{ textTransform: 'none', fontWeight: 500, mb: 3 }}>
            Add Title Option
          </Button>

          {/* Subtitles */}
          <Typography sx={{ mb: 1, fontWeight: 500 }}>Subtitles</Typography>
          {form.subTitle.map((subtitle, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 1, mb: 1 }}>
              <TextField fullWidth size="small" placeholder={`Subtitle ${index + 1}`} value={subtitle} onChange={(e) => handleSubtitleChange(index, e.target.value)} onBlur={() => handleSubtitleBlur(index)} />
              <Tooltip title="Remove Subtitle">
                <IconButton onClick={() => removeSubtitle(index)} sx={{ color: '#dc3545' }}>
                  <RemoveCircleOutlineIcon />
                </IconButton>
              </Tooltip>
            </Box>
          ))}
          <Button onClick={addSubtitle} startIcon={<AddCircleOutlineIcon />} sx={{ textTransform: 'none', fontWeight: 500, mb: 3 }}>
            Add Subtitle
          </Button>

          <Typography sx={{ mb: 1, fontWeight: 500 }}>Subtitle Prompt (Optional)</Typography>

          <TextareaAutosize
            minRows={3}
            maxRows={5}
            placeholder="Enter subtitle prompt here..."
            value={form.subtitlePrompt || ''}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                subtitlePrompt: e.target.value,
              }))
            }
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '4px',
              border: '1px solid #ced4da',
              fontSize: '0.875rem',
            }}
          />
        </Paper>
      </DialogContent>

      <DialogActions sx={{ p: 3, backgroundColor: '#f8f9fa', gap: 2 }}>
        <Button variant="outlined" onClick={onClose} sx={{ borderRadius: '6px' }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={!isFormValid}
          sx={{
            '&:disabled': {
              background: '#e9ecef',
              color: '#6c757d',
            },
          }}
        >
          Save Titles
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DocumentDialogBox;
