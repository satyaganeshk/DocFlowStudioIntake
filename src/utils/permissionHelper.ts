import { RoleEntity } from '../models/UserModel';

/**
 * Check if a user has a specific permission
 * @param roleEntity - The user's role entity with permissions
 * @param action - The permission action to check
 * @returns true if the user has the permission or has adminAccess
 */
export const hasPermission = (roleEntity: RoleEntity | undefined | null, action: string): boolean => {
  // console.log('✅ [permissionHelper] Checking permission:', action, 'for role:', roleEntity?.roleCode);

  if (!roleEntity) {
    // console.log('❌ [permissionHelper] No roleEntity found');
    return false;
  }

  // Check for adminAccess permission first - it grants all permissions
  const adminAccess = roleEntity.permissions.find((p) => p.action === 'adminAccess');
  // console.log('✅ [permissionHelper] Admin access permission:', adminAccess);

  if (adminAccess && adminAccess.allowed) {
    // console.log('✅ [permissionHelper] Admin access granted - returning true for', action);
    return true;
  }

  // Check for the specific permission
  const permission = roleEntity.permissions.find((p) => p.action === action);
  // console.log('✅ [permissionHelper] Specific permission found:', permission);

  const result = permission ? permission.allowed : false;
  // console.log('✅ [permissionHelper] Final result for', action, ':', result);
  return result;
};

/**
 * Check if user has any of the provided permissions
 * @param roleEntity - The user's role entity with permissions
 * @param actions - Array of permission actions to check
 * @returns true if the user has any of the permissions or has adminAccess
 */
export const hasAnyPermission = (roleEntity: RoleEntity | undefined | null, actions: string[]): boolean => {
  if (!roleEntity) {
    return false;
  }

  // Check for adminAccess permission first
  const adminAccess = roleEntity.permissions.find((p) => p.action === 'adminAccess');
  if (adminAccess && adminAccess.allowed) {
    return true;
  }

  // Check if user has any of the specified permissions
  return actions.some((action) => {
    const permission = roleEntity.permissions.find((p) => p.action === action);
    return permission ? permission.allowed : false;
  });
};

/**
 * Check if user has all of the provided permissions
 * @param roleEntity - The user's role entity with permissions
 * @param actions - Array of permission actions to check
 * @returns true if the user has all of the permissions or has adminAccess
 */
export const hasAllPermissions = (roleEntity: RoleEntity | undefined | null, actions: string[]): boolean => {
  if (!roleEntity) {
    return false;
  }

  // Check for adminAccess permission first
  const adminAccess = roleEntity.permissions.find((p) => p.action === 'adminAccess');
  if (adminAccess && adminAccess.allowed) {
    return true;
  }

  // Check if user has all of the specified permissions
  return actions.every((action) => {
    const permission = roleEntity.permissions.find((p) => p.action === action);
    return permission ? permission.allowed : false;
  });
};

/**
 * Check if user has admin access
 * @param roleEntity - The user's role entity with permissions
 * @returns true if the user has adminAccess permission
 */
export const hasAdminAccess = (roleEntity: RoleEntity | undefined | null): boolean => {
  return hasPermission(roleEntity, 'adminAccess');
};

/**
 * Get all allowed permissions for a user
 * @param roleEntity - The user's role entity with permissions
 * @returns Array of permission actions that are allowed
 */
export const getAllowedPermissions = (roleEntity: RoleEntity | undefined | null): string[] => {
  if (!roleEntity) {
    return [];
  }

  return roleEntity.permissions.filter((p) => p.allowed).map((p) => p.action);
};
