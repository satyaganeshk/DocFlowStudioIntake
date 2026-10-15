import { RoleEntity } from '../models/UserModel';
import { UserRoles } from '../store/useStore';

// Role display mapping
export const roleDisplayNames: Record<string, string> = {
  admin: 'Admin',
  dev: 'Developer',
  cca: 'Compliance Trainer',
  tra: 'Transaction Trainer',
  prod_role: 'Production Support',
  manager: 'Manager',
  unassigned: 'Unassigned',
};

// Function to get display name for a role
export const getRoleDisplayName = (role: UserRoles | string | RoleEntity | undefined | null): string => {
  if (!role) {
    return 'Unassigned';
  }

  if (typeof role !== 'string') {
    return role.roleName || role.roleShortForm || 'Unassigned';
  }

  const normalizedRole = role.toLowerCase();
  return roleDisplayNames[normalizedRole] || role;
};
