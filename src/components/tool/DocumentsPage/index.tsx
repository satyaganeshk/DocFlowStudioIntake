import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { Box, Alert, Button } from '@mui/material';
import MainLayout from '../../layout/Layout';
import VersionListPage from '../VersionListPage';
import { DocumentsTabs, DocumentListPage, DocumentsTab, Notification, NotificationPayload, NewVersionsToReview, TAB_PATH, tabFromPath } from './components';
import { useAllVersionUpgradeProposals } from '../../../functions/versionMismatchFunctions/getAllVersionUpgradeProposals';
import { useGlobalStore } from '../../../store/useStore';
import PageNotFound from '../../ui/PageNotFound';
import LoadingPage from '../../ui/AllSkeletionList';
import { normalizeRoleToString } from '../../../utils/roleHelpers';

const DocumentsPage: React.FC = () => {
  const { stateId, tab, documentId } = useParams<{ stateId: string; tab?: string; documentId?: string }>();
  const navigate = useNavigate();
  const isVersionsView = !!documentId;
  const resolvedTab = isVersionsView ? DocumentsTab.AllDocuments : tabFromPath(tab);
  const activeTab = resolvedTab ?? DocumentsTab.AllDocuments;
  const [notification, setNotification] = useState<NotificationPayload | null>(null);
  const { states, userFromApi, fetchStates, isLoading: statesLoading } = useGlobalStore();
  const hasRequestedStatesRef = useRef(false);
  const [statesFetchFailed, setStatesFetchFailed] = useState(false);

  const requestStates = (user: NonNullable<typeof userFromApi>) => {
    hasRequestedStatesRef.current = true;
    setStatesFetchFailed(false);
    const roleForFetch = normalizeRoleToString(user.roleEntity ?? user.currentRole ?? user.role);
    fetchStates(roleForFetch, user.uId).then(() => {
      if (useGlobalStore.getState().states.length === 0) {
        hasRequestedStatesRef.current = false;
        setStatesFetchFailed(true);
      }
    });
  };

  useEffect(() => {
    if (states.length > 0 || !userFromApi || hasRequestedStatesRef.current) return;
    requestStates(userFromApi);
  }, [states, userFromApi]);

  const statesReady = states.length > 0 || (hasRequestedStatesRef.current && !statesLoading);

  const { data: allMismatchEvents, refetch: refetchMismatchLists } = useAllVersionUpgradeProposals(stateId);
  const pendingEvents = useMemo(() => allMismatchEvents.filter((event) => event.pendingVersionStatus === 'AI-Trained-Pending-Approval'), [allMismatchEvents]);
  const readyToPublishEvents = useMemo(() => allMismatchEvents.filter((event) => event.pendingVersionStatus === 'BTA-Trainer-Approved'), [allMismatchEvents]);
  const rejectedEvents = useMemo(() => allMismatchEvents.filter((event) => event.pendingVersionStatus === 'Rejected'), [allMismatchEvents]);
  const notify = (message: string) => setNotification({ message, id: Date.now() });

  const currentState = states.find((state) => state.uId === stateId);
  const versionMismatchEnabled = !!currentState?.versionMismatchDetectionEnabled;

  const notifiedProposalIdsRef = useRef<string>('');

  useEffect(() => {
    if (pendingEvents.length === 0) return;
    if (activeTab !== DocumentsTab.AllDocuments) return;
    const signature = pendingEvents
      .map((event) => event.pendingVersionUId)
      .sort()
      .join(',');
    if (signature === notifiedProposalIdsRef.current) return;
    notifiedProposalIdsRef.current = signature;
    notify('Version mismatch detected — please check the Pending page in the AI Generated Upgrades tab.');
  }, [pendingEvents, activeTab]);

  const refetchMismatchListsRef = useRef(refetchMismatchLists);
  refetchMismatchListsRef.current = refetchMismatchLists;

  useEffect(() => {
    const interval = setInterval(() => refetchMismatchListsRef.current(), 60000);
    return () => clearInterval(interval);
  }, []);

  if (!isVersionsView && resolvedTab === undefined) {
    return <Navigate to={`/states/${stateId}/${TAB_PATH[DocumentsTab.AllDocuments]}`} replace />;
  }

  if (!isVersionsView && activeTab === DocumentsTab.NewVersionsToReview && statesFetchFailed) {
    return (
      <MainLayout>
        <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" gap={2} height="60vh">
          <Alert severity="error">Failed to load state information. Please try again.</Alert>
          <Button variant="outlined" disabled={statesLoading} onClick={() => userFromApi && requestStates(userFromApi)}>
            Retry
          </Button>
        </Box>
      </MainLayout>
    );
  }

  if (!isVersionsView && activeTab === DocumentsTab.NewVersionsToReview && !statesReady) {
    return <LoadingPage />;
  }

  if (!isVersionsView && activeTab === DocumentsTab.NewVersionsToReview && !versionMismatchEnabled) {
    return <PageNotFound />;
  }

  return (
    <MainLayout>
      <Notification notification={notification} />
      <DocumentsTabs activeTab={activeTab} onChange={(nextTab: DocumentsTab) => navigate(`/states/${stateId}/${TAB_PATH[nextTab]}`)} pendingCount={pendingEvents.length} readyCount={readyToPublishEvents.length} upgradesTabDisabled={!versionMismatchEnabled} />
      {activeTab === DocumentsTab.AllDocuments && (isVersionsView ? <VersionListPage embedded /> : <DocumentListPage />)}
      {activeTab === DocumentsTab.NewVersionsToReview && (
        <NewVersionsToReview pendingData={pendingEvents} readyData={readyToPublishEvents} rejectedData={rejectedEvents} refetch={refetchMismatchLists} notify={notify} />
      )}
    </MainLayout>
  );
};

export default DocumentsPage;
