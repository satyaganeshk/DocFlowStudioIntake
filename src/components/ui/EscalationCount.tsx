import { useState, useRef } from 'react';
import { Box, Typography, Chip, Popper } from '@mui/material';

interface EscalationHistoryItem {
  uId?: string;
  status: string;
  escalatedBy?: string;
  escalatedOn?: string;
  escalationComment?: string;
  resolvedBy?: string;
  resolvedOn?: string;
  jiraCardUrl?: string;
}

interface EscalationCountProps {
  escalationsHistory: EscalationHistoryItem[];
}

const EscalationCount = ({ escalationsHistory }: EscalationCountProps) => {
  const [escalationHistoryOpen, setEscalationHistoryOpen] = useState(false);
  const escalationHistoryAnchorRef = useRef<HTMLDivElement>(null);

  if (!escalationsHistory || escalationsHistory.length === 0) {
    return null;
  }

  // Helper function to format email to name
  const formatEmailToName = (email?: string) => {
    if (!email) return 'N/A';
    return email
      .split('@')[0]
      .split('.')
      .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  };

  return (
    <Box
      ref={escalationHistoryAnchorRef}
      onMouseEnter={() => setEscalationHistoryOpen(true)}
      onMouseLeave={() => setEscalationHistoryOpen(false)}
      sx={{
        position: 'absolute',
        top: -8,
        right: -8,
        backgroundColor: 'error.main',
        color: 'white',
        borderRadius: '50%',
        width: 20,
        height: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '11px',
        fontWeight: 700,
        cursor: 'pointer',
        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
        border: '2px solid white',
      }}
    >
      {escalationsHistory.length}

      {/* Escalation History Popover */}
      <Popper open={escalationHistoryOpen} anchorEl={escalationHistoryAnchorRef.current} placement="bottom-end" sx={{ zIndex: 9999 }}>
        <Box
          sx={{
            bgcolor: 'white',
            border: '1px solid #ccc',
            borderRadius: 2,
            p: 2,
            boxShadow: 3,
            maxWidth: '400px',
            maxHeight: '350px',
            overflow: 'auto',
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
            Escalation History ({escalationsHistory.length})
          </Typography>
          {escalationsHistory.map((esc: EscalationHistoryItem, index: number) => (
            <Box
              key={esc.uId || index}
              sx={{
                mb: 1.5,
                pb: 1.5,
                borderBottom: index < escalationsHistory.length - 1 ? '1px solid #eee' : 'none',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Chip label={esc.status} size="small" color={esc.status === 'Resolved' ? 'success' : esc.status === 'InProgress' ? 'info' : 'warning'} sx={{ fontSize: '10px', height: '20px' }} />
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  #{escalationsHistory.length - index}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ fontSize: '12px' }}>
                <strong>Escalated By:</strong> {formatEmailToName(esc.escalatedBy)}
              </Typography>
              <Typography variant="body2" sx={{ fontSize: '12px' }}>
                <strong>Escalated On:</strong> {esc.escalatedOn ? new Date(esc.escalatedOn).toLocaleString() : 'N/A'}
              </Typography>
              <Typography variant="body2" sx={{ fontSize: '12px' }}>
                <strong>Reason: </strong> {esc.escalationComment ? new Date(esc.escalationComment).toLocaleString() : 'N/A'}
              </Typography>
              {esc.resolvedBy && (
                <Typography variant="body2" sx={{ fontSize: '12px' }}>
                  <strong>Resolved By:</strong> {formatEmailToName(esc.resolvedBy)}
                </Typography>
              )}
              {esc.resolvedOn && (
                <Typography variant="body2" sx={{ fontSize: '12px' }}>
                  <strong>Resolved On:</strong> {new Date(esc.resolvedOn).toLocaleString()}
                </Typography>
              )}
              {esc.jiraCardUrl && (
                <Typography variant="body2" sx={{ fontSize: '12px' }}>
                  <strong>Jira:</strong>{' '}
                  <a href={esc.jiraCardUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2' }}>
                    {esc.jiraCardUrl.split('/').pop()}
                  </a>
                </Typography>
              )}
            </Box>
          ))}
        </Box>
      </Popper>
    </Box>
  );
};

export default EscalationCount;
