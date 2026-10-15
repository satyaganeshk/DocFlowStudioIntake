import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { RoleEntity, UserDetailsReqModel, UserDetailsModel } from '../../models/UserModel';
import { storeRolesFromApi } from '../../services/permissionService';

export const getUserByOktaId = async (reqBody: UserDetailsReqModel): Promise<UserDetailsModel | undefined> => {
  await simulateLatency();
  const userData = mockApi.getUserByOktaId(reqBody);
  if (!userData) return undefined;

  const roleEntities: RoleEntity[] = userData.roleEntities || [];
  storeRolesFromApi(roleEntities);

  return userData;
};
