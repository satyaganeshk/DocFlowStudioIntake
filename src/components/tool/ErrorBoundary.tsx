// Updated ErrorBoundary with better debugging
import React from 'react';
import Unauthorized from '../common/Unauthorized';
import { Alert, Button } from '@mui/material';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

const handlereload = () => {
  if (!sessionStorage.getItem('errorBoundaryBackReloaded')) {
    sessionStorage.setItem('errorBoundaryBackReloaded', 'true');
    setTimeout(() => {
      sessionStorage.removeItem('errorBoundaryBackReloaded');
      window.history.back();
      setTimeout(() => window.location.reload(), 300);
    }, 0);
  } else {
    window.location.reload();
  }
};

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, info);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      const error = this.state.error;
      const message = error.message?.toLowerCase() || '';
      // Check for unauthorized errors in multiple ways
      const isUnauthorized = error.name === 'UnauthorizedError' || error.constructor.name === 'UnauthorizedError' || message.includes('unauthorized') || message.includes('session expired') || message.includes('401') || (error as any).status === 401;

      if (isUnauthorized) {
        return <Unauthorized />;
      }
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white bg-opacity-95">
          <div className="max-w-md w-full p-8 bg-red-50 border border-red-200 shadow-lg rounded-lg text-center">
            <h1 className="text-2xl font-bold text-red-700 mb-4">Something went wrong.</h1>
            <p className="text-red-600 mb-4">{error.message}</p>
            <div className="text-sm text-gray-600 mb-4">Error Type: {error.name || error.constructor.name}</div>
            <Alert severity="error" className="mb-6">
              An unexpected error occurred. Please try reloading.
            </Alert>
            <Button variant="contained" color="error" onClick={handlereload}>
              Reload Page
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
