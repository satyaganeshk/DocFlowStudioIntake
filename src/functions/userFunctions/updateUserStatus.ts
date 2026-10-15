import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { UpdateUserStatusModel } from '../../models/AllUsers';

export const updateUserStatus = async (data: UpdateUserStatusModel) => {
  await simulateLatency();
  return mockApi.updateUserStatus(data);
};
