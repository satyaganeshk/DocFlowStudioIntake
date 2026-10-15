import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider';
import HomePage from '../tool/HomePage';
import ProtectedRoute from '../auth/ProtectedRoute';
import DocumentsPage from '../tool/DocumentsPage';
import VersionListPage from '../tool/VersionListPage';
import PageListPage from '../tool/PageListPage';
import PageEditorPage from '../tool/PageEditorPage';
import { SnackbarProvider } from '../ui/SnackbarProvider';
import LoginPage from '../login/login';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../theme';
import { UnauthorizedProvider } from '../tool/UnauthorizedContext';
import ErrorBoundary from '../tool/ErrorBoundary';
import TestValidationResults from '../tool/TestValidationResults';
import PageNotFound from '../ui/PageNotFound';

const AppRouter: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <Router>
        <ErrorBoundary>
          <UnauthorizedProvider>
            <SnackbarProvider>
              <AuthProvider>
                <Routes>
                  {/* Public routes */}
                  <Route path="/login/callback" element={<LoginPage />} />
                  <Route path="*" element={<PageNotFound />} />
                  {/* Private routes */}
                  {/* HomePage routes - handles all tab navigation */}
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/escalations"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/document-training"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/user-management"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/state-access-control"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/manage-prompts"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/publish-sync-dashboard"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/role-management"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/transaction-fields"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/pull-data"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  {/* Document List Route */}
                  <Route
                    path="/states/:stateId"
                    element={
                      <ProtectedRoute>
                        <DocumentsPage />
                      </ProtectedRoute>
                    }
                  />
                  {/* Document List Route, tab-scoped — e.g. /states/:stateId/all-documents */}
                  <Route
                    path="/states/:stateId/:tab"
                    element={
                      <ProtectedRoute>
                        <DocumentsPage />
                      </ProtectedRoute>
                    }
                  />
                  {/* AI Generated Upgrades' Pending/Ready to Publish/Rejected toggle, e.g. /states/:stateId/ai-generated-version-upgrades/pending */}
                  <Route
                    path="/states/:stateId/:tab/:view"
                    element={
                      <ProtectedRoute>
                        <DocumentsPage />
                      </ProtectedRoute>
                    }
                  />
                  {/* Deep link into a proposal's review page, scoped under a toggle view */}
                  <Route
                    path="/states/:stateId/:tab/:view/:versionId"
                    element={
                      <ProtectedRoute>
                        <DocumentsPage />
                      </ProtectedRoute>
                    }
                  />
                  {/* A document's version list, nested under All Documents so the tab bar stays visible. */}
                  <Route
                    path="/states/:stateId/all-documents/:documentId/versions"
                    element={
                      <ProtectedRoute>
                        <DocumentsPage />
                      </ProtectedRoute>
                    }
                  />
                  {/* Version List Route */}
                  <Route
                    path="/documents/:documentId/:stateId"
                    element={
                      <ProtectedRoute>
                        <VersionListPage />
                      </ProtectedRoute>
                    }
                  />
                  {/* Page List Route */}
                  <Route
                    path="/versions/:versionId/pages/:stateId"
                    element={
                      <ProtectedRoute>
                        <PageListPage />
                      </ProtectedRoute>
                    }
                  />
                  {/* Page Editor Route */}
                  <Route
                    path="/pages/:pageId/:currentPageNumber/:currentDisplayedPage"
                    element={
                      <ProtectedRoute>
                        <PageEditorPage />
                      </ProtectedRoute>
                    }
                  />
                  {/* Test Editor Route */}
                  <Route
                    path="/test-editor/:versionId/:stateUId"
                    element={
                      <ProtectedRoute>
                        <TestValidationResults />
                      </ProtectedRoute>
                    }
                  />
                </Routes>
              </AuthProvider>
            </SnackbarProvider>
          </UnauthorizedProvider>
        </ErrorBoundary>
      </Router>
    </ThemeProvider>
  );
};

export default AppRouter;
