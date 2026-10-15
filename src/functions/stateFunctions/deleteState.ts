import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const deleteState = async (stateUId: string) => {
  await simulateLatency();
  return mockApi.deleteState(stateUId);
};
