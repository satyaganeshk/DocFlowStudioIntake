import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const deleteInvitedUserById = async (uId: string) => {
  await simulateLatency();
  return mockApi.deleteInvitedUserById(uId);
};
