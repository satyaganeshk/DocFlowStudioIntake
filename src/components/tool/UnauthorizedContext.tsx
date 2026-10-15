import React, { createContext, useEffect, useState } from 'react';
import Unauthorized from '../common/Unauthorized';

interface UnauthorizedContextType {
  unauthorized: boolean;
  setUnauthorized: (value: boolean) => void;
}

const UnauthorizedContext = createContext<UnauthorizedContextType | undefined>(undefined);

interface UnauthorizedProviderProps {
  children: React.ReactNode;
}

const UNAUTHORIZED_EVENT = 'unauthorized';

export const UnauthorizedProvider: React.FC<UnauthorizedProviderProps> = ({ children }) => {
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    const handleUnauthorized = () => setUnauthorized(true);
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  if (unauthorized) {
    return <Unauthorized />;
  }

  return <UnauthorizedContext.Provider value={{ unauthorized, setUnauthorized }}>{children}</UnauthorizedContext.Provider>;
};
