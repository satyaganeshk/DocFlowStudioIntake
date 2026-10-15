import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getAllInvitedUsers = async () => {
  await simulateLatency();
  return mockApi.getAllInvitedUsers();
};
