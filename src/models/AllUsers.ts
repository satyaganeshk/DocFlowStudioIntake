import { UserRoles } from '../store/useStore';
import { StateList } from './StatesList';
import { RoleEntity } from './UserModel';

export type UserStatus = 'Active' | 'Inactive';

export interface AllUsersModel {
  uId: string;
  name: string;
  role: RoleEntity[]; // Can be single role or array of roles or role entities
  roles?: UserRoles[] | RoleEntity[]; // Optional field for multiple roles (for backward compatibility)
  roleEntities?: RoleEntity[]; // Full role details when provided
  rolesUIds?: string[];
  currentRole?: UserRoles; // Currently active role
  registeredOn: string;
  email: string;
  stateList: StateList[];
  status?: UserStatus; // User status: 'Active' or 'Inactive'
}

export interface UserUpdateModel {
  uId: string;
  rolesUIds: string[]; // Send role uIds
  stateList: StateList[];
}

export interface InviteUser {
  email: string;
  name?: string;
  rolesUIds: string[];
  assignedStates?: StateList[];
}

export interface InvitedUsers {
  uId: string;
  role: string | string[] | RoleEntity[];
  email: string;
  status: string;
  invitedBy: string;
  assignedStates: StateList[];
  invitedByName: string;
  roleEntities?: RoleEntity[];
  rolesUIds?: string[];
}

export interface UpdateUserStatusModel {
  uId: string;
  status: UserStatus;
}
