import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { StateModel } from '../models/StateModel';
import { getAllStates } from '../functions/stateFunctions/getAllStates';
import { DocumentTypesModel } from '../models/DocumentTypesModel';
import { getAllPdfDocumentTypesByStateUId } from '../functions/documentFunctions/getAllPdfDocumentTypes';
import { getAllDocumentVersionsByTypeUId } from '../functions/versionFunctions/getAllDocumentVersions';
import { DocumentVersionModel } from '../models/DocumentVersionModel';
import { getPages } from '../functions/pageFunctions/getPageById';
import { VersionPageModel } from '../models/VersionPageModel';
import { RoleEntity, UserDetailsModel, UserDetailsReqModel } from '../models/UserModel';
import { getUserByOktaId } from '../functions/userFunctions/getUserByOktaId';
import { getAllUsers } from '../functions/userFunctions/getAllUsers';
import { AllUsersModel, InvitedUsers } from '../models/AllUsers';
import { getAllStatesByUserID } from '../functions/stateFunctions/getAllStatesByUserId';
import { getAllInvitedUsers } from '../functions/userFunctions/getAllInvitedUsers';
import { PromptsResponse } from '../models/promptsModel';
import { getallPrompts } from '../functions/promptFunctions/getallPrompts';
import { getUniversalJSONById } from '../functions/jsonFunctions/getUniversalJSONById';
import { LocalStorageHelper } from '../utils/localStorageHelper';
import { getAllEscalations } from '../functions/escalationFunctions/getAllEscalations';
import { getTabSpecificStorageKey } from '../utils/tabStorageHelper';
import { AppConstants } from '../constants/appConstants';
import { hasPermission as hasPermissionHelper } from '../utils/permissionHelper';

export type DocumentStatus = 'new' | 'ready-for-cca' | 'ready-for-dev' | 'requested-changes' | 'model_json_extracted' | 'fewShot_json_processing' | 'complete' | 'sync-to-dev' | 'sync-to-qa' | 'sync-to-prod' | 'Escalated' | 'Testing' | 'InProgress' | 'Ready-For-Production' | 'Training' | 'Esclated' | 'Inactive' | string;

// Allow dynamic role names from backend
export type UserRoles = string;

const toRoleName = (role: any): UserRoles => {
  if (!role) return 'unassigned';
  if (typeof role === 'string') return role;
  if (typeof role === 'object') {
    return role.roleName || role.roleShortForm || role.roleCode || 'unassigned';
  }
  return 'unassigned';
};

const toRoleNames = (rolesInput: any): UserRoles[] => {
  if (!rolesInput) return [];
  const list = Array.isArray(rolesInput) ? rolesInput : [rolesInput];
  return list.map((role) => toRoleName(role)).filter(Boolean);
};

// Global State (shared across all tabs)
interface GlobalState {
  userFromApi: UserDetailsModel | null;
  states: StateModel[];
  users: AllUsersModel[];
  invitedUsers: InvitedUsers[];
  prompts: PromptsResponse | null;
  validation_Rules: string[];
  isLoading: boolean;
  error: string | null;
  isFetchingUsers: boolean;
  isFetchingUserRoles: boolean;
  isFetchingPrompts: boolean;
  isUserInactive: boolean;

  // Actions
  setUser: (user: UserDetailsModel | null) => void;
  setUsers: (users: AllUsersModel[]) => void;
  setInvitedUsers: (invitedUsers: InvitedUsers[]) => void;
  setStates: (states: StateModel[]) => void;
  setPrompts: (prompts: PromptsResponse | null) => void;
  setValidation_Rules: (validation_Rules: string[]) => void;
  setIsLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  setIsFetchingUsers: (isFetchingUsers: boolean) => void;
  setIsFetchingUserRoles: (isFetchingUserRoles: boolean) => void;
  setIsFetchingPrompts: (isFetchingPrompts: boolean) => void;
  setIsUserInactive: (isUserInactive: boolean) => void;

  fetchUserDetails: (reqBody: UserDetailsReqModel) => Promise<void>;
  changeRole: (role: UserRoles) => Promise<void>;
  fetchStates: (role: UserRoles, id?: string) => Promise<void>;
  fetchAllUsers: () => Promise<void>;
  fetchAllInvitedUsers: () => Promise<void>;
  fetchValidationRules: () => Promise<void>;
  fetchAllPrompts: () => Promise<void>;
  fetchAllStates: () => Promise<void>;

  // Multiple roles support
  getAvailableRoles: () => UserRoles[];
  hasMultipleRoles: () => boolean;

  // Reset global state (for logout)
  resetGlobalState: () => void;
}

// Tab-specific State (isolated per tab)
interface TabState {
  documents: DocumentTypesModel[];
  versions: DocumentVersionModel[];
  pages: VersionPageModel[];
  documentMetadata: any | null;
  currentState: string | null;
  currentStateUid: string | null;
  currentDocumentVersionUid: string | null;
  currentDocument: string | null;
  currentVersion: number | null;
  currentPage: number | 0;
  isLoading: boolean;

  // Actions
  setDocuments: (documents: DocumentTypesModel[]) => void;
  setVersions: (versions: DocumentVersionModel[]) => void;
  setPages: (pages: VersionPageModel[]) => void;
  setCurrentState: (currentState: string | null) => void;
  setCurrentStateUid: (currentStateUid: string) => void;
  setCurrentDocument: (currentDocument: string | null) => void;
  setCurrentVersion: (currentVersion: number | null) => void;
  setCurrentPage: (currentPage: number | 0) => void;  
  setCurrentDocumentVersionUid: (currentDocumentVersionUid: string | null) => void;
  setDocumentMetadata: (documentMetadata: any | null) => void;
  setIsLoading: (isLoading: boolean) => void;

  fetchDocumentTypes: (getPdfDocumentModel: any) => Promise<void>;
  fetchDocumentVersions: (uid: string, stateUId: string) => Promise<void>;
  fetchVersionPages: (uid: string, stateUId: string, pageNumber?: number) => Promise<void>;

  // Reset tab-specific state
  resetTabState: () => void;
}

// Combined interface for backward compatibility
interface AppState extends GlobalState, TabState {}

// Global Store - Shared across all tabs
export const useGlobalStore = create<GlobalState>()(
  persist(
    (set) => ({
      userFromApi: {} as UserDetailsModel,
      users: [] as AllUsersModel[],
      states: [] as StateModel[],
      invitedUsers: [] as InvitedUsers[],
      prompts: null as PromptsResponse | null,
      validation_Rules: [],
      isLoading: false,
      error: null,
      isFetchingUsers: false,
      isFetchingUserRoles: false,
      isFetchingPrompts: false,
      isUserInactive: localStorage.getItem('user_inactive') === 'true', // Check on initialization

      setUser: (userFromApi) => set({ userFromApi }),
      setUsers: (users) => set({ users }),
      setInvitedUsers: (invitedUsers) => set({ invitedUsers }),
      setPrompts: (prompts) => set({ prompts }),
      setStates: (states) => set({ states }),
      setValidation_Rules: (validation_Rules) => set({ validation_Rules }),
      setIsLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),
      setIsFetchingUsers: (isFetchingUsers) => set({ isFetchingUsers }),
      setIsFetchingUserRoles: (isFetchingUserRoles) => set({ isFetchingUserRoles }),
      setIsFetchingPrompts: (isFetchingPrompts) => set({ isFetchingPrompts }),
      setIsUserInactive: (isUserInactive) => set({ isUserInactive }),

      fetchUserDetails: async (reqBody: UserDetailsReqModel) => {
        set({ isLoading: true, isFetchingUsers: true });
        try {
          const data = await getUserByOktaId(reqBody);

          // Check if user is inactive
          const isInactive = data?.status === AppConstants.UserStatus.inactive || data?.status === AppConstants.UserStatus.inactive.toLowerCase();

          if (isInactive) {
            // Clear all localStorage data when user is inactive
            LocalStorageHelper.clearAll();
            LocalStorageHelper.clearUserDetailsTracking();
            LocalStorageHelper.clearCachedUserInfo();

            // Mark user as inactive in localStorage so it persists across refreshes
            localStorage.setItem('user_inactive', 'true');

            set({
              isUserInactive: true,
              isFetchingUsers: false,
              isLoading: false,
            });
            return; // Stop further processing if user is inactive
          }

          // Clear inactive flag if user is active
          localStorage.removeItem('user_inactive');

          if (!data) {
            throw new Error('No user data returned from API');
          }

          // Use backend role entities and role names directly
          const roleEntities: RoleEntity[] = Array.isArray(data.role) ? (data.role as RoleEntity[]) : Array.isArray(data.roleEntities) ? data.roleEntities : [];
          const roleNames = roleEntities.length ? roleEntities.map((r) => toRoleName(r)) : Array.isArray(data.roles) ? data.roles.map((r: any) => toRoleName(r)) : data.roles ? [toRoleName(data.roles)] : [];

          console.log('📦 [useStore] Raw role entities:', roleEntities);
          console.log('📦 [useStore] Role names:', roleNames);
          console.log('📦 [useStore] Data currentRole:', data.currentRole);

          // Determine current role by backend (role entity or name)
          const currentRole: UserRoles = data.currentRole ? toRoleName(data.currentRole) : roleNames[0] || 'unassigned';
          console.log('📦 [useStore] Using currentRole from backend:', currentRole);

          // Pick active role entity based on currentRole
          const activeRoleEntity =
            roleEntities.find((r: any) => {
              const nameMatch = (r.roleName || '').toLowerCase() === currentRole.toLowerCase();
              return nameMatch;
            }) || roleEntities[0];

          console.log('📦 [useStore] Final currentRole:', currentRole);
          console.log('📦 [useStore] Role Entity from API:', activeRoleEntity);

          const finalUserData = {
            ...data,
            roleEntities,
            roleEntity: activeRoleEntity,
            roles: roleNames as UserRoles[],
            role: roleNames as UserRoles[],
            currentRole,
          };
          set({
            userFromApi: finalUserData,
          });

          // Store in localStorage
          LocalStorageHelper.setUserRoles(roleNames as string[]);
          LocalStorageHelper.setCurrentRole(currentRole);
        } catch (error) {
          console.error('Error fetching user:', error);
          set({ error: 'Failed to fetch user details' });
        }
        set({ isFetchingUsers: false, isLoading: false });
      },

      changeRole: async (role: UserRoles) => {
        try {
          let roleChanged = false;
          set((state) => {
            if (!state.userFromApi) {
              throw new Error('No user found to update role.');
            }

            // Check if role is actually changing (normalize currentRole if it's an object)
            let currentRoleString: string = '';
            if (state.userFromApi.currentRole) {
              currentRoleString = toRoleName(state.userFromApi.currentRole);
            } else if (Array.isArray(state.userFromApi.role)) {
              currentRoleString = toRoleName(state.userFromApi.role[0]);
            } else if (state.userFromApi.role) {
              currentRoleString = toRoleName(state.userFromApi.role);
            }
            roleChanged = currentRoleString !== role;

            // Find the matching role entity for the new role (name/shortForm/uId)
            const roleEntities = state.userFromApi.roleEntities || [];
            const normalizedRole = role.toLowerCase();
            const newRoleEntity = roleEntities.find((r) => {
              const nameMatch = (r.roleName || '').toLowerCase() === normalizedRole;
              const shortMatch = (r.roleShortForm || '').toLowerCase() === normalizedRole;
              const idMatch = (r.uId || '').toLowerCase() === normalizedRole;
              return nameMatch || shortMatch || idMatch;
            });

            const updatedUser = {
              ...state.userFromApi,
              role, // Keep for backward compatibility
              currentRole: role, // Set the current active role
              roleEntity: newRoleEntity || state.userFromApi.roleEntity, // Update active role entity
            };

            // Update localStorage with new role
            LocalStorageHelper.setUserRole(role);
            LocalStorageHelper.setCurrentRole(role);

            return { userFromApi: updatedUser };
          });

          // Call getAllEscalations and refresh states only if role actually changed and not unassigned
          if (roleChanged && role !== 'unassigned') {
            try {
              await getAllEscalations(role);
            } catch (error) {
              console.error('Error fetching escalations after role change:', error);
            }

            try {
              const state = useGlobalStore.getState();
              const userId = state.userFromApi?.uId;
              if (userId) {
                await state.fetchStates(role, userId);
              }
            } catch (error) {
              console.error('Error fetching states after role change:', error);
            }
          }
        } catch (error) {
          console.error('Error updating role:', error);
          set({ error: 'Failed to update user role' });
        }
      },

      // Helper function to get available roles for a user
      getAvailableRoles: (): UserRoles[] => {
        const state = useGlobalStore.getState();
        if (!state.userFromApi) return [];

        const roles = state.userFromApi.roleEntities && state.userFromApi.roleEntities.length ? state.userFromApi.roleEntities.map((r) => toRoleName(r)) : state.userFromApi.role ? toRoleNames(state.userFromApi.role) : state.userFromApi.roles ? toRoleNames(state.userFromApi.roles) : state.userFromApi.currentRole ? [toRoleName(state.userFromApi.currentRole)] : [];

        // Filter out "unassigned" if there are other roles available
        const rolesWithoutUnassigned = roles.filter((r) => r && r.toLowerCase() !== 'unassigned');

        // If we have other roles, return them without "unassigned"
        // Otherwise, return all roles (including unassigned if it's the only one)
        return rolesWithoutUnassigned.length > 0 ? rolesWithoutUnassigned : roles;
      },

      // Helper function to check if user has multiple roles
      hasMultipleRoles: (): boolean => {
        const state = useGlobalStore.getState();
        if (!state.userFromApi) return false;

        const roles = state.userFromApi.roleEntities && state.userFromApi.roleEntities.length ? state.userFromApi.roleEntities.map((r) => toRoleName(r)) : state.userFromApi.role ? toRoleNames(state.userFromApi.role) : state.userFromApi.roles ? toRoleNames(state.userFromApi.roles) : [];

        // Filter out "unassigned" when counting roles
        const rolesWithoutUnassigned = roles.filter((r) => r && r.toLowerCase() !== 'unassigned');

        // Return true if there are multiple roles (excluding unassigned)
        return rolesWithoutUnassigned.length > 1;
      },

      fetchStates: async (role: UserRoles, id?: string) => {
        // Skip fetching states for unassigned role

        if (role === 'unassigned') {
          set({ states: [] });
          return;
        }

        set({ isLoading: true });
        try {
          // Get the current user state and resolve roleEntity
          const state = useGlobalStore.getState();
          const user = state.userFromApi;

          // Find the roleEntity for the requested role
          const normalizedRole = (role || '').toLowerCase();
          const roleEntity =
            user?.roleEntity?.roleName?.toLowerCase() === normalizedRole || user?.roleEntity?.roleShortForm?.toLowerCase() === normalizedRole || user?.roleEntity?.roleCode?.toLowerCase() === normalizedRole || user?.roleEntity?.uId?.toLowerCase() === normalizedRole
              ? user.roleEntity
              : user?.roleEntities?.find((r) => {
                  const nameMatch = (r.roleName || '').toLowerCase() === normalizedRole;
                  const shortMatch = (r.roleShortForm || '').toLowerCase() === normalizedRole;
                  const codeMatch = (r.roleCode || '').toLowerCase() === normalizedRole;
                  const idMatch = (r.uId || '').toLowerCase() === normalizedRole;
                  return nameMatch || shortMatch || codeMatch || idMatch;
                }) || user?.roleEntities?.[0];

          // Check permission using the helper
          const canAccessAllStates = hasPermissionHelper(roleEntity, 'accessAllStates');
          console.log('🔍 [fetchStates] canAccessAllStates:', canAccessAllStates);

          if (canAccessAllStates) {
            console.log('✅ [fetchStates] Calling getAllStates');
            const response = await getAllStates();
            set({ states: response?.data ?? [] });
          } else {
            console.log('✅ [fetchStates] Calling getAllStatesByUserID with id:', id);
            const data = await getAllStatesByUserID(id ?? '');
            set({ states: Array.isArray(data) ? data : [] });
          }
        } catch (error) {
          console.error('Error fetching states:', error);
          set({ error: 'Failed to fetch states' });
        }
        set({ isLoading: false });
      },

      fetchAllUsers: async () => {
        set({ isFetchingUsers: true });
        try {
          const data: AllUsersModel[] = await getAllUsers();
          set({ users: data });
          set({ isFetchingUsers: false });
        } catch (error) {
          console.error('Error fetching users:', error);
          set({ error: 'Failed to fetch users' });
        }
      },

      fetchAllInvitedUsers: async () => {
        set({ isLoading: true });
        try {
          const data: InvitedUsers[] = await getAllInvitedUsers();
          set({ invitedUsers: data });
        } catch (error) {
          console.error('Error fetching invited users:', error);
          set({ error: 'Failed to fetch invited users' });
        }
        set({ isLoading: false });
      },

      fetchAllPrompts: async () => {
        set({ isFetchingPrompts: true });
        try {
          const data = await getallPrompts();
          set({ prompts: data.data });
        } catch (error) {
          console.error('Error fetching prompts:', error);
          set({ error: 'Failed to fetch prompts' });
        }
        set({ isFetchingPrompts: false });
      },

      fetchAllStates: async () => {
        set({ isLoading: true });
        try {
          const response = await getAllStates();
          set({ states: response?.data ?? [] });
        } catch (error) {
          console.error('Error fetching states:', error);
          set({ error: 'Failed to fetch states' });
        }
        set({ isLoading: false });
      },

      fetchValidationRules: async () => {
        try {
          const responseData = await getUniversalJSONById('validationRules');
          const innerDataArray = responseData.data[0].data;
          set({ validation_Rules: innerDataArray });
        } catch (error) {
          console.error('Error fetching validation rules:', error);
        }
      },

      resetGlobalState: () => {
        // Clear inactive user flag from localStorage
        localStorage.removeItem('user_inactive');

        set({
          userFromApi: {} as UserDetailsModel,
          users: [],
          states: [],
          invitedUsers: [],
          prompts: null,
          validation_Rules: [],
          isLoading: false,
          error: null,
          isUserInactive: false,
        });
      },
    }),
    {
      name: 'global-app-storage',
      partialize: (state) => ({
        userFromApi: state.userFromApi,
        users: state.users,
        states: state.states,
        invitedUsers: state.invitedUsers,
        prompts: state.prompts,
        validation_Rules: state.validation_Rules,
      }),
    }
  )
);

// Tab Store - Isolated per tab
export const useTabStore = create<TabState>()(
  persist(
    (set) => ({
      documents: [] as DocumentTypesModel[],
      versions: [],
      pages: [],
      currentState: null,
      currentStateUid: null,
      currentDocument: null,
      currentVersion: null,
      currentDocumentVersionUid: null,
      currentPage: 0,
      documentMetadata: null,
      isLoading: false,

      setDocuments: (documents) => set({ documents }),
      setVersions: (versions) => set({ versions }),
      setPages: (pages) => set({ pages }),
      setCurrentState: (currentState) => set({ currentState }),
      setCurrentStateUid: (currentStateUid) => set({ currentStateUid }),
      setCurrentDocument: (currentDocument) => set({ currentDocument }),
      setCurrentVersion: (currentVersion) => set({ currentVersion }),
      setCurrentPage: (currentPage) => set({ currentPage }),
      setCurrentDocumentVersionUid: (currentDocumentVersionUid) => set({ currentDocumentVersionUid }),
      setDocumentMetadata: (documentMetadata) => set({ documentMetadata }),
      setIsLoading: (isLoading) => set({ isLoading }),

      fetchDocumentTypes: async (payload: {
        page: number;
        pageSize: number;
        Searchquery: string;
        filter: {
          uId: string;
        };
      }) => {
        set({ isLoading: true });
        try {
          const data: DocumentTypesModel[] = await getAllPdfDocumentTypesByStateUId(payload);
          set({ currentStateUid: payload.filter.uId });
          set({ documents: Array.isArray(data) ? data : [] });
        } catch (error) {
          console.error('Error fetching documents:', error);
          set({ documents: [] });
        }
        set({ isLoading: false });
      },

      fetchDocumentVersions: async (uid: string, stateUId: string) => {
        set({ isLoading: true });
        try {
          const data: DocumentVersionModel[] = await getAllDocumentVersionsByTypeUId(uid, stateUId);
          set({ versions: data });
        } catch (error) {
          console.error('Error fetching document versions:', error);
        }
        set({ isLoading: false });
      },

      fetchVersionPages: async (uid: string, stateUId: string, pageNumber?: number) => {
        set({ isLoading: true });
        try {
          const data: VersionPageModel[] = await getPages(uid, stateUId, pageNumber);

          const modifiedData = data.map((page) => ({
            ...page,
            modifiedJsonBody: (() => {
              try {
                return JSON.parse(page.vRJson);
              } catch (e) {
                console.warn('Failed to parse jsonBody for page:', page.uId);
                return {};
              }
            })(),
            modifiedValidationResult: (() => {
              try {
                if (page.validationResult) {
                  const data = page.validationResult?.split('```')[0];
                  return JSON.parse(data);
                } else {
                  return {};
                }
              } catch (e) {
                console.warn('Failed to parse jsonBody for page:', page.uId);
                return {};
              }
            })(),
          }));
          set({ currentDocumentVersionUid: uid });
          set({ pages: modifiedData });
        } catch (error) {
          console.error('Error fetching document versions:', error);
        }
        set({ isLoading: false });
      },

      resetTabState: () => {
        set({
          documents: [],
          versions: [],
          pages: [],
          currentState: null,
          currentStateUid: null,
          currentDocument: null,
          currentVersion: null,
          currentDocumentVersionUid: null,
          currentPage: 0,
          documentMetadata: null,
          isLoading: false,
        });
      },
    }),
    {
      name: getTabSpecificStorageKey('tab-document-storage'),
      partialize: (state) => ({
        documents: state.documents,
        versions: state.versions,
        pages: state.pages,
        currentState: state.currentState,
        currentStateUid: state.currentStateUid,
        currentDocument: state.currentDocument,
        currentVersion: state.currentVersion,
        currentDocumentVersionUid: state.currentDocumentVersionUid,
        currentPage: state.currentPage,
        documentMetadata: state.documentMetadata,
      }),
    }
  )
);

// Backward compatibility: Combined store hook
export const useStore = (): AppState => {
  const globalStore = useGlobalStore();
  const tabStore = useTabStore();

  return {
    ...globalStore,
    ...tabStore,
    // Add a combined reset method
    resetState: () => {
      tabStore.resetTabState();
    },
  } as AppState;
};
