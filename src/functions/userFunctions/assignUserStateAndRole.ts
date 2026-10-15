import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { UserUpdateModel } from '../../models/AllUsers';

export const assignUserStateAndRole = async (reqBody: UserUpdateModel) => {
  await simulateLatency();
  return mockApi.assignUserStateAndRole(reqBody);
};
