import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { RoleEntity } from '../../models/UserModel';

/**
 * Get all role permissions from backend
 * @returns Array of RoleEntity objects
 */
export const getAllRolePermissions = async (): Promise<RoleEntity[]> => {
  await simulateLatency();
  return mockApi.getAllRolePermissions();
};

/**
 * Add a new role permission
 * @param roleData - Role data to add (roleName, roleShortForm, permissions)
 * @returns Created RoleEntity
 */
export const addRolePermission = async (roleData: {
  roleName: string;
  roleShortForm: string;
  permissions: Array<{
    displayName: string;
    action: string;
    allowed: boolean;
    stateUId?: string;
  }>;
}): Promise<RoleEntity> => {
  await simulateLatency();
  return mockApi.addRolePermission(roleData);
};

/**
 * Update an existing role permission
 * @param roleData - Complete role data including uId
 * @returns Updated RoleEntity
 */
export const updateRolePermission = async (roleData: RoleEntity): Promise<RoleEntity> => {
  await simulateLatency();
  return mockApi.updateRolePermission(roleData);
};

/**
 * Delete a role permission by uId
 * @param uId - Role uId to delete
 * @returns Success message
 */
export const deleteRolePermission = async (uId: string): Promise<string> => {
  await simulateLatency();
  return mockApi.deleteRolePermission(uId);
};
