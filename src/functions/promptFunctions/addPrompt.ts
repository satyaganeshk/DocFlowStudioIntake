import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const addPrompt = async (uId: string, aiModelPrompt: string, type: string, stateUId: string, state: string) => {
  await simulateLatency();
  return mockApi.addPrompt(uId, aiModelPrompt, type, stateUId, state);
};
