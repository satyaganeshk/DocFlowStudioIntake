import React, { useEffect, useState } from 'react';
import { Box, Fade, Typography } from '@mui/material';
import ViewInArOutlinedIcon from '@mui/icons-material/ViewInArOutlined';
import { styles } from './styles';
import { NOTIFICATION_DURATION_MS, NotificationPayload } from './constants';

interface Props {
  notification: NotificationPayload | null;
}

const Notification: React.FC<Props> = ({ notification }) => {
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    if (!notification) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), NOTIFICATION_DURATION_MS);
    return () => clearTimeout(timer);
  }, [notification]);

  if (!visible || !notification) return null;

  return (
    <Fade in={visible}>
      <Box sx={styles.container}>
        <ViewInArOutlinedIcon sx={styles.icon} />
        <Typography sx={styles.text}>{notification.message}</Typography>
      </Box>
    </Fade>
  );
};

export default Notification;
