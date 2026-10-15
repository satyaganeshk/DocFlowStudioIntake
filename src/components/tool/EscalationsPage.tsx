import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobalStore } from '../../store/useStore';
import MyEscalation from './MyEscalation';

const EscalationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { userFromApi } = useGlobalStore();

  const handleNavigateToState = (versionUId: string, stateUId: string) => {
    navigate(`/test-editor/${versionUId}/${stateUId}`, { state: { fromEscalations: true } });
  };

  if (!userFromApi) {
    return <div className="text-center text-lg">Loading...</div>;
  }

  return <MyEscalation onNavigateToState={handleNavigateToState} userFromApi={userFromApi} />;
};

export default EscalationsPage;
