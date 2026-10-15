// src/utils/localStorageHelper.ts
export class LocalStorageHelper {
  private static readonly ACCESS_TOKEN_KEY = 'okta_access_token';
  private static readonly USER_ROLE_KEY = 'user_role';
  static OKTA_USER_INFO_KEY = 'oktaUserInfo';
  static USER_DETAILS_FETCHED_KEY = 'userDetailsFetched';
  static IS_FETCHING_KEY = 'isUserDetailsFetching';

  static setAccessToken(token: string): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, token);
  }

  static getAccessToken(): string {
    return localStorage.getItem(this.ACCESS_TOKEN_KEY) || '';
  }

  static clearAccessToken(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
  }

  static setUserRole(role: string): void {
    localStorage.setItem(this.USER_ROLE_KEY, role);
  }

  static getUserRole(): string | null {
    return localStorage.getItem(this.USER_ROLE_KEY);
  }

  static clearUserRole(): void {
    localStorage.removeItem(this.USER_ROLE_KEY);
  }

  // Multiple roles support
  private static readonly USER_ROLES_KEY = 'user_roles';
  private static readonly CURRENT_ROLE_KEY = 'current_role';

  static setUserRoles(roles: string[]): void {
    localStorage.setItem(this.USER_ROLES_KEY, JSON.stringify(roles));
  }

  static getUserRoles(): string[] {
    const roles = localStorage.getItem(this.USER_ROLES_KEY);
    return roles ? JSON.parse(roles) : [];
  }

  static setCurrentRole(role: string): void {
    localStorage.setItem(this.CURRENT_ROLE_KEY, role);
  }

  static getCurrentRole(): string | null {
    return localStorage.getItem(this.CURRENT_ROLE_KEY);
  }

  static clearUserRoles(): void {
    localStorage.removeItem(this.USER_ROLES_KEY);
    localStorage.removeItem(this.CURRENT_ROLE_KEY);
  }

  static clearAll(): void {
    // Preserve SkySlope data (as per user requirement)
    const skyslopeData = localStorage.getItem('skyslope-form-data');

    // Get all keys before clearing
    const allKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        allKeys.push(key);
      }
    }

    // Clear all localStorage keys except skyslope-form-data
    allKeys.forEach((key) => {
      if (key !== 'skyslope-form-data') {
        localStorage.removeItem(key);
      }
    });

    // Restore SkySlope data if it exists
    if (skyslopeData) {
      localStorage.setItem('skyslope-form-data', skyslopeData);
    }

    console.log('LocalStorage cleared, preserved skyslope-form-data');
  }

  static getRequestType(): string {
    return 'post';
  }

  static getCachedUserInfo = <T>(): T | null => {
    const cached = sessionStorage.getItem(LocalStorageHelper.OKTA_USER_INFO_KEY);
    return cached ? JSON.parse(cached) : null;
  };

  // Clears cached user info from sessionStorage
  static clearCachedUserInfo = (): void => {
    sessionStorage.removeItem(LocalStorageHelper.OKTA_USER_INFO_KEY);
  };

  static cacheUserInfo = <T>(userInfo: T): void => {
    sessionStorage.setItem(LocalStorageHelper.OKTA_USER_INFO_KEY, JSON.stringify(userInfo));
  };

  /**
   * User Details Tracking Functions
   * These functions track whether user details have been fetched from API
   */

  /**
   * Checks if user details have been fetched for a given user ID
   * @param userId Okta user ID to check
   * @returns boolean indicating if details were fetched
   */
  static isUserDetailsFetched = (userId: string): boolean => {
    return sessionStorage.getItem(LocalStorageHelper.USER_DETAILS_FETCHED_KEY) === userId;
  };

  /**
   * Marks user details as fetched for a given user ID
   * @param userId Okta user ID to mark as fetched
   */
  static markUserDetailsFetched = (userId: string): void => {
    sessionStorage.setItem(LocalStorageHelper.USER_DETAILS_FETCHED_KEY, userId);
  };

  /**
   * Clears user details tracking from sessionStorage
   */
  static clearUserDetailsTracking = (): void => {
    sessionStorage.removeItem(LocalStorageHelper.USER_DETAILS_FETCHED_KEY);
    sessionStorage.removeItem(LocalStorageHelper.IS_FETCHING_KEY);
  };

  /**
   * Fetching State Management Functions
   * These functions manage the state of user details fetching
   */

  /**
   * Checks if user details are currently being fetched
   * @returns boolean indicating if fetch is in progress
   */
  static isCurrentlyFetching = (): boolean => {
    return sessionStorage.getItem(LocalStorageHelper.IS_FETCHING_KEY) === 'true';
  };

  /**
   * Sets the current fetching state
   * @param fetching boolean indicating if fetch is in progress
   */
  static setFetchingState = (fetching: boolean): void => {
    if (fetching) {
      sessionStorage.setItem(LocalStorageHelper.IS_FETCHING_KEY, 'true');
    } else {
      sessionStorage.removeItem(LocalStorageHelper.IS_FETCHING_KEY);
    }
  };

  /**
   * URL Storage Functions
   * These functions handle storing/retrieving the original URL for redirects
   */

  /**
   * Stores the original URL in sessionStorage
   * @param url URL to store
   */
  static storeOriginalUrl = (url: string): void => {
    sessionStorage.setItem('originalUrl', url);
  };

  /**
   * Retrieves the original URL from sessionStorage
   * @returns Stored URL or '/' if not found
   */
  static getOriginalUrl = (): string => {
    return sessionStorage.getItem('originalUrl') || '/';
  };
}
