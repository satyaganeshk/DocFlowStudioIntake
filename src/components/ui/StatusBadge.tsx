import React, { useState, useRef, useEffect } from 'react';
import { DocumentStatus } from '../../store/useStore';
import { Box, Typography, Tooltip, IconButton, Popper } from '@mui/material';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import GradingRoundedIcon from '@mui/icons-material/GradingRounded';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import ModelTrainingOutlinedIcon from '@mui/icons-material/ModelTrainingOutlined';
import VerifiedIcon from '@mui/icons-material/Verified';
import { DocumentScanner, CheckCircle, Star, Sync, Code, ModelTraining, VisibilitySharp, BlockOutlined } from '@mui/icons-material';

interface StatusBadgeProps {
  status: DocumentStatus;
  className?: string;
  showIcon?: boolean;
  tooltipPlacement?: 'top' | 'bottom' | 'left' | 'right';
  variant?: 'default' | 'compact';
  esclatedBy?: string; // Assuming this is a required prop for the escalated status
  esclationComment?: string; // Assuming this is a required prop for the escalated status
  esclatedOn?: string;
  JiraEscationCardLink?: string;
  syncedOn?: string; // Published date for Publish-To-Production status
  isActive?: boolean;
}

interface StatusConfig {
  label: string;
  bgColor: string;
  textColor: string;
  icon: React.ReactElement;
  tooltip?: string;
}

const statusConfig: Record<string, StatusConfig> = {
  new: {
    label: 'New',
    bgColor: 'var(--primary-main)',
    textColor: 'var(--common-white)',
    icon: <DocumentScanner fontSize="small" />,
  },
  'in-progress': {
    label: 'In Progress',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <ModelTraining fontSize="small" />,
  },
  inprogress: {
    label: 'In Progress',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <ModelTraining fontSize="small" />,
  },
  'dev-review': {
    label: 'Dev Review',
    bgColor: 'var(--success-dark)',
    textColor: 'var(--common-white)',
    icon: <CheckCircle fontSize="small" />,
  },
  'cca-review': {
    label: 'CCA Review',
    bgColor: 'var(--primary-main)',
    textColor: 'var(--common-white)',
    icon: <CheckCircle fontSize="small" />,
  },
  'ready-for-cca': {
    label: 'Ready for CCA',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <CheckCircle fontSize="small" />,
  },
  'ready-for-dev': {
    label: 'Ready for Dev',
    bgColor: 'var(--success-dark)',
    textColor: 'var(--common-white)',
    icon: <CheckCircle fontSize="small" />,
  },
  'requested-changes': {
    label: 'Requested Changes',
    bgColor: 'var(--success-light)',
    textColor: 'var(--common-black)',
    icon: <Star fontSize="small" />,
  },
  model_json_extracted: {
    label: 'JSON Created',
    bgColor: 'var(--primary-main)',
    textColor: 'var(--common-white)',
    icon: <Code fontSize="small" />,
  },
  fewshot_json_processing: {
    label: 'Extraction Json Created',
    bgColor: 'var(--primary-light)',
    textColor: 'var(--common-black)',
    icon: <Code fontSize="small" />,
  },
  json_approved: {
    label: 'JSON Approved',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <Code fontSize="small" />,
  },
  complete: {
    label: 'Complete',
    bgColor: 'var(--info-dark)',
    textColor: 'var(--common-white)',
    icon: <CheckCircle fontSize="small" />,
  },
  'sync-to-dev': {
    label: 'Sync to Dev',
    bgColor: 'var(--info-main)',
    textColor: 'var(--common-white)',
    icon: <Sync fontSize="small" />,
  },
  'sync-to-qa': {
    label: 'Sync to QA',
    bgColor: 'var(--primary-dark)',
    textColor: 'var(--common-white)',
    icon: <Sync fontSize="small" />,
  },
  'sync-to-prod': {
    label: 'Sync to Prod',
    bgColor: 'var(--primary-main)',
    textColor: 'var(--common-white)',
    icon: <Sync fontSize="small" />,
  },
  InProgress: {
    label: 'In Progress',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <ModelTraining fontSize="small" />,
  },
  Testing: {
    label: 'Testing',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <GradingRoundedIcon fontSize="small" />,
  },
  Escalated: {
    label: 'Escalated',
    bgColor: 'var(--error-dark)',
    textColor: 'var(--common-white)',
    icon: <BugReportOutlinedIcon fontSize="small" />,
  },
  Esclated: {
    label: 'Escalated',
    bgColor: 'var(--error-dark)',
    textColor: 'var(--common-white)',
    icon: <BugReportOutlinedIcon fontSize="small" />,
  },
  'Ready-For-Production': {
    label: 'Ready',
    tooltip: 'Ready For Production',
    bgColor: '#4d9c7c',
    textColor: 'var(--common-white)',
    icon: <DoneAllOutlinedIcon fontSize="small" />,
  },
  'Publish-To-Production': {
    label: 'Published',
    tooltip: 'Published To Production',
    bgColor: '#186e4b',
    textColor: 'var(--common-white)',
    icon: <VerifiedIcon fontSize="small" />,
  },
  Training: {
    label: 'Training',
    tooltip: 'Training',
    bgColor: 'var(--primary-main)',
    textColor: 'var(--common-white)',
    icon: <ModelTrainingOutlinedIcon fontSize="small" />,
  },
  Inactive: {
    label: 'Inactive',
    tooltip: 'Inactive',
    bgColor: 'var(--common-black)',
    textColor: 'var(--common-white)',
    icon: <BlockOutlined fontSize="small" />,
  },
  'Ta-Ready': {
    label: 'TA-Ready',
    tooltip: 'TA-Ready',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <CheckCircle fontSize="small" />,
  },
  'Ta-Training': {
    label: 'TA-Training',
    tooltip: 'TA-Training',
    bgColor: 'var(--primary-main)',
    textColor: 'var(--common-white)',
    icon: <ModelTrainingOutlinedIcon fontSize="small" />,
  },
  'Ta-Testing': {
    label: 'TA-Testing',
    tooltip: 'TA-Testing',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <GradingRoundedIcon fontSize="small" />,
  },
  'AI-Trained-Pending-Approval': {
    label: 'Pending Approval',
    tooltip: 'Doc AI detected a newer version — awaiting BTA Trainer review',
    bgColor: 'var(--common-black)',
    textColor: 'var(--common-white)',
    icon: <DocumentScanner fontSize="small" />,
  },
  'BTA-Trainer-Approved': {
    label: 'Approved',
    tooltip: 'Approved by the BTA Trainer',
    bgColor: 'var(--success-main)',
    textColor: 'var(--common-white)',
    icon: <CheckCircle fontSize="small" />,
  },
  Rejected: {
    label: 'Rejected',
    tooltip: 'Rejected by the BTA Trainer',
    bgColor: 'var(--error-dark)',
    textColor: 'var(--common-white)',
    icon: <BlockOutlined fontSize="small" />,
  },
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '', showIcon = true, tooltipPlacement = 'top', variant = 'default', esclatedBy, esclationComment, esclatedOn, JiraEscationCardLink, syncedOn, isActive }) => {
  const normalizedStatus = status as keyof typeof statusConfig;
  const config: StatusConfig = statusConfig[normalizedStatus] || {
    label: status,
    tooltip: status,
    bgColor: 'var(--grey-300)',
    textColor: 'var(--common-white)',
    icon: <DocumentScanner fontSize="small" />,
  };
  const tooltipTitle = (versionStatus: DocumentStatus) => {
    if (versionStatus === 'Inactive') {
      return 'This Version is marked as INACTIVE This Document no longer exists in Doc AI';
    }
    if (versionStatus === 'Publish-To-Production') {
      return isActive ? 'This Version is marked as ACTIVE and synced to Doc AI' : 'This Version is marked as INACTIVE and waiting for Sync to Doc AI';
    }
    if (versionStatus === 'Ready-For-Production') {
      return 'This Version is marked as READY FOR PRODUCTION and waiting for Sync to Production';
    }
    if (versionStatus === 'Training') {
      return 'Training in progress';
    }
    if (versionStatus === 'Testing') {
      return 'Testing in progress';
    }
    if (versionStatus === 'Escalated') {
      return 'Escalated';
    }
    if (versionStatus === 'InProgress') {
      return 'In Progress';
    }
    if (versionStatus === 'Ta-Ready') {
      return 'This Version is marked as TA-READY and waiting for TA-Training';
    }
    if (versionStatus === 'Ta-Training') {
      return 'This Version is being trained By TA';
    }
    if (versionStatus === 'Ta-Testing') {
      return 'This Version is being tested By TA';
    }
    return '';
  };

  // Info popper state
  const [infoOpen, setInfoOpen] = useState(false);
  const infoAnchorRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Custom click-away handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (infoOpen && popupRef.current && !popupRef.current.contains(event.target as Node) && infoAnchorRef.current && !infoAnchorRef.current.contains(event.target as Node)) {
        setInfoOpen(false);
      }
    };

    if (infoOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [infoOpen]);

  // Note: Removed scroll listener that was closing popup on scroll

  // Add backdrop filter and adjusted styling for overlay contexts
  const isCompact = variant === 'compact';
  const isPublished = normalizedStatus === 'Publish-To-Production';

  const badgeContent = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: isPublished ? 0.5 : 0,
        maxWidth: '100%',
        minWidth: 0,
        className,
      }}
    >
      <Box
        sx={{
          backgroundColor: config.bgColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: showIcon ? 1 : 0,
          borderRadius: '16px',
          padding: isCompact ? '4px 8px' : '4px 12px',
          minWidth: '16px',
          maxWidth: '100%',
          height: isCompact ? '24px' : '36px',
          backdropFilter: 'blur(4px)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
        }}
        className={className}
      >
        {showIcon && (
          <Box sx={{ display: 'flex', color: config.textColor, flexShrink: 0 }}>{config.icon}</Box>
        )}
        <Typography
          sx={{
            color: config.textColor,
            fontSize: isCompact ? '0.7rem' : '0.75rem',
            fontWeight: '600',
            lineHeight: 1,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            minWidth: 0,
          }}
        >
          {config.label}
        </Typography>
        {/* Show info icon for 'Escalated' status */}
        {(normalizedStatus === 'Escalated' || normalizedStatus === 'Esclated') && (
          <>
            <IconButton
              ref={infoAnchorRef}
              size="small"
              sx={{ ml: 1, color: config.textColor }}
              onClick={(e) => {
                setInfoOpen((prev) => !prev);
                e.stopPropagation();
              }}
            >
              <VisibilitySharp fontSize="small" />
            </IconButton>
            <Popper
              open={infoOpen}
              anchorEl={infoAnchorRef.current}
              placement="right"
              onClick={(e) => {
                e.stopPropagation();
              }}
              sx={{
                zIndex: 9999,
              }}
            >
              <Box
                ref={popupRef}
                sx={{
                  position: 'relative',
                  bgcolor: 'white',
                  border: '2px solid black',
                  borderRadius: 2,
                  p: 2,
                  boxShadow: 3,
                  zIndex: 9999,
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    left: '-10px',
                    top: '50%',
                    width: 0,
                    height: 0,
                    borderTop: '10px solid transparent',
                    borderBottom: '10px solid transparent',
                    borderRight: '10px solid black',
                  },
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    left: '-8px',
                    top: '50%',
                    width: 0,
                    height: 0,
                    borderTop: '9px solid transparent',
                    borderBottom: '9px solid transparent',
                    borderRight: '9px solid white',
                  },
                }}
              >
                <Box
                  width="auto"
                  height="auto"
                  maxHeight={'400px'}
                  sx={{
                    overflow: 'auto',
                    // Prevent scroll events from bubbling up
                    '&::-webkit-scrollbar': {
                      width: '8px',
                    },
                    '&::-webkit-scrollbar-track': {
                      background: '#f1f1f1',
                      borderRadius: '4px',
                    },
                    '&::-webkit-scrollbar-thumb': {
                      background: '#888',
                      borderRadius: '4px',
                    },
                    '&::-webkit-scrollbar-thumb:hover': {
                      background: '#555',
                    },
                  }}
                  onScroll={(e) => {
                    // Stop scroll events from propagating
                    e.stopPropagation();
                  }}
                  onMouseDown={(e) => {
                    // Prevent clicks inside the popup from closing it
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    // Prevent clicks inside the popup from closing it
                    e.stopPropagation();
                  }}
                >
                  <Typography variant="body2" sx={{ color: 'black', fontWeight: 'bold' }}>
                    Escalated By Name:{' '}
                    <span style={{ fontWeight: 'normal' }}>
                      {esclatedBy
                        ? esclatedBy
                            .split('@')[0]
                            .split('.')
                            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
                            .join(' ')
                        : 'N/A'}
                    </span>
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'black', mt: 1, fontWeight: 'bold' }}>
                    Escalated On: <span style={{ fontWeight: 'normal' }}>{esclatedOn ? new Date(esclatedOn).toLocaleDateString() : 'N/A'}</span> <br />
                    <br />
                    Escalated By: <span style={{ fontWeight: 'normal' }}>{esclatedBy || 'N/A'}</span>
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'black', mt: 1, fontWeight: 'bold', maxWidth: '500px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
                    Escalation Comment: <span style={{ fontWeight: 'normal' }}>{esclationComment || 'No comment provided'}</span>
                  </Typography>
                  {JiraEscationCardLink && (
                    <Typography variant="body2" sx={{ color: 'black', mt: 1, fontWeight: 'bold' }}>
                      Jira Escalation Card Link:{' '}
                      <span style={{ fontWeight: 'normal', color: 'blue', textDecoration: 'underline' }}>
                        <a href={JiraEscationCardLink} target="_blank" rel="noopener noreferrer">
                          {JiraEscationCardLink}
                        </a>
                      </span>
                    </Typography>
                  )}
                </Box>
              </Box>
            </Popper>
          </>
        )}
      </Box>
      {/* Show published date below the status badge for Publish-To-Production */}
      {(isPublished || normalizedStatus === 'Inactive') && syncedOn && (
        <Typography
          sx={{
            color: 'text.secondary',
            fontSize: isCompact ? '0.65rem' : '0.7rem',
            fontWeight: '500',
            lineHeight: 1,
            mt: 1,
            textAlign: 'center',
          }}
        >
          On -{' '}
          {new Date(syncedOn).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </Typography>
      )}
    </Box>
  );

  return tooltipPlacement ? (
    <Tooltip title={tooltipTitle(normalizedStatus) || `Status: ${config.label}`} placement={tooltipPlacement} arrow>
      {badgeContent}
    </Tooltip>
  ) : (
    badgeContent
  );
};

export default StatusBadge;
