import { RoleEntity } from '../models/UserModel';
import { UserRoles } from '../store/useStore';

/**
 * Extract role code string from various input types
 * Handles: string, RoleEntity object, or array
 */
export const normalizeRoleToString = (role: any): UserRoles | string => {
  if (!role) return 'unassigned';
  
  // If it's already a string, return it
  if (typeof role === 'string') {
    return role.toLowerCase();
  }
  
  // If it's an array, get the first element
  if (Array.isArray(role)) {
    if (role.length === 0) return 'unassigned';
    return normalizeRoleToString(role[0]);
  }
  
  // If it's a RoleEntity object, extract the role code
  if (typeof role === 'object') {
    const roleEntity = role as RoleEntity;
    
    // Try roleCode first
    if (roleEntity.roleCode) {
      return roleEntity.roleCode.toLowerCase();
    }
    
    // Try roleShortForm
    if (roleEntity.roleShortForm) {
      const short = roleEntity.roleShortForm.toLowerCase();
      // Map common short forms to standard role codes
      if (short === 'ps') return 'prod_role';
      if (short === 'ad') return 'admin';
      if (short === 'ma' || short === 'mgr') return 'manager';
      return short;
    }
    
    // Try roleName and infer from it
    if (roleEntity.roleName) {
      const name = roleEntity.roleName.toLowerCase();
      if (name.includes('admin')) return 'admin';
      if (name.includes('prod')) return 'prod_role';
      if (name.includes('manager')) return 'manager';
      if (name.includes('developer')) return 'dev';
      if (name.includes('transaction')) return 'tra';
      if (name.includes('compliance')) return 'cca';
      return name;
    }
  }
  
  return 'unassigned';
};

