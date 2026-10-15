import React, { createContext, useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { findAccountByCredentials, findAccountByOktaId } from '../../mockData/mockDb';
import { simulateLatency, makeFakeAccessToken } from '../../mockData/utils';
import { UserDetailsReqModel } from '../../models/UserModel';
import { useGlobalStore } from '../../store/useStore';
import { LocalStorageHelper } from '../../utils/localStorageHelper';
import { clearAllTabStorageOnLogout } from '../../utils/tabStorageHelper';
import InactiveUser from '../common/InactiveUser';

const DEMO_SESSION_KEY = 'demo_session_okta_id';

interface DemoUserClaims {
  sub: string;
  name: string;
  email: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  isTokenLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  user: DemoUserClaims | null;
  getAccessToken: () => string | null;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  isLoading: true,
  isTokenLoading: false,
  login: async () => false,
  logout: () => {},
  user: null,
  getAccessToken: () => null,
});

/**
 * AuthProvider for the DocFlow Studio demo. There is no real identity provider — `login`
 * checks the submitted credentials against the seeded demo accounts (src/mockData) and, on a
 * match, feeds that account's oktaId into the same `fetchUserDetails` store flow the real app
 * uses after an Okta round-trip, so every downstream role/permission consumer is unchanged.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<DemoUserClaims | null>(null);

  const navigate = useNavigate();
  const { fetchUserDetails, resetGlobalState, isUserInactive } = useGlobalStore();

  const fetchUserFromApi = async (reqBody: UserDetailsReqModel) => {
    if (localStorage.getItem('user_inactive') === 'true') return;
    await fetchUserDetails(reqBody);
  };

  // Restore a previous demo session on reload.
  useEffect(() => {
    const restore = async () => {
      setIsLoading(true);
      const oktaId = localStorage.getItem(DEMO_SESSION_KEY);
      const account = oktaId ? findAccountByOktaId(oktaId) : undefined;
      if (account) {
        const claims: DemoUserClaims = { sub: account.user.oktaId, name: account.user.name, email: account.user.email };
        setUser(claims);
        setIsAuthenticated(true);
        await fetchUserFromApi({ oktaId: claims.sub, name: claims.name, email: claims.email });
      }
      setIsLoading(false);
    };
    restore();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    await simulateLatency(300, 600);
    const account = findAccountByCredentials(username, password);
    if (!account) {
      setIsLoading(false);
      return false;
    }

    const claims: DemoUserClaims = { sub: account.user.oktaId, name: account.user.name, email: account.user.email };
    localStorage.setItem(DEMO_SESSION_KEY, claims.sub);
    LocalStorageHelper.setAccessToken(makeFakeAccessToken(claims.sub));
    setUser(claims);
    setIsAuthenticated(true);
    await fetchUserFromApi({ oktaId: claims.sub, name: claims.name, email: claims.email });
    setIsLoading(false);
    return true;
  };

  const getAccessToken = () => LocalStorageHelper.getAccessToken();

  const logout = () => {
    resetGlobalState();
    clearAllTabStorageOnLogout();
    LocalStorageHelper.clearAll();
    localStorage.removeItem(DEMO_SESSION_KEY);
    localStorage.removeItem('user_inactive');

    setIsAuthenticated(false);
    setUser(null);
    navigate('/login/callback');
  };

  if (isUserInactive) {
    return <InactiveUser />;
  }

  return <AuthContext.Provider value={{ isAuthenticated, isLoading, isTokenLoading: false, login, logout, user, getAccessToken }}>{children}</AuthContext.Provider>;
};

export const UseAuth = () => useContext(AuthContext);
