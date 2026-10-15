import { useMemo } from 'react';
import { useGlobalStore } from '../store/useStore';
import { hasPermission, hasAnyPermission, hasAllPermissions, hasAdminAccess, getAllowedPermissions } from '../utils/permissionHelper';

// Matches CommonCredentials.LeadBtaRoleName in the API repo; not behind a permission flag.
const LEAD_BTA_ROLE_NAME = 'BTA Trainer - Super User';

/**
 * Hook to access permission checking functions
 * @returns Object with permission checking functions
 */
export const usePermissions = () => {
  const userFromApi = useGlobalStore((state) => state.userFromApi);

  // Get roleEntity based on CURRENT active role, not the first role
  const currentRole = userFromApi?.currentRole;
  const roleEntity = useMemo(() => {
    // If we already have a roleEntity set on the user, use it
    if (userFromApi?.roleEntity) {
      return userFromApi.roleEntity;
    }

    const rolesFromUser = (userFromApi?.roleEntities || []) as any[];
    const roleObjects = Array.isArray(rolesFromUser) ? rolesFromUser : [];

    if (roleObjects.length === 0) {
      return null;
    }

    if (!currentRole) {
      return roleObjects[0];
    }

    // Normalize currentRole to string (it might be an object from backend)
    let normalized = '';
    if (typeof currentRole === 'string') {
      normalized = currentRole.toLowerCase();
    } else if (typeof currentRole === 'object') {
      const roleObj = currentRole as any;
      normalized = (roleObj.roleCode || roleObj.roleShortForm || roleObj.roleName || '').toString().toLowerCase();
    }

    const matched = roleObjects.find((role) => (role.roleCode && role.roleCode.toLowerCase() === normalized) || (role.roleShortForm && role.roleShortForm.toLowerCase() === normalized) || (role.roleName && role.roleName.toLowerCase() === normalized) || (role.uId && role.uId.toLowerCase() === normalized));

    return matched || roleObjects[0] || null;
  }, [currentRole, userFromApi]);

  return {
    // Reactive to role switches — unlike a backend-computed per-row field, no refetch needed.
    isBtaTrainer: roleEntity?.roleName?.toLowerCase() === LEAD_BTA_ROLE_NAME.toLowerCase(),

    /**
     * Check if the current user has a specific permission
     * @param action - The permission action to check
     * @returns true if the user has the permission or has adminAccess
     */
    hasPermission: (action: string) => {
      const result = hasPermission(roleEntity, action);
      return result;
    },

    /**
     * Check if the current user has any of the provided permissions
     * @param actions - Array of permission actions to check
     * @returns true if the user has any of the permissions or has adminAccess
     */
    hasAnyPermission: (actions: string[]) => {
      const result = hasAnyPermission(roleEntity, actions);
      return result;
    },

    /**
     * Check if the current user has all of the provided permissions
     * @param actions - Array of permission actions to check
     * @returns true if the user has all of the permissions or has adminAccess
     */
    hasAllPermissions: (actions: string[]) => {
      const result = hasAllPermissions(roleEntity, actions);
      return result;
    },

    /**
     * Check if the current user has admin access
     * @returns true if the user has adminAccess permission
     */
    hasAdminAccess: () => {
      const result = hasAdminAccess(roleEntity);
      return result;
    },

    /**
     * Get all allowed permissions for the current user
     * @returns Array of permission actions that are allowed
     */
    getAllowedPermissions: () => {
      const result = getAllowedPermissions(roleEntity);
      return result;
    },

    /**
     * Get the current user's role entity
     */
    roleEntity,
  };
};
