import { UserRoles } from '../store/useStore';
import { StateList } from './StatesList';

export interface PermissionModel {
  displayName: string;
  action: string;
  allowed: boolean;
  stateUId?: string;
}

export interface RoleEntity {
  uId?: string;
  roleName: string;
  roleShortForm?: string;
  roleCode?: string;
  stateUId?: string;
  permissions: PermissionModel[];
}

export interface UserDetailsModel {
  uId: string;
  oktaId: string;
  name: string;
  role: UserRoles | UserRoles[] | RoleEntity[]; // support backend role objects
  roles?: UserRoles[] | RoleEntity[]; // multiple roles (strings or objects)
  rolesUIds?: string[]; // backend role ids
  currentRole: UserRoles; // active role code/name
  registeredOn: string;
  email: string;
  status: string;
  stateList: StateList[];
  roleEntity?: RoleEntity; // active role with permissions
  roleEntities?: RoleEntity[]; // all roles with permissions
}

export interface UserDetailsReqModel {
  name: string;
  email: string;
  oktaId: string;
}
