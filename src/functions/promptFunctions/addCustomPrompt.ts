import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const addCustomPrompt = async (uId: string, customPrompt: string, stateUId: string) => {
  await simulateLatency();
  return { data: mockApi.addCustomPrompt(uId, customPrompt, stateUId)! };
};
