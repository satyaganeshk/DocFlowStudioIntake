import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const syncPrompt = async (promptUIds: string[]) => {
  await simulateLatency();
  return mockApi.syncPrompt(promptUIds);
};
