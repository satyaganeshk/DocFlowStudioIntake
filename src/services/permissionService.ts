import { RoleEntity } from '../models/UserModel';
import { getAllRolePermissions } from '../functions/roleFunctions/allrolesapis';
import { buildPermissionCatalog } from '../constants/permissions';

const ROLE_DATA_KEY = 'rbac_roles_from_api';

/**
 * Persist roles returned from backend for later use
 */
export const storeRolesFromApi = (roles: RoleEntity[] = []): void => {
  try {
    const normalizedRoles = roles.map((role) => ({
      ...role,
      permissions: buildPermissionCatalog(role.permissions || []),
    }));
    localStorage.setItem(ROLE_DATA_KEY, JSON.stringify(normalizedRoles));
  } catch (error) {
    console.error('Error saving roles from API:', error);
  }
};

/**
 * Fetch roles from backend API and store them
 * @returns Array of RoleEntity objects from backend
 */
export const fetchAndStoreRoles = async (): Promise<RoleEntity[]> => {
  try {
    const roles = await getAllRolePermissions();
    storeRolesFromApi(roles);
    return roles;
  } catch (error) {
    console.error('Error fetching roles from backend:', error);
    throw error;
  }
};
