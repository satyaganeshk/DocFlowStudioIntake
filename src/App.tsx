import React, { useEffect } from 'react';
import AppRouter from './components/layout/AppRouter';
import ErrorBoundary from './components/tool/ErrorBoundary';
import { initializeTabTracking } from './utils/tabStorageHelper';
import './utils/tabDebugHelper'; // Import to expose debug tools

const App: React.FC = () => {
  // Initialize tab tracking on app mount
  useEffect(() => {
    initializeTabTracking();
    console.log('Tab tracking initialized');
  }, []);

  return (
    <ErrorBoundary>
      <AppRouter />
    </ErrorBoundary>
  );
};

export default App;
