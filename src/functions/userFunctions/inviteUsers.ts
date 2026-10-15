import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { InviteUser } from '../../models/AllUsers';

export const inviteUsers = async (users: InviteUser[]) => {
  await simulateLatency();
  return mockApi.inviteUsers(users);
};
